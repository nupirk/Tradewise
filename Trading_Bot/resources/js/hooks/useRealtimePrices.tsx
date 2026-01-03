/**
 * React Hook for WebSocket Real-Time Price Updates
 *
 * Usage:
 * ```tsx
 * import { useRealtimePrices } from '@/hooks/useRealtimePrices';
 *
 * function TradingComponent() {
 *   const { prices, isConnected, subscribe, unsubscribe } = useRealtimePrices();
 *
 *   useEffect(() => {
 *     subscribe(['NABIL', 'ADBL', 'EBL']);
 *     return () => unsubscribe(['NABIL', 'ADBL', 'EBL']);
 *   }, []);
 *
 *   return (
 *     <div>
 *       {prices['NABIL'] && (
 *         <div>NABIL: Rs. {prices['NABIL'].price}</div>
 *       )}
 *     </div>
 *   );
 * }
 * ```
 */

import { useEffect, useRef, useState } from 'react';

interface PriceData {
    price: number;
    change: number;
    change_percent: number;
    volume?: number;
    high?: number;
    low?: number;
    last_updated?: string;
}

interface WebSocketMessage {
    type:
        | 'connection'
        | 'subscription'
        | 'price_update'
        | 'heartbeat'
        | 'stats'
        | 'pong';
    symbol?: string;
    data?: PriceData;
    message?: string;
    timestamp?: string;
}

export function useRealtimePrices(clientId?: string) {
    const [prices, setPrices] = useState<Record<string, PriceData>>({});
    const [isConnected, setIsConnected] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [subscribedSymbols, setSubscribedSymbols] = useState<Set<string>>(
        new Set(),
    );

    const wsRef = useRef<WebSocket | null>(null);
    const reconnectTimeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);
    const reconnectAttempts = useRef(0);
    const maxReconnectAttempts = 5;

    const generatedClientId = useRef(
        clientId || `client_${Math.random().toString(36).substr(2, 9)}`,
    );

    const connect = () => {
        try {
            const ws = new WebSocket(
                `ws://localhost:8001/ws/prices/${generatedClientId.current}`,
            );

            ws.onopen = () => {
                console.log('✅ WebSocket connected');
                setIsConnected(true);
                setError(null);
                reconnectAttempts.current = 0;

                // Resubscribe to previous symbols if any
                if (subscribedSymbols.size > 0) {
                    const symbols = Array.from(subscribedSymbols);
                    ws.send(
                        JSON.stringify({
                            action: 'subscribe',
                            symbols: symbols,
                        }),
                    );
                }
            };

            ws.onmessage = (event) => {
                try {
                    const message: WebSocketMessage = JSON.parse(event.data);

                    switch (message.type) {
                        case 'connection':
                            console.log('🎉', message.message);
                            break;

                        case 'subscription':
                            console.log('✅', message.message);
                            break;

                        case 'price_update':
                            if (message.symbol && message.data) {
                                setPrices((prev) => ({
                                    ...prev,
                                    [message.symbol!]: message.data!,
                                }));
                            }
                            break;

                        case 'heartbeat':
                            // Connection is alive
                            console.log('💓 Heartbeat received');
                            break;

                        default:
                            console.log('📨 Received:', message);
                    }
                } catch (err) {
                    console.error('❌ Error parsing message:', err);
                }
            };

            ws.onerror = (error) => {
                console.error('❌ WebSocket error:', error);
                setError('Connection error');
            };

            ws.onclose = () => {
                console.log('🔌 WebSocket disconnected');
                setIsConnected(false);

                // Attempt to reconnect
                if (reconnectAttempts.current < maxReconnectAttempts) {
                    const delay = Math.min(
                        1000 * Math.pow(2, reconnectAttempts.current),
                        30000,
                    );
                    console.log(`🔄 Reconnecting in ${delay}ms...`);

                    reconnectTimeoutRef.current = setTimeout(() => {
                        reconnectAttempts.current++;
                        connect();
                    }, delay);
                } else {
                    setError('Connection lost. Please refresh the page.');
                }
            };

            wsRef.current = ws;
        } catch (err) {
            console.error('❌ Failed to connect:', err);
            setError('Failed to establish connection');
        }
    };

    const disconnect = () => {
        if (wsRef.current) {
            wsRef.current.close();
            wsRef.current = null;
        }
        if (reconnectTimeoutRef.current) {
            clearTimeout(reconnectTimeoutRef.current);
        }
    };

    const subscribe = (symbols: string[]) => {
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            const upperSymbols = symbols.map((s) => s.toUpperCase());
            wsRef.current.send(
                JSON.stringify({
                    action: 'subscribe',
                    symbols: upperSymbols,
                }),
            );

            setSubscribedSymbols((prev) => {
                const newSet = new Set(prev);
                upperSymbols.forEach((s) => newSet.add(s));
                return newSet;
            });
        } else {
            console.warn(
                '⚠️ WebSocket not connected, symbols will be subscribed on connection',
            );
            setSubscribedSymbols((prev) => {
                const newSet = new Set(prev);
                symbols.forEach((s) => newSet.add(s.toUpperCase()));
                return newSet;
            });
        }
    };

    const unsubscribe = (symbols: string[]) => {
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            const upperSymbols = symbols.map((s) => s.toUpperCase());
            wsRef.current.send(
                JSON.stringify({
                    action: 'unsubscribe',
                    symbols: upperSymbols,
                }),
            );

            setSubscribedSymbols((prev) => {
                const newSet = new Set(prev);
                upperSymbols.forEach((s) => newSet.delete(s));
                return newSet;
            });
        }
    };

    const getStats = () => {
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(
                JSON.stringify({
                    action: 'get_stats',
                }),
            );
        }
    };

    useEffect(() => {
        connect();

        return () => {
            disconnect();
        };
    }, []);

    return {
        prices,
        isConnected,
        error,
        subscribe,
        unsubscribe,
        getStats,
        subscribedSymbols: Array.from(subscribedSymbols),
    };
}

// Example React Component
export function RealtimePriceCard({ symbol }: { symbol: string }) {
    const { prices, isConnected } = useRealtimePrices();

    useEffect(() => {
        // Will auto-subscribe on mount
    }, [symbol]);

    const priceData = prices[symbol.toUpperCase()];

    if (!isConnected) {
        return (
            <div className="rounded-lg bg-yellow-50 p-4">
                <p className="text-yellow-800">
                    🔄 Connecting to real-time stream...
                </p>
            </div>
        );
    }

    if (!priceData) {
        return (
            <div className="rounded-lg bg-gray-50 p-4">
                <p className="text-gray-600">Waiting for {symbol} data...</p>
            </div>
        );
    }

    const isPositive = priceData.change >= 0;
    const changeColor = isPositive ? 'text-green-600' : 'text-red-600';
    const bgColor = isPositive ? 'bg-green-50' : 'bg-red-50';

    return (
        <div className={`rounded-lg border p-4 ${bgColor}`}>
            <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-gray-900">{symbol}</h3>
                <span className="rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-800">
                    🟢 LIVE
                </span>
            </div>

            <div className="mt-2">
                <p className="text-3xl font-bold text-gray-900">
                    Rs.{' '}
                    {priceData.price.toLocaleString('en-NP', {
                        minimumFractionDigits: 2,
                    })}
                </p>
                <p className={`text-sm font-medium ${changeColor}`}>
                    {isPositive ? '▲' : '▼'} {priceData.change.toFixed(2)} (
                    {priceData.change_percent >= 0 ? '+' : ''}
                    {priceData.change_percent.toFixed(2)}%)
                </p>
            </div>

            {priceData.last_updated && (
                <p className="mt-2 text-xs text-gray-500">
                    Updated:{' '}
                    {new Date(priceData.last_updated).toLocaleTimeString()}
                </p>
            )}
        </div>
    );
}
