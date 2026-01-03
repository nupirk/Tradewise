"""
WebSocket Manager for Real-Time Price Streaming
Broadcasts price updates to connected clients
"""

import asyncio
import json
from datetime import datetime
from typing import Dict, Set, Optional
from fastapi import WebSocket
import logging

logger = logging.getLogger(__name__)


class ConnectionManager:
    """Manages WebSocket connections for real-time price streaming"""
    
    def __init__(self):
        # Active connections: {client_id: WebSocket}
        self.active_connections: Dict[str, WebSocket] = {}
        
        # Symbol subscriptions: {symbol: {client_ids}}
        self.symbol_subscriptions: Dict[str, Set[str]] = {}
        
        # Client subscriptions: {client_id: {symbols}}
        self.client_subscriptions: Dict[str, Set[str]] = {}
        
        # Track last sent prices to avoid duplicate broadcasts
        self.last_prices: Dict[str, float] = {}
        
        # Broadcasting lock
        self.broadcast_lock = asyncio.Lock()
    
    async def connect(self, websocket: WebSocket, client_id: str):
        """Accept new WebSocket connection"""
        await websocket.accept()
        self.active_connections[client_id] = websocket
        self.client_subscriptions[client_id] = set()
        
        logger.info(f"🔌 WebSocket connected: {client_id} (Total: {len(self.active_connections)})")
        
        # Send welcome message
        await self.send_personal_message({
            "type": "connection",
            "status": "connected",
            "client_id": client_id,
            "message": "🎉 Connected to real-time price stream",
            "timestamp": datetime.now().isoformat()
        }, client_id)
    
    def disconnect(self, client_id: str):
        """Remove client connection and clean up subscriptions"""
        if client_id in self.active_connections:
            del self.active_connections[client_id]
        
        # Clean up symbol subscriptions
        if client_id in self.client_subscriptions:
            for symbol in self.client_subscriptions[client_id]:
                if symbol in self.symbol_subscriptions:
                    self.symbol_subscriptions[symbol].discard(client_id)
                    if not self.symbol_subscriptions[symbol]:
                        del self.symbol_subscriptions[symbol]
            
            del self.client_subscriptions[client_id]
        
        logger.info(f"🔌 WebSocket disconnected: {client_id} (Remaining: {len(self.active_connections)})")
    
    async def subscribe(self, client_id: str, symbols: list[str]):
        """Subscribe client to symbol price updates"""
        if client_id not in self.client_subscriptions:
            logger.warning(f"⚠️ Client {client_id} not found for subscription")
            return
        
        for symbol in symbols:
            symbol = symbol.upper()
            
            # Add to client subscriptions
            self.client_subscriptions[client_id].add(symbol)
            
            # Add to symbol subscriptions
            if symbol not in self.symbol_subscriptions:
                self.symbol_subscriptions[symbol] = set()
            self.symbol_subscriptions[symbol].add(client_id)
        
        logger.info(f"📊 Client {client_id} subscribed to: {symbols}")
        
        await self.send_personal_message({
            "type": "subscription",
            "status": "subscribed",
            "symbols": symbols,
            "message": f"✅ Subscribed to {len(symbols)} symbol(s)",
            "timestamp": datetime.now().isoformat()
        }, client_id)
    
    async def unsubscribe(self, client_id: str, symbols: list[str]):
        """Unsubscribe client from symbol price updates"""
        if client_id not in self.client_subscriptions:
            return
        
        for symbol in symbols:
            symbol = symbol.upper()
            
            # Remove from client subscriptions
            self.client_subscriptions[client_id].discard(symbol)
            
            # Remove from symbol subscriptions
            if symbol in self.symbol_subscriptions:
                self.symbol_subscriptions[symbol].discard(client_id)
                if not self.symbol_subscriptions[symbol]:
                    del self.symbol_subscriptions[symbol]
        
        logger.info(f"📊 Client {client_id} unsubscribed from: {symbols}")
    
    async def send_personal_message(self, message: dict, client_id: str):
        """Send message to specific client"""
        if client_id in self.active_connections:
            try:
                await self.active_connections[client_id].send_json(message)
            except Exception as e:
                logger.error(f"❌ Failed to send to {client_id}: {e}")
                self.disconnect(client_id)
    
    async def broadcast_price_update(self, symbol: str, price_data: dict):
        """Broadcast price update to all subscribed clients"""
        symbol = symbol.upper()
        
        # Check if price actually changed
        current_price = price_data.get('price', 0)
        if symbol in self.last_prices and self.last_prices[symbol] == current_price:
            return  # Skip if price hasn't changed
        
        self.last_prices[symbol] = current_price
        
        if symbol not in self.symbol_subscriptions:
            return  # No subscribers for this symbol
        
        message = {
            "type": "price_update",
            "symbol": symbol,
            "data": price_data,
            "timestamp": datetime.now().isoformat()
        }
        
        # Get list of subscribed clients
        subscribed_clients = list(self.symbol_subscriptions[symbol])
        
        # Broadcast to all subscribed clients
        async with self.broadcast_lock:
            disconnected_clients = []
            
            for client_id in subscribed_clients:
                if client_id in self.active_connections:
                    try:
                        await self.active_connections[client_id].send_json(message)
                    except Exception as e:
                        logger.error(f"❌ Failed to broadcast to {client_id}: {e}")
                        disconnected_clients.append(client_id)
            
            # Clean up disconnected clients
            for client_id in disconnected_clients:
                self.disconnect(client_id)
        
        if subscribed_clients:
            logger.debug(f"📡 Broadcasted {symbol} price to {len(subscribed_clients)} client(s)")
    
    async def broadcast_to_all(self, message: dict):
        """Broadcast message to all connected clients"""
        if not self.active_connections:
            return
        
        async with self.broadcast_lock:
            disconnected_clients = []
            
            for client_id, connection in list(self.active_connections.items()):
                try:
                    await connection.send_json(message)
                except Exception as e:
                    logger.error(f"❌ Failed to broadcast to {client_id}: {e}")
                    disconnected_clients.append(client_id)
            
            # Clean up disconnected clients
            for client_id in disconnected_clients:
                self.disconnect(client_id)
        
        logger.info(f"📡 Broadcasted to {len(self.active_connections)} client(s)")
    
    async def send_heartbeat(self):
        """Send heartbeat to all clients to keep connections alive"""
        message = {
            "type": "heartbeat",
            "timestamp": datetime.now().isoformat(),
            "active_connections": len(self.active_connections)
        }
        await self.broadcast_to_all(message)
    
    def get_stats(self) -> dict:
        """Get connection statistics"""
        return {
            "total_connections": len(self.active_connections),
            "total_symbol_subscriptions": len(self.symbol_subscriptions),
            "symbols": list(self.symbol_subscriptions.keys()),
            "clients": list(self.active_connections.keys())
        }


# Global connection manager instance
manager = ConnectionManager()


async def start_heartbeat_task():
    """Background task to send heartbeats every 30 seconds"""
    while True:
        try:
            await asyncio.sleep(30)
            await manager.send_heartbeat()
        except Exception as e:
            logger.error(f"❌ Heartbeat task error: {e}")


def get_connection_manager() -> ConnectionManager:
    """Get the global connection manager instance"""
    return manager
