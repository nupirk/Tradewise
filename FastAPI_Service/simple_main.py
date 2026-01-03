from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import asyncio
import uuid
from datetime import datetime
import numpy as np
import pandas as pd

# Import your working code directly
from tradingbot import trading_bot
from tmshandler import TMSHANDLER
from config import Config
from background_scraper import start_background_scraper, get_scraper
from rate_limiter import check_rate_limit, get_rate_limit_stats, record_error, clear_cooldown, reset_session
from websocket_manager import get_connection_manager, start_heartbeat_task
from stop_loss_manager import get_stop_loss_manager, start_stop_loss_monitoring
from health import create_health_routes
from backtesting_engine import (
    BacktestingEngine,
    TradingStrategy,
    SimpleMovingAverageCrossover,
    RSIStrategy,
    BuyAndHoldStrategy,
    BollingerBandsStrategy
)
# Import research API routes
from research_api import router as research_router
import pandas as pd

app = FastAPI(title="Simple Trading Bot", version="2.0.0")

# Add health check routes
create_health_routes(app)

# Include research API routes
app.include_router(research_router)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:8000", "http://127.0.0.1:8000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Start background scraper on startup
@app.on_event("startup")
async def startup_event():
    print("🚀 FastAPI server starting...")
    scraper = start_background_scraper()
    
    # Start WebSocket heartbeat task
    asyncio.create_task(start_heartbeat_task())
    asyncio.create_task(price_broadcast_task())
    
    # Start stop loss monitoring
    asyncio.create_task(start_stop_loss_monitoring())
    
    print("✅ FastAPI started successfully!")
    print("📊 Background price scraper initialized (runs every 5 minutes)")
    print("🌐 API ready to handle requests")
    print("🔌 WebSocket server ready for real-time updates")
    print("⚡ Rate limiting enabled (10 req/min, 100 req/hour)")
    print("🛡️ Stop loss monitoring active (checks every 10 seconds)")

async def price_broadcast_task():
    """Background task to broadcast price updates to WebSocket clients"""
    manager = get_connection_manager()
    await asyncio.sleep(10)  # Wait for initial scrape
    
    while True:
        try:
            scraper = get_scraper()
            all_prices = scraper.get_all_prices()
            
            if all_prices:
                for symbol, price_data in all_prices.items():
                    await manager.broadcast_price_update(symbol, price_data)
            
            await asyncio.sleep(5)  # Broadcast every 5 seconds
        except Exception as e:
            print(f"❌ Price broadcast error: {e}")
            await asyncio.sleep(10)

# Store active bots
active_bots = {}

class LoginRequest(BaseModel):
    username: str
    password: str

class TradeRequest(BaseModel):
    symbol: str
    quantity: int
    action: str  # 'buy' or 'sell'

@app.get("/")
def read_root():
    return {"message": "Simple Trading Bot API", "status": "running"}

@app.post("/sessions")
def create_session(request: LoginRequest):
    """Create a new trading session (matches Laravel's session creation)"""
    try:
        # Generate session ID
        session_id = f"{request.username}_{uuid.uuid4().hex[:8]}"
        
        # Check rate limit for login attempts
        allowed, error_msg = check_rate_limit(session_id, "login")
        if not allowed:
            raise HTTPException(status_code=429, detail=error_msg)
        
        # Create trading bot with credentials from request
        bot = trading_bot(
            symbol="",  # Symbol will be set when needed for specific trades
            username=request.username,
            password=request.password
        )
        
        # This will open the browser and login
        result = bot.logintoTMS()
        
        # Store the bot session
        active_bots[session_id] = bot
        
        # Clear cooldown on successful login
        clear_cooldown(session_id)
        
        return {
            "success": True,
            "session_id": session_id,
            "message": "Trading session created. Browser opened for TMS login.",
            "result": result,
            "rate_limits": get_rate_limit_stats(session_id)
        }
    except HTTPException:
        raise
    except Exception as e:
        if 'session_id' in locals():
            record_error(session_id)
        raise HTTPException(status_code=500, detail=f"Session creation failed: {str(e)}")

@app.post("/login")
def login(request: LoginRequest):
    """Login to TMS and start browser (alternative endpoint)"""
    return create_session(request)

@app.get("/sessions/list")
def list_sessions():
    """List all active sessions"""
    try:
        sessions = []
        for session_id, bot in active_bots.items():
            sessions.append({
                "session_id": session_id,
                "status": "active",
                "is_logged_in": True
            })
        
        return {
            "success": True,
            "sessions": sessions
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to list sessions: {str(e)}")

@app.get("/sessions/{session_id}/status")
def get_session_status(session_id: str):
    """Get session status"""
    try:
        if session_id not in active_bots:
            raise HTTPException(status_code=404, detail="Session not found")
        
        return {
            "success": True,
            "session_id": session_id,
            "status": "active",
            "is_logged_in": True
        }
    except Exception as e:
        if "Session not found" in str(e):
            raise e
        raise HTTPException(status_code=500, detail=f"Failed to get session status: {str(e)}")

@app.post("/sessions/{session_id}/control")
def control_session(session_id: str, request: dict):
    """Control session (start/stop/pause)"""
    try:
        if session_id not in active_bots:
            raise HTTPException(status_code=404, detail="Session not found")
        
        action = request.get("action", "status")
        
        return {
            "success": True,
            "session_id": session_id,
            "action": action,
            "status": "active"
        }
    except Exception as e:
        if "Session not found" in str(e):
            raise e
        raise HTTPException(status_code=500, detail=f"Failed to control session: {str(e)}")

@app.post("/sessions/{session_id}/trade")
def execute_session_trade(session_id: str, request: dict):
    """Execute trade for session (alternative endpoint format)"""
    try:
        if session_id not in active_bots:
            raise HTTPException(status_code=404, detail="Session not found")
        
        # Check rate limit before executing trade
        allowed, error_msg = check_rate_limit(session_id, "trade")
        if not allowed:
            raise HTTPException(status_code=429, detail=error_msg)
        
        bot = active_bots[session_id]
        symbol = request.get("symbol", "")
        quantity = request.get("quantity", 0)
        action = request.get("action", "").lower()
        
        if action == "buy":
            result = bot.buy(quantity, symbol)
        elif action == "sell":
            result = bot.sell(quantity, symbol)
        else:
            raise HTTPException(status_code=400, detail="Invalid action. Use 'buy' or 'sell'")
        
        # Check if the result indicates an error
        if isinstance(result, str) and ("Error" in result or "error" in result.lower()):
            raise HTTPException(status_code=400, detail=result)
        
        # Clear cooldown only on successful trade
        clear_cooldown(session_id)
        
        return {
            "success": True,
            "message": f"{action} order executed",
            "result": result,
            "symbol": symbol,
            "quantity": quantity,
            "rate_limits": get_rate_limit_stats(session_id)
        }
    except HTTPException:
        raise
    except Exception as e:
        record_error(session_id)
        if "Session not found" in str(e) or "Invalid action" in str(e):
            raise e
        raise HTTPException(status_code=500, detail=f"Trade execution failed: {str(e)}")

@app.post("/sessions/{session_id}/scrape")
def scrape_session_data(session_id: str):
    """Scrape data for session"""
    try:
        if session_id not in active_bots:
            raise HTTPException(status_code=404, detail="Session not found")
        
        # For now, return mock scraping result
        return {
            "success": True,
            "session_id": session_id,
            "data": {
                "scraped_at": "2024-01-01T00:00:00Z",
                "market_status": "open",
                "symbols": ["NABIL", "EBL", "ADBL"]
            }
        }
    except Exception as e:
        if "Session not found" in str(e):
            raise e
        raise HTTPException(status_code=500, detail=f"Failed to scrape data: {str(e)}")

@app.get("/sessions/{session_id}/price/{symbol}")
def get_session_symbol_price(session_id: str, symbol: str):
    """Get price for symbol in session"""
    try:
        if session_id not in active_bots:
            raise HTTPException(status_code=404, detail="Session not found")
        
        # Use the scraper to get actual price
        try:
            from scraper import get_today_price
            price_data = get_today_price(symbol)
            
            if price_data and len(price_data) > 0:
                stock_data = price_data[0]
                return {
                    "success": True,
                    "symbol": symbol,
                    "price": float(stock_data.get('LTP', 0)),
                    "change": float(stock_data.get('Point Change', 0)),
                    "change_percent": float(stock_data.get('% Change', 0)),
                    "volume": int(stock_data.get('Turnover', 0))
                }
            else:
                return {
                    "success": False,
                    "error": f"Price not found for {symbol}"
                }
        except Exception as scraper_error:
            return {
                "success": False,
                "error": f"Failed to get price for {symbol}: {str(scraper_error)}"
            }
    except Exception as e:
        if "Session not found" in str(e):
            raise e
        raise HTTPException(status_code=500, detail=f"Failed to get price: {str(e)}")

@app.delete("/sessions/{session_id}")
def delete_session(session_id: str):
    """Delete/close session and close browser"""
    try:
        if session_id not in active_bots:
            raise HTTPException(status_code=404, detail="Session not found")
        
        # Get the bot instance to close browser
        bot = active_bots[session_id]
        
        try:
            # Close the browser properly through the TMS handler
            if hasattr(bot, 'tms') and hasattr(bot.tms, 'driver'):
                bot.tms.driver.quit()
                print(f"Browser closed for session {session_id}")
        except Exception as browser_error:
            print(f"Error closing browser for session {session_id}: {browser_error}")
            # Continue with session deletion even if browser closing fails
        
        # Remove the session from active bots
        del active_bots[session_id]
        
        # Reset rate limits for this session
        reset_session(session_id)
        
        return {
            "success": True,
            "message": f"Session {session_id} deleted and browser closed"
        }
    except Exception as e:
        if "Session not found" in str(e):
            raise e
        raise HTTPException(status_code=500, detail=f"Failed to delete session: {str(e)}")
        
    except Exception as e:
        if "Session not found" in str(e):
            raise e
        raise HTTPException(status_code=500, detail=f"Failed to delete session: {str(e)}")

@app.delete("/sessions")
def delete_all_sessions():
    """Delete all sessions and close all browsers"""
    try:
        deleted_sessions = []
        errors = []
        
        for session_id, bot in list(active_bots.items()):
            try:
                # Close the browser properly through the TMS handler
                if hasattr(bot, 'tms') and hasattr(bot.tms, 'driver'):
                    bot.tms.driver.quit()
                    print(f"Browser closed for session {session_id}")
                
                # Remove the session
                del active_bots[session_id]
                deleted_sessions.append(session_id)
                
            except Exception as session_error:
                print(f"Error deleting session {session_id}: {session_error}")
                errors.append(f"Session {session_id}: {str(session_error)}")
        
        return {
            "success": True,
            "message": f"Deleted {len(deleted_sessions)} sessions",
            "deleted_sessions": deleted_sessions,
            "errors": errors if errors else None
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to delete all sessions: {str(e)}")

@app.post("/chat")
def handle_chat(request: dict):
    """Enhanced chat handler with better AI parsing and command execution"""
    try:
        message = request.get('message', '')
        session_id = request.get('session_id')
        
        # Use Gemini to parse the trading command with improved prompt
        try:
            import google.generativeai as genai
            from config import Config
            api_key = Config.GEMINI_API_KEY
            genai.configure(api_key=api_key)
            model = genai.GenerativeModel(model_name="gemini-3-flash-preview")
        except ImportError:
            return {
                "success": False,
                "response": "❌ Gemini AI not available. Please use direct trading endpoints.",
                "command": {"command_type": "unknown", "response": "Gemini AI service unavailable"}
            }
        
        # Enhanced prompt with better examples and context
        prompt = f"""
        You are a professional trading assistant. Parse this user message and respond with VALID JSON ONLY:
        
        User message: "{message}"
        
        RESPOND WITH ONLY THIS JSON FORMAT (no markdown, no explanations):
        {{
            "command_type": "buy|sell|price|portfolio|status|top_gainers|top_losers|market_movers|unknown",
            "symbol": "SYMBOL_NAME_OR_NULL",
            "quantity": number_or_null,
            "action": "buy|sell|null",
            "confidence": 0.0_to_1.0,
            "response": "clear_human_readable_response"
        }}
        
        TRADING RULES:
        1. Nepal stock symbols: NABIL, ADBL, EBL, SBI, SANIMA, NIC, SCB, HBL, KBL, MBL, PRVU, GBIME, CBL, LBL
        2. Buy/Sell commands MUST have both symbol and quantity
        3. Price queries need only symbol
        4. Market queries: "top gainers", "top losers", "market movers"
        5. Use confidence 0.9+ for clear commands, 0.5-0.8 for unclear, <0.5 for very unclear
        
        EXAMPLES:
        "buy 100 NABIL" → {{"command_type": "buy", "symbol": "NABIL", "quantity": 100, "action": "buy", "confidence": 0.95, "response": "Buying 100 shares of NABIL"}}
        "sell 50 shares of ADBL" → {{"command_type": "sell", "symbol": "ADBL", "quantity": 50, "action": "sell", "confidence": 0.9, "response": "Selling 50 shares of ADBL"}}
        "what's NABIL price" → {{"command_type": "price", "symbol": "NABIL", "quantity": null, "action": null, "confidence": 0.95, "response": "Getting current price for NABIL"}}
        "show me top losers" → {{"command_type": "top_losers", "symbol": null, "quantity": null, "action": null, "confidence": 0.95, "response": "Showing top losing stocks"}}
        "top gainers" → {{"command_type": "top_gainers", "symbol": null, "quantity": null, "action": null, "confidence": 0.95, "response": "Showing top gaining stocks"}}
        "market movers" → {{"command_type": "market_movers", "symbol": null, "quantity": null, "action": null, "confidence": 0.9, "response": "Showing market movers"}}
        "price of EBL" → {{"command_type": "price", "symbol": "EBL", "quantity": null, "action": null, "confidence": 0.95, "response": "Getting current price for EBL"}}
        "buy nabil" → {{"command_type": "unknown", "symbol": "NABIL", "quantity": null, "action": null, "confidence": 0.3, "response": "How many shares of NABIL would you like to buy? Please specify quantity like 'buy 100 NABIL'"}}
        """
        
        # Get response from Gemini
        response = model.generate_content(prompt)
        response_text = response.text.strip()
        
        # Clean the response to ensure it's valid JSON
        import re
        import json
        
        # Remove markdown formatting if present
        response_text = re.sub(r'```json\s*', '', response_text)
        response_text = re.sub(r'```\s*$', '', response_text)
        response_text = response_text.strip()
        
        try:
            parsed_command = json.loads(response_text)
        except json.JSONDecodeError as e:
            print(f"JSON parsing failed. Raw response: {response_text}")
            # Fallback: Enhanced manual parsing
            message_lower = message.lower()
            
            # Extract symbol using better regex
            symbols = re.findall(r'\b(NABIL|ADBL|EBL|SBI|SANIMA|NIC|SCB|HBL|KBL|MBL|PRVU|GBIME|CBL|LBL|[A-Z]{2,6})\b', message.upper())
            symbol = symbols[0] if symbols else None
            
            # Extract quantity
            quantities = re.findall(r'\b(\d+)\b', message)
            quantity = int(quantities[0]) if quantities else None
            
            if any(word in message_lower for word in ['buy', 'purchase']):
                if symbol and quantity:
                    parsed_command = {
                        "command_type": "buy",
                        "symbol": symbol,
                        "quantity": quantity,
                        "action": "buy",
                        "confidence": 0.8,
                        "response": f"Buying {quantity} shares of {symbol}"
                    }
                elif symbol:
                    parsed_command = {
                        "command_type": "unknown",
                        "symbol": symbol,
                        "quantity": None,
                        "action": None,
                        "confidence": 0.4,
                        "response": f"How many shares of {symbol} would you like to buy? Try 'buy 100 {symbol}'"
                    }
                else:
                    parsed_command = {
                        "command_type": "unknown",
                        "symbol": None,
                        "quantity": quantity,
                        "action": None,
                        "confidence": 0.3,
                        "response": "Which stock would you like to buy? Try 'buy 100 NABIL'"
                    }
            elif any(word in message_lower for word in ['sell']):
                if symbol and quantity:
                    parsed_command = {
                        "command_type": "sell",
                        "symbol": symbol,
                        "quantity": quantity,
                        "action": "sell",
                        "confidence": 0.8,
                        "response": f"Selling {quantity} shares of {symbol}"
                    }
                elif symbol:
                    parsed_command = {
                        "command_type": "unknown",
                        "symbol": symbol,
                        "quantity": None,
                        "action": None,
                        "confidence": 0.4,
                        "response": f"How many shares of {symbol} would you like to sell? Try 'sell 50 {symbol}'"
                    }
                else:
                    parsed_command = {
                        "command_type": "unknown",
                        "symbol": None,
                        "quantity": quantity,
                        "action": None,
                        "confidence": 0.3,
                        "response": "Which stock would you like to sell? Try 'sell 50 NABIL'"
                    }
            elif any(word in message_lower for word in ['price', 'cost', 'rate', 'value', 'how much', 'what']):
                if symbol:
                    parsed_command = {
                        "command_type": "price",
                        "symbol": symbol,
                        "quantity": None,
                        "action": None,
                        "confidence": 0.9,
                        "response": f"Getting current price for {symbol}"
                    }
                else:
                    parsed_command = {
                        "command_type": "unknown",
                        "symbol": None,
                        "quantity": None,
                        "action": None,
                        "confidence": 0.2,
                        "response": "Which stock price would you like to check? Try 'price of NABIL'"
                    }
            elif 'loser' in message_lower or 'losing' in message_lower or 'worst' in message_lower:
                parsed_command = {
                    "command_type": "top_losers",
                    "symbol": None,
                    "quantity": None,
                    "action": None,
                    "confidence": 0.85,
                    "response": "Showing top losing stocks"
                }
            elif 'gainer' in message_lower or 'gaining' in message_lower or 'best' in message_lower or 'winner' in message_lower:
                parsed_command = {
                    "command_type": "top_gainers",
                    "symbol": None,
                    "quantity": None,
                    "action": None,
                    "confidence": 0.85,
                    "response": "Showing top gaining stocks"
                }
            elif 'market' in message_lower and 'mover' in message_lower:
                parsed_command = {
                    "command_type": "market_movers",
                    "symbol": None,
                    "quantity": None,
                    "action": None,
                    "confidence": 0.85,
                    "response": "Showing market movers"
                }
            else:
                parsed_command = {
                    "command_type": "unknown",
                    "symbol": symbol,
                    "quantity": quantity,
                    "action": None,
                    "confidence": 0.1,
                    "response": "I can help you with:\n🔹 'buy 100 NABIL'\n🔹 'sell 50 ADBL'\n🔹 'price of EBL'\n🔹 'what's SANIMA price'"
                }
        
        # Execute the command based on type and confidence
        execution_result = None
        executed = False
        
        command_type = parsed_command.get("command_type")
        confidence = parsed_command.get("confidence", 0.0)
        
        # Only execute high-confidence commands
        if confidence < 0.7:
            parsed_command["response"] = f"⚠️ {parsed_command.get('response', 'Command unclear')}\n\n💡 **Confidence: {confidence:.1%}** - Please be more specific!"
            
        elif command_type == "buy" and session_id:
            if session_id in active_bots:
                try:
                    symbol = parsed_command.get("symbol", "").upper()
                    quantity = parsed_command.get("quantity", 0)
                    if symbol and quantity > 0:
                        result = active_bots[session_id].buy(quantity, symbol)
                        execution_result = {"success": True, "result": result}
                        executed = True
                        parsed_command["response"] = f"✅ **BUY ORDER EXECUTED**\n📈 {quantity} shares of **{symbol}**\n💰 Confidence: {confidence:.1%}"
                    else:
                        parsed_command["response"] = "❌ Invalid buy command. Need both symbol and quantity."
                except Exception as e:
                    execution_result = {"success": False, "error": str(e)}
                    parsed_command["response"] = f"❌ **BUY FAILED**\n{quantity} shares of {symbol}\nError: {str(e)}"
            else:
                parsed_command["response"] = "❌ **NO ACTIVE SESSION**\nPlease login first to execute trades."
                
        elif command_type == "sell" and session_id:
            if session_id in active_bots:
                try:
                    symbol = parsed_command.get("symbol", "").upper()
                    quantity = parsed_command.get("quantity", 0)
                    if symbol and quantity > 0:
                        result = active_bots[session_id].sell(quantity, symbol)
                        execution_result = {"success": True, "result": result}
                        executed = True
                        parsed_command["response"] = f"✅ **SELL ORDER EXECUTED**\n📉 {quantity} shares of **{symbol}**\n💰 Confidence: {confidence:.1%}"
                    else:
                        parsed_command["response"] = "❌ Invalid sell command. Need both symbol and quantity."
                except Exception as e:
                    execution_result = {"success": False, "error": str(e)}
                    parsed_command["response"] = f"❌ **SELL FAILED**\n{quantity} shares of {symbol}\nError: {str(e)}"
            else:
                parsed_command["response"] = "❌ **NO ACTIVE SESSION**\nPlease login first to execute trades."
                
        elif command_type == "price":
            try:
                symbol = parsed_command.get("symbol", "").upper()
                if not symbol:
                    parsed_command["response"] = "❌ Please specify a stock symbol\nTry: 'price of NABIL' or 'what's ADBL price'"
                    execution_result = {"success": False, "error": "No symbol provided"}
                else:
                    bot = trading_bot(symbol=symbol)
                    price = bot.get_price()
                    
                    if price and price > 0:
                        parsed_command["response"] = f"💰 **{symbol}** - Rs. **{price:,.2f}**\n📊 Ready to trade?\n🔹 'buy 100 {symbol}'\n🔹 'sell 50 {symbol}'"
                        execution_result = {"success": True, "price": price, "symbol": symbol}
                        executed = True
                    else:
                        parsed_command["response"] = f"❌ **PRICE NOT FOUND**\n{symbol} - Please check symbol name.\n\n💡 Try: NABIL, ADBL, EBL, SBI, SANIMA"
                        execution_result = {"success": False, "error": "Price not found"}
            except Exception as e:
                symbol = parsed_command.get("symbol", "Unknown")
                parsed_command["response"] = f"❌ **PRICE LOOKUP FAILED**\n{symbol}: {str(e)}"
                execution_result = {"success": False, "error": str(e)}
        
        elif command_type in ["top_gainers", "top_losers", "market_movers"]:
            try:
                # Get all prices from cache
                scraper = get_scraper()
                all_prices = scraper.get_all_prices()
                
                if not all_prices:
                    parsed_command["response"] = "❌ **NO MARKET DATA**\nPrice data unavailable. Please try again later."
                    execution_result = {"success": False, "error": "No price data"}
                else:
                    # Parse and sort stocks
                    stocks_with_change = []
                    for symbol, data in all_prices.items():
                        try:
                            change_str = str(data.get('change', '0')).replace('%', '').replace(',', '').strip()
                            if change_str and change_str != 'N/A':
                                change = float(change_str)
                                ltp_str = str(data.get('ltp', '0')).replace(',', '').strip()
                                ltp = float(ltp_str) if ltp_str and ltp_str != 'N/A' else 0
                                
                                # Filter based on command type
                                if ltp > 0:  # Valid stock
                                    # Filter for top_losers: only negative changes
                                    if command_type == "top_losers" and change >= 0:
                                        continue
                                    # Filter for top_gainers: only positive changes
                                    if command_type == "top_gainers" and change <= 0:
                                        continue
                                    
                                    stocks_with_change.append({
                                        'symbol': symbol,
                                        'ltp': ltp,
                                        'change': change,
                                        'volume': data.get('volume', 'N/A')
                                    })
                        except (ValueError, AttributeError):
                            continue
                    
                    if not stocks_with_change:
                        parsed_command["response"] = "❌ **NO VALID DATA**\nUnable to parse market data. Please try again later."
                        execution_result = {"success": False, "error": "No valid stocks"}
                    else:
                        # Sort based on command type
                        if command_type == "top_losers":
                            sorted_stocks = sorted(stocks_with_change, key=lambda x: x['change'])[:10]
                            title = "📉 **Top 10 Losing Stocks**"
                            emoji = "📉"
                        elif command_type == "top_gainers":
                            sorted_stocks = sorted(stocks_with_change, key=lambda x: x['change'], reverse=True)[:10]
                            title = "📈 **Top 10 Gaining Stocks**"
                            emoji = "📈"
                        else:  # market_movers
                            sorted_stocks = sorted(stocks_with_change, key=lambda x: abs(x['change']), reverse=True)[:10]
                            title = "🔥 **Top 10 Market Movers**"
                            emoji = "🔥"
                        
                        # Format response
                        response_lines = [title, ""]
                        for i, stock in enumerate(sorted_stocks, 1):
                            change_emoji = "📈" if stock['change'] > 0 else "📉" if stock['change'] < 0 else "➡️"
                            sign = "+" if stock['change'] > 0 else ""
                            response_lines.append(
                                f"{i}. **{stock['symbol']}** - Rs. {stock['ltp']:,.2f} "
                                f"{change_emoji} {sign}{stock['change']:.2f}%"
                            )
                        
                        response_lines.append("")
                        response_lines.append("💡 **Want to trade?** Try:")
                        if sorted_stocks:
                            response_lines.append(f"• `buy 100 {sorted_stocks[0]['symbol']}`")
                        
                        parsed_command["response"] = "\n".join(response_lines)
                        execution_result = {"success": True, "stocks": sorted_stocks}
                        executed = True
                        
            except Exception as e:
                import traceback
                print(f"Error processing market movers: {traceback.format_exc()}")
                parsed_command["response"] = f"❌ **MARKET DATA ERROR**\n{str(e)}"
                execution_result = {"success": False, "error": str(e)}
        
        return {
            "success": True,
            "response": parsed_command.get("response", "Command processed"),
            "command": parsed_command,
            "executed": executed,
            "execution_result": execution_result,
            "confidence": confidence
        }
        
    except Exception as e:
        return {
            "success": False,
            "response": f"❌ **SYSTEM ERROR**\n{str(e)}\n\n💡 Try: 'buy 100 NABIL', 'sell 50 ADBL', or 'price of EBL'",
            "executed": False,
            "error": str(e)
        }

@app.post("/chat/parse-only")
def parse_chat_only(request: dict):
    """Parse message without execution - for preview"""
    try:
        message = request.get('message', '')
        
        # Call the main chat handler but prevent execution
        result = handle_chat({"message": message, "session_id": None})
        
        # Remove execution results to make it clear this is parse-only
        if 'execution_result' in result:
            del result['execution_result']
        result['executed'] = False
        
        return result
        
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "response": f"Parse failed: {str(e)}"
        }

# Fast price lookup endpoints (uses cached data)
@app.get("/price/{symbol}")
def get_symbol_price(symbol: str):
    """Get price for a specific symbol from cache (instant response)"""
    try:
        scraper = get_scraper()
        price_data = scraper.get_price(symbol)
        return {
            "success": True,
            "data": price_data
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }

@app.get("/prices")
def get_all_prices():
    """Get all cached price data (instant response)"""
    try:
        scraper = get_scraper()
        all_prices = scraper.get_all_prices()
        return {
            "success": True,
            "data": all_prices
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }

@app.get("/market/top-gainers")
def get_top_gainers(limit: int = 10):
    """Get top gaining stocks (instant, no AI needed)"""
    try:
        scraper = get_scraper()
        all_prices = scraper.get_all_prices()
        
        if not all_prices:
            return {
                "success": False,
                "error": "No price data available"
            }
        
        # Parse and filter stocks with valid change
        stocks = []
        for symbol, data in all_prices.items():
            try:
                change_str = str(data.get('change', '0')).replace('%', '').replace(',', '').strip()
                if change_str and change_str != 'N/A':
                    change = float(change_str)
                    ltp_str = str(data.get('ltp', '0')).replace(',', '').strip()
                    ltp = float(ltp_str) if ltp_str and ltp_str != 'N/A' else 0
                    
                    if ltp > 0 and change > 0:  # Only gainers
                        stocks.append({
                            'symbol': symbol,
                            'ltp': ltp,
                            'change': change,
                            'volume': data.get('volume', 'N/A'),
                            'turnover': data.get('turnover', 'N/A')
                        })
            except (ValueError, AttributeError):
                continue
        
        # Sort by change descending
        sorted_stocks = sorted(stocks, key=lambda x: x['change'], reverse=True)[:limit]
        
        return {
            "success": True,
            "type": "top_gainers",
            "count": len(sorted_stocks),
            "data": sorted_stocks
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }

@app.get("/market/top-losers")
def get_top_losers(limit: int = 10):
    """Get top losing stocks (instant, no AI needed)"""
    try:
        scraper = get_scraper()
        all_prices = scraper.get_all_prices()
        
        if not all_prices:
            return {
                "success": False,
                "error": "No price data available"
            }
        
        # Parse and filter stocks with valid change
        stocks = []
        for symbol, data in all_prices.items():
            try:
                change_str = str(data.get('change', '0')).replace('%', '').replace(',', '').strip()
                if change_str and change_str != 'N/A':
                    change = float(change_str)
                    ltp_str = str(data.get('ltp', '0')).replace(',', '').strip()
                    ltp = float(ltp_str) if ltp_str and ltp_str != 'N/A' else 0
                    
                    if ltp > 0 and change < 0:  # Only losers
                        stocks.append({
                            'symbol': symbol,
                            'ltp': ltp,
                            'change': change,
                            'volume': data.get('volume', 'N/A'),
                            'turnover': data.get('turnover', 'N/A')
                        })
            except (ValueError, AttributeError):
                continue
        
        # Sort by change ascending (most negative first)
        sorted_stocks = sorted(stocks, key=lambda x: x['change'])[:limit]
        
        return {
            "success": True,
            "type": "top_losers",
            "count": len(sorted_stocks),
            "data": sorted_stocks
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }

@app.get("/market/movers")
def get_market_movers(limit: int = 10):
    """Get biggest market movers by absolute change (instant, no AI needed)"""
    try:
        scraper = get_scraper()
        all_prices = scraper.get_all_prices()
        
        if not all_prices:
            return {
                "success": False,
                "error": "No price data available"
            }
        
        # Parse and filter stocks with valid change
        stocks = []
        for symbol, data in all_prices.items():
            try:
                change_str = str(data.get('change', '0')).replace('%', '').replace(',', '').strip()
                if change_str and change_str != 'N/A':
                    change = float(change_str)
                    ltp_str = str(data.get('ltp', '0')).replace(',', '').strip()
                    ltp = float(ltp_str) if ltp_str and ltp_str != 'N/A' else 0
                    
                    if ltp > 0:
                        stocks.append({
                            'symbol': symbol,
                            'ltp': ltp,
                            'change': change,
                            'volume': data.get('volume', 'N/A'),
                            'turnover': data.get('turnover', 'N/A')
                        })
            except (ValueError, AttributeError):
                continue
        
        # Sort by absolute change descending
        sorted_stocks = sorted(stocks, key=lambda x: abs(x['change']), reverse=True)[:limit]
        
        return {
            "success": True,
            "type": "market_movers",
            "count": len(sorted_stocks),
            "data": sorted_stocks
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }

@app.get("/scraper/status")
def get_scraper_status():
    """Get background scraper status"""
    try:
        scraper = get_scraper()
        status = scraper.get_status()
        return {
            "success": True,
            "status": status
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }

# ============================================================================
# WEBSOCKET ENDPOINTS - Real-Time Price Streaming
# ============================================================================

@app.websocket("/ws/prices/{client_id}")
async def websocket_prices(websocket: WebSocket, client_id: str):
    """
    WebSocket endpoint for real-time price updates
    
    Client can send commands:
    - {"action": "subscribe", "symbols": ["NABIL", "ADBL", "EBL"]}
    - {"action": "unsubscribe", "symbols": ["NABIL"]}
    - {"action": "get_stats"}
    """
    manager = get_connection_manager()
    await manager.connect(websocket, client_id)
    
    try:
        while True:
            # Receive messages from client
            data = await websocket.receive_json()
            action = data.get("action", "")
            
            if action == "subscribe":
                symbols = data.get("symbols", [])
                await manager.subscribe(client_id, symbols)
                
            elif action == "unsubscribe":
                symbols = data.get("symbols", [])
                await manager.unsubscribe(client_id, symbols)
                
            elif action == "get_stats":
                stats = manager.get_stats()
                await manager.send_personal_message({
                    "type": "stats",
                    "data": stats
                }, client_id)
                
            elif action == "ping":
                await manager.send_personal_message({
                    "type": "pong",
                    "timestamp": datetime.now().isoformat()
                }, client_id)
            
    except WebSocketDisconnect:
        manager.disconnect(client_id)
    except Exception as e:
        print(f"❌ WebSocket error for {client_id}: {e}")
        manager.disconnect(client_id)

@app.get("/ws/stats")
def get_websocket_stats():
    """Get WebSocket connection statistics"""
    manager = get_connection_manager()
    return {
        "success": True,
        "stats": manager.get_stats()
    }

# ============================================================================
# RATE LIMITING ENDPOINTS
# ============================================================================

@app.get("/rate-limits/{session_id}")
def get_session_rate_limits(session_id: str):
    """Get rate limit statistics for a session"""
    try:
        stats = get_rate_limit_stats(session_id)
        return {
            "success": True,
            "session_id": session_id,
            "rate_limits": stats
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }

@app.post("/rate-limits/{session_id}/reset")
def reset_session_rate_limits(session_id: str):
    """Reset rate limits for a session (admin use)"""
    try:
        reset_session(session_id)
        clear_cooldown(session_id)
        return {
            "success": True,
            "message": f"Rate limits reset for session {session_id}"
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }

@app.get("/health")
def health_check():
    """Enhanced health check with system status"""
    manager = get_connection_manager()
    scraper = get_scraper()
    stop_loss_mgr = get_stop_loss_manager()
    
    return {
        "status": "healthy",
        "version": "2.0.0",
        "features": {
            "websocket": True,
            "rate_limiting": True,
            "ai_chat": True,
            "background_scraper": True,
            "stop_loss_monitoring": True
        },
        "stats": {
            "active_sessions": len(active_bots),
            "websocket_connections": len(manager.active_connections),
            "cached_prices": len(scraper.price_data),
            "scraper_running": scraper.is_running,
            "monitored_positions": len(stop_loss_mgr.monitored_positions)
        }
    }

# ============================================================================
# STOP LOSS & TAKE PROFIT ENDPOINTS
# ============================================================================

@app.post("/positions/monitor")
def add_position_monitoring(request: dict):
    """
    Add a position to stop loss monitoring
    
    Request body:
    {
        "id": 123,
        "symbol": "NABIL",
        "type": "long",
        "quantity": 100,
        "entry_price": 1200.50,
        "stop_loss_price": 1150.00,
        "stop_loss_type": "fixed|trailing|percentage",
        "stop_loss_percentage": 5.0,
        "take_profit_price": 1300.00,
        "session_id": "user_123_abc"
    }
    """
    try:
        stop_loss_mgr = get_stop_loss_manager()
        stop_loss_mgr.add_position(request)
        
        return {
            "success": True,
            "message": f"Position {request['id']} added to monitoring",
            "monitored_positions": len(stop_loss_mgr.monitored_positions)
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }

@app.delete("/positions/monitor/{position_id}")
def remove_position_monitoring(position_id: int):
    """Remove a position from stop loss monitoring"""
    try:
        stop_loss_mgr = get_stop_loss_manager()
        stop_loss_mgr.remove_position(position_id)
        
        return {
            "success": True,
            "message": f"Position {position_id} removed from monitoring"
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }

@app.get("/positions/monitor")
def get_monitored_positions():
    """Get all currently monitored positions"""
    try:
        stop_loss_mgr = get_stop_loss_manager()
        
        return {
            "success": True,
            "positions": stop_loss_mgr.get_monitored_positions(),
            "total": len(stop_loss_mgr.monitored_positions)
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }

@app.get("/positions/monitor/stats")
def get_stop_loss_stats():
    """Get stop loss monitoring statistics"""
    try:
        stop_loss_mgr = get_stop_loss_manager()
        
        return {
            "success": True,
            "stats": stop_loss_mgr.get_stats()
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }

@app.post("/positions/{position_id}/update-stop-loss")
def update_position_stop_loss(position_id: int, request: dict):
    """
    Update stop loss for a monitored position
    
    Request body:
    {
        "stop_loss_price": 1150.00,
        "stop_loss_type": "fixed|trailing|percentage",
        "stop_loss_percentage": 5.0
    }
    """
    try:
        stop_loss_mgr = get_stop_loss_manager()
        
        if position_id not in stop_loss_mgr.monitored_positions:
            raise HTTPException(status_code=404, detail="Position not found in monitoring")
        
        # Update position data
        position = stop_loss_mgr.monitored_positions[position_id]
        if 'stop_loss_price' in request:
            position['stop_loss_price'] = request['stop_loss_price']
        if 'stop_loss_type' in request:
            position['stop_loss_type'] = request['stop_loss_type']
        if 'stop_loss_percentage' in request:
            position['stop_loss_percentage'] = request['stop_loss_percentage']
        
        return {
            "success": True,
            "message": f"Stop loss updated for position {position_id}",
            "position": position
        }
    except HTTPException:
        raise
    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }

@app.post("/positions/{position_id}/close")
async def manually_close_position(position_id: int, request: dict):
    """
    Manually close a position
    
    Request body:
    {
        "reason": "manual|stop_loss|take_profit|market_close"
    }
    """
    try:
        stop_loss_mgr = get_stop_loss_manager()
        
        if position_id not in stop_loss_mgr.monitored_positions:
            raise HTTPException(status_code=404, detail="Position not found in monitoring")
        
        position = stop_loss_mgr.monitored_positions[position_id]
        reason = request.get('reason', 'manual')
        
        # Get current price
        from background_scraper import get_scraper
        scraper = get_scraper()
        current_price = scraper.price_data.get(position['symbol'], {}).get('price', position['entry_price'])
        
        # Close the position
        result = await stop_loss_mgr.close_position(
            position_id=position_id,
            position=position,
            reason=reason,
            price=current_price
        )
        
        if result:
            return {
                "success": True,
                "message": f"Position {position_id} closed successfully",
                "exit_price": current_price,
                "reason": reason
            }
        else:
            return {
                "success": False,
                "error": "Failed to close position"
            }
    
    except HTTPException:
        raise
    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }

# ==================================
# BACKTESTING ENDPOINTS
# ==================================

class BacktestRequest(BaseModel):
    symbol: str
    strategy: str  # "sma_crossover", "rsi", "buy_and_hold"
    start_date: str  # ISO format
    end_date: str  # ISO format
    initial_capital: float = 100000.0
    # Strategy-specific parameters
    sma_fast: int = 10
    sma_slow: int = 30
    rsi_period: int = 14
    rsi_oversold: float = 30
    rsi_overbought: float = 70
    quantity: int = 100

@app.post("/backtest/run")
def run_backtest(request: BacktestRequest):
    """
    Run a backtest on historical data.
    
    Returns performance metrics and equity curve.
    """
    try:
        print(f"\n{'='*60}")
        print(f"🎯 BACKTEST REQUEST RECEIVED")
        print(f"{'='*60}")
        print(f"Symbol: {request.symbol}")
        print(f"Strategy: {request.strategy}")
        print(f"Date Range: {request.start_date} to {request.end_date}")
        print(f"Initial Capital: Rs. {request.initial_capital:,.2f}")
        print(f"{'='*60}\n")
        
        # Try to load actual historical data first
        import os
        historic_path = os.path.join(os.path.dirname(__file__), '..', 'data', 'historic', f'{request.symbol}.csv')
        print(f"📂 Looking for file: {historic_path}")
        
        historical_data = None
        
        if os.path.exists(historic_path):
            try:
                # Load actual historical data
                df = pd.read_csv(historic_path)
                
                # Map column names to standard format
                column_mapping = {
                    'Date': 'date',
                    'date': 'date',
                    'DateTime': 'date',
                    'Open': 'open',
                    'open': 'open',
                    'High': 'high',
                    'high': 'high',
                    'Low': 'low',
                    'low': 'low',
                    'Close': 'close',
                    'close': 'close',
                    'Ltp': 'close',  # Last traded price = close
                    'LTP': 'close',
                    'Volume': 'volume',
                    'volume': 'volume',
                    'Qty': 'volume',  # Quantity = volume
                    'qty': 'volume'
                }
                
                # Rename columns
                df = df.rename(columns=column_mapping)
                
                # Parse date column with flexible format handling
                if 'date' in df.columns:
                    df['date'] = pd.to_datetime(df['date'], format='mixed', dayfirst=False)
                
                # Clean numeric columns (remove commas and convert to float)
                for col in ['open', 'high', 'low', 'close', 'volume']:
                    if col in df.columns:
                        if df[col].dtype == 'object':  # String type
                            df[col] = df[col].str.replace(',', '').astype(float)
                        else:
                            df[col] = df[col].astype(float)
                
                # Filter by date range BEFORE creating additional columns
                if request.start_date and request.end_date:
                    # Handle multiple date formats from frontend
                    start = pd.to_datetime(request.start_date, format='mixed', dayfirst=True)
                    end = pd.to_datetime(request.end_date, format='mixed', dayfirst=True)
                    
                    print(f"🔍 Filtering data: {start.date()} to {end.date()}")
                    df = df[(df['date'] >= start) & (df['date'] <= end)]
                    print(f"📊 Found {len(df)} rows in date range")
                
                # If no open price, use close
                if 'open' not in df.columns and 'close' in df.columns:
                    df['open'] = df['close'].copy()
                
                # If no high/low, use close price
                if 'high' not in df.columns and 'close' in df.columns:
                    df['high'] = df['close'] * 1.01
                if 'low' not in df.columns and 'close' in df.columns:
                    df['low'] = df['close'] * 0.99
                
                # If no volume, use default
                if 'volume' not in df.columns:
                    df['volume'] = 100000.0
                
                # Ensure required columns exist
                required_cols = ['date', 'open', 'high', 'low', 'close', 'volume']
                if all(col in df.columns for col in required_cols):
                    # Sort by date (oldest first for backtesting)
                    df = df.sort_values('date').reset_index(drop=True)
                    historical_data = df[required_cols].copy()
                    
                    # Ensure all numeric columns are float type
                    for col in ['open', 'high', 'low', 'close', 'volume']:
                        historical_data[col] = pd.to_numeric(historical_data[col], errors='coerce')
                    
                    # Drop any rows with NaN values
                    historical_data = historical_data.dropna()
                    
                    print(f"✅ Loaded {len(historical_data)} days of actual data for {request.symbol}")
                    print(f"   Date range: {historical_data['date'].min()} to {historical_data['date'].max()}")
                    print(f"   Price range: Rs. {historical_data['close'].min():.2f} to Rs. {historical_data['close'].max():.2f}")
                else:
                    print(f"⚠️ Missing columns in {request.symbol}.csv: {df.columns.tolist()}")
                    return {
                        "success": False,
                        "error": f"Missing required columns in {request.symbol}.csv. Found: {df.columns.tolist()}, Required: ['date', 'open', 'high', 'low', 'close', 'volume']"
                    }
            except Exception as e:
                import traceback
                print(f"⚠️ Error loading {request.symbol}.csv: {e}")
                print(traceback.format_exc())
                return {
                    "success": False,
                    "error": f"Error loading historical data for {request.symbol}: {str(e)}"
                }
        else:
            return {
                "success": False,
                "error": f"No historical data file found for {request.symbol}. Expected file: {historic_path}"
            }
        
        # Check if we have data after filtering
        if historical_data is None or len(historical_data) == 0:
            return {
                "success": False,
                "error": f"No historical data available for {request.symbol} in the date range {request.start_date} to {request.end_date}. Please check:\n1. The CSV file exists at: {historic_path}\n2. The date format in your file\n3. The date range overlaps with available data"
            }
        
        # Create strategy based on type
        if request.strategy == "sma_crossover":
            strategy = SimpleMovingAverageCrossover(
                fast_period=request.sma_fast,
                slow_period=request.sma_slow,
                quantity=request.quantity
            )
            print(f"📊 Strategy: SMA Crossover (Fast: {request.sma_fast}, Slow: {request.sma_slow}, Qty: {request.quantity})")
        elif request.strategy == "rsi":
            strategy = RSIStrategy(
                period=request.rsi_period,
                oversold=request.rsi_oversold,
                overbought=request.rsi_overbought,
                quantity=request.quantity
            )
            print(f"📊 Strategy: RSI (Period: {request.rsi_period}, Oversold: {request.rsi_oversold}, Overbought: {request.rsi_overbought})")
        elif request.strategy == "buy_and_hold":
            strategy = BuyAndHoldStrategy(quantity=request.quantity)
            print(f"📊 Strategy: Buy and Hold (Qty: {request.quantity})")
        elif request.strategy == "bollinger_bands":
            strategy = BollingerBandsStrategy(
                period=request.bb_period,
                std_dev=request.bb_std_dev,
                quantity=request.quantity
            )
            print(f"📊 Strategy: Bollinger Bands (Period: {request.bb_period}, StdDev: {request.bb_std_dev}, Qty: {request.quantity})")
        else:
            return {
                "success": False,
                "error": f"Unknown strategy: {request.strategy}"
            }
        
        # Run backtest with NEPSE commission structure
        print(f"💰 Initial Capital: Rs. {request.initial_capital:,.2f}")
        engine = BacktestingEngine(initial_capital=request.initial_capital)
        
        result = engine.run_backtest(
            symbol=request.symbol,
            data=historical_data,
            strategy=strategy
        )
        
        print(f"✅ Backtest completed!")
        print(f"   Total Trades: {result.total_trades}")
        print(f"   Final Capital: Rs. {result.final_capital:,.2f}")
        print(f"   Total Return: {result.total_return_percent:.2f}%")
        print(f"   Trade History: {len(result.trades)} entries")
        
        return {
            "success": True,
            "result": result.to_dict()
        }
        
    except Exception as e:
        import traceback
        print(f"Backtest error: {traceback.format_exc()}")
        return {
            "success": False,
            "error": str(e)
        }

@app.get("/backtest/strategies")
def get_available_strategies():
    """Get list of available backtesting strategies"""
    return {
        "success": True,
        "strategies": [
            {
                "id": "sma_crossover",
                "name": "SMA Crossover",
                "description": "Buy when fast SMA crosses above slow SMA, sell when it crosses below",
                "parameters": [
                    {"name": "sma_fast", "type": "int", "default": 10, "min": 5, "max": 50, "description": "Fast SMA period"},
                    {"name": "sma_slow", "type": "int", "default": 30, "min": 20, "max": 200, "description": "Slow SMA period"},
                    {"name": "quantity", "type": "int", "default": 100, "min": 1, "max": 10000, "description": "Quantity per trade"}
                ]
            },
            {
                "id": "rsi",
                "name": "RSI Strategy",
                "description": "Buy when RSI is oversold, sell when overbought",
                "parameters": [
                    {"name": "rsi_period", "type": "int", "default": 14, "min": 5, "max": 30, "description": "RSI period"},
                    {"name": "rsi_oversold", "type": "float", "default": 30, "min": 10, "max": 40, "description": "Oversold threshold"},
                    {"name": "rsi_overbought", "type": "float", "default": 70, "min": 60, "max": 90, "description": "Overbought threshold"},
                    {"name": "quantity", "type": "int", "default": 100, "min": 1, "max": 10000, "description": "Quantity per trade"}
                ]
            },
            {
                "id": "buy_and_hold",
                "name": "Buy and Hold",
                "description": "Buy at the start and hold until the end",
                "parameters": [
                    {"name": "quantity", "type": "int", "default": 100, "min": 1, "max": 10000, "description": "Quantity to buy"}
                ]
            },
            {
                "id": "bollinger_bands",
                "name": "Bollinger Bands",
                "description": "Buy when price touches lower band, sell at upper band",
                "parameters": [
                    {"name": "bb_period", "type": "int", "default": 20, "min": 10, "max": 50, "description": "Period for moving average"},
                    {"name": "bb_std_dev", "type": "float", "default": 2.0, "min": 1.0, "max": 3.0, "description": "Standard deviations for bands"},
                    {"name": "quantity", "type": "int", "default": 100, "min": 1, "max": 10000, "description": "Quantity per trade"}
                ]
            }
        ]
    }



@app.post("/backtest/compare")
def compare_strategies(request: dict):
    """
    Compare multiple strategies on the same data.
    
    Request format:
    {
        "symbol": "NABIL",
        "start_date": "2024-01-01",
        "end_date": "2024-12-31",
        "initial_capital": 100000,
        "strategies": ["sma_crossover", "rsi", "buy_and_hold"]
    }
    """
    try:
        symbol = request.get("symbol")
        start_date = request.get("start_date")
        end_date = request.get("end_date")
        initial_capital = request.get("initial_capital", 100000.0)
        strategies_to_test = request.get("strategies", [])
        
        # Load actual historical data
        historic_path = os.path.join(os.path.dirname(__file__), '..', 'data', 'historic', f'{symbol}.csv')
        
        if not os.path.exists(historic_path):
            return {
                "success": False,
                "error": f"No historical data file found for {symbol} at {historic_path}"
            }
        
        try:
            df = pd.read_csv(historic_path)
            column_mapping = {
                'Date': 'date', 'date': 'date', 'DateTime': 'date',
                'Open': 'open', 'open': 'open',
                'High': 'high', 'high': 'high',
                'Low': 'low', 'low': 'low',
                'Close': 'close', 'close': 'close', 'Ltp': 'close', 'LTP': 'close',
                'Volume': 'volume', 'volume': 'volume', 'Qty': 'volume', 'qty': 'volume'
            }
            df = df.rename(columns=column_mapping)
            
            if 'date' in df.columns:
                df['date'] = pd.to_datetime(df['date'])
            
            for col in ['open', 'high', 'low', 'close', 'volume']:
                if col in df.columns:
                    if df[col].dtype == 'object':
                        df[col] = df[col].str.replace(',', '').astype(float)
                    else:
                        df[col] = df[col].astype(float)
            
            if start_date and end_date:
                start = pd.to_datetime(start_date)
                end = pd.to_datetime(end_date)
                df = df[(df['date'] >= start) & (df['date'] <= end)]
            
            if 'open' not in df.columns and 'close' in df.columns:
                df['open'] = df['close'].copy()
            if 'high' not in df.columns and 'close' in df.columns:
                df['high'] = df['close'] * 1.01
            if 'low' not in df.columns and 'close' in df.columns:
                df['low'] = df['close'] * 0.99
            if 'volume' not in df.columns:
                df['volume'] = 100000.0
            
            required_cols = ['date', 'open', 'high', 'low', 'close', 'volume']
            if not all(col in df.columns for col in required_cols):
                return {
                    "success": False,
                    "error": f"Missing required columns in {symbol}.csv"
                }
            
            df = df.sort_values('date').reset_index(drop=True)
            historical_data = df[required_cols].copy()
            
            for col in ['open', 'high', 'low', 'close', 'volume']:
                historical_data[col] = pd.to_numeric(historical_data[col], errors='coerce')
            
            historical_data = historical_data.dropna()
            
            if len(historical_data) == 0:
                return {
                    "success": False,
                    "error": f"No valid data for {symbol} in the date range {start_date} to {end_date}"
                }
                
        except Exception as e:
            return {
                "success": False,
                "error": f"Error loading historical data for {symbol}: {str(e)}"
            }
        
        results = []
        
        for strategy_name in strategies_to_test:
            if strategy_name == "sma_crossover":
                strategy = SimpleMovingAverageCrossover()
            elif strategy_name == "rsi":
                strategy = RSIStrategy()
            elif strategy_name == "buy_and_hold":
                strategy = BuyAndHoldStrategy()
            else:
                continue
            
            engine = BacktestingEngine(initial_capital=initial_capital)
            result = engine.run_backtest(symbol, historical_data, strategy)
            results.append(result.to_dict())
        
        return {
            "success": True,
            "comparison": results
        }
        
    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }


# === INDICATOR CALCULATION ENDPOINT ===

@app.post("/calculate-indicators")
async def calculate_indicators(request: dict):
    """
    Calculate technical indicators for a symbol and save to database
    Used by Laravel artisan command: php artisan calculate:indicators
    """
    from indicators import IndicatorsCalculator
    
    try:
        symbol = request.get('symbol')
        if not symbol:
            raise HTTPException(status_code=400, detail="Symbol is required")
        
        calc = IndicatorsCalculator()
        
        # Calculate all indicators for the symbol
        indicators = calc.calculate_all_indicators(symbol)
        
        if not indicators:
            return {
                "success": False,
                "error": f"No historical data found for {symbol}"
            }
        
        # Save to database
        calc.save_indicators_to_db(indicators)
        
        return {
            "success": True,
            "symbol": symbol,
            "records_calculated": len(indicators)
        }
        
    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)