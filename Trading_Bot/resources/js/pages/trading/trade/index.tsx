import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import TradingLayout from '@/layouts/trading-layout';
import { Head, router } from '@inertiajs/react';
import {
    Activity,
    DollarSign,
    Search,
    Shield,
    Target,
    TrendingDown,
    TrendingUp,
} from 'lucide-react';
import { useEffect, useState } from 'react';

interface Stock {
    id: number;
    symbol: string;
    name: string;
}

interface BotSession {
    id: number;
    session_id: string;
    status: string;
    trading_account: {
        tms_username: string;
    };
}

interface Position {
    id: number;
    symbol: string;
    quantity: number;
    entry_price: number;
    type: string;
    status: string;
    stock: Stock;
    created_at: string;
}

interface StockPrice {
    price: number;
    change_percent: number;
    volume?: number;
    last_updated: string;
}

interface PageProps {
    activeSessions: BotSession[];
    recentPositions: Position[];
    availableStocks: Stock[];
}

export default function TradingInterface({
    activeSessions,
    recentPositions,
    availableStocks,
}: PageProps) {
    // Form state
    const [selectedSession, setSelectedSession] = useState<string>('');
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [selectedStock, setSelectedStock] = useState<Stock | null>(null);
    const [quantity, setQuantity] = useState<string>('');
    const [price, setPrice] = useState<string>('');
    const [action, setAction] = useState<'buy' | 'sell'>('buy');
    const [orderType, setOrderType] = useState<'market' | 'limit'>('market');
    const [stopLossPrice, setStopLossPrice] = useState<string>('');
    const [stopLossType, setStopLossType] = useState<
        'fixed' | 'percentage' | 'trailing'
    >('fixed');
    const [stopLossAction, setStopLossAction] = useState<
        'auto' | 'notify' | 'both'
    >('auto');
    const [takeProfitPrice, setTakeProfitPrice] = useState<string>('');
    const [takeProfitAction, setTakeProfitAction] = useState<
        'auto' | 'notify' | 'both'
    >('auto');

    // UI state
    const [searchResults, setSearchResults] = useState<Stock[]>([]);
    const [stockPrice, setStockPrice] = useState<StockPrice | null>(null);
    const [isSearching, setIsSearching] = useState(false);
    const [isExecuting, setIsExecuting] = useState(false);
    const [message, setMessage] = useState<{
        type: 'success' | 'error';
        text: string;
    } | null>(null);

    // Auto-select first active session
    useEffect(() => {
        if (activeSessions.length > 0 && !selectedSession) {
            setSelectedSession(activeSessions[0].id.toString());
        }
    }, [activeSessions, selectedSession]);

    // Search stocks
    useEffect(() => {
        if (searchQuery.length >= 2) {
            setIsSearching(true);
            const timeoutId = setTimeout(async () => {
                try {
                    const response = await fetch(
                        `/trading/trade/search-stocks?query=${encodeURIComponent(
                            searchQuery,
                        )}`,
                    );
                    const stocks = await response.json();
                    setSearchResults(stocks);
                } catch (error) {
                    console.error('Search error:', error);
                    setSearchResults([]);
                } finally {
                    setIsSearching(false);
                }
            }, 300);

            return () => clearTimeout(timeoutId);
        } else {
            setSearchResults([]);
        }
    }, [searchQuery]);

    // Get stock price when stock is selected
    useEffect(() => {
        if (selectedStock) {
            fetchStockPrice(selectedStock.symbol);
        } else {
            setStockPrice(null);
        }
    }, [selectedStock]);

    const fetchStockPrice = async (symbol: string) => {
        try {
            const response = await fetch(
                `/trading/trade/stock-price/${symbol}`,
            );
            const data = await response.json();
            console.log('Stock price response:', data); // Debug log
            if (data.success) {
                setStockPrice({
                    price: data.price,
                    change_percent: data.change_percent,
                    volume: data.volume,
                    last_updated: data.last_updated,
                });
                // Auto-fill price for limit orders
                if (orderType === 'limit' && !price) {
                    setPrice(data.price.toString());
                }
            }
        } catch (error) {
            console.error('Price fetch error:', error);
        }
    };

    const handleStockSelect = (stock: Stock) => {
        setSelectedStock(stock);
        setSearchQuery(stock.symbol);
        setSearchResults([]);
    };

    const handleExecuteTrade = async () => {
        if (!selectedSession || !selectedStock || !quantity) {
            setMessage({
                type: 'error',
                text: 'Please fill in all required fields',
            });
            return;
        }

        setIsExecuting(true);
        setMessage(null);

        try {
            const response = await fetch('/trading/trade/execute-trade', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN':
                        document
                            .querySelector('meta[name="csrf-token"]')
                            ?.getAttribute('content') || '',
                },
                body: JSON.stringify({
                    session_id: selectedSession,
                    symbol: selectedStock.symbol,
                    quantity: parseInt(quantity),
                    price: price ? parseFloat(price) : null,
                    action,
                    order_type: orderType,
                    stop_loss_price: stopLossPrice
                        ? parseFloat(stopLossPrice)
                        : null,
                    stop_loss_type: stopLossType,
                    stop_loss_action: stopLossAction,
                    take_profit_price: takeProfitPrice
                        ? parseFloat(takeProfitPrice)
                        : null,
                    take_profit_action: takeProfitAction,
                }),
            });

            const result = await response.json();

            if (result.success) {
                setMessage({ type: 'success', text: result.message });
                // Clear form
                setQuantity('');
                setPrice('');
                setStopLossPrice('');
                setTakeProfitPrice('');
                // Refresh the page to show new position
                router.reload();
            } else {
                setMessage({ type: 'error', text: result.message });
            }
        } catch (error) {
            setMessage({
                type: 'error',
                text: 'Trade execution failed. Please try again.',
            });
        } finally {
            setIsExecuting(false);
        }
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'NPR',
            minimumFractionDigits: 2,
        }).format(amount);
    };

    const formatPercentage = (percent: number) => {
        return `${percent >= 0 ? '+' : ''}${percent.toFixed(2)}%`;
    };

    return (
        <TradingLayout>
            <Head title="Direct Trading" />

            <div className="space-y-6 p-6">
                {/* Page Header */}
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                        Direct Trading
                    </h1>
                    <p className="mt-1 text-gray-600 dark:text-gray-400">
                        Execute trades directly with real-time pricing
                    </p>
                </div>

                {/* Alert Messages */}
                {message && (
                    <Alert
                        className={
                            message.type === 'error'
                                ? 'border-red-200 bg-red-50 text-red-800'
                                : 'border-green-200 bg-green-50 text-green-800'
                        }
                    >
                        <AlertDescription>{message.text}</AlertDescription>
                    </Alert>
                )}

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {/* Trading Form */}
                    <div className="space-y-6 lg:col-span-2">
                        {/* Session Selection */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Activity className="h-5 w-5" />
                                    Trading Session
                                </CardTitle>
                                <CardDescription>
                                    Select an active bot session to execute
                                    trades
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                {activeSessions.length === 0 ? (
                                    <Alert>
                                        <AlertDescription>
                                            No active trading sessions found.
                                            Please start a bot session first.
                                        </AlertDescription>
                                    </Alert>
                                ) : (
                                    <Select
                                        value={selectedSession}
                                        onValueChange={setSelectedSession}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select trading session" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {activeSessions.map((session) => (
                                                <SelectItem
                                                    key={session.id}
                                                    value={session.id.toString()}
                                                >
                                                    {session.trading_account
                                                        ?.tms_username ||
                                                        'Unknown'}{' '}
                                                    - {session.session_id}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                )}
                            </CardContent>
                        </Card>

                        {/* Stock Search & Selection */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Search className="h-5 w-5" />
                                    Stock Search
                                </CardTitle>
                                <CardDescription>
                                    Search and select a stock to trade
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="relative">
                                    <Label htmlFor="stock-search">
                                        Stock Symbol or Name
                                    </Label>
                                    <Input
                                        id="stock-search"
                                        type="text"
                                        placeholder="Search stocks (e.g., NABIL, Nepal Investment Bank)"
                                        value={searchQuery}
                                        onChange={(e) =>
                                            setSearchQuery(e.target.value)
                                        }
                                        className="mt-1"
                                    />
                                    {isSearching && (
                                        <div className="absolute top-9 right-3 text-gray-400">
                                            Searching...
                                        </div>
                                    )}
                                </div>

                                {/* Search Results */}
                                {searchResults.length > 0 && (
                                    <div className="max-h-60 overflow-y-auto rounded-lg border">
                                        {searchResults.map((stock) => (
                                            <button
                                                key={stock.id}
                                                onClick={() =>
                                                    handleStockSelect(stock)
                                                }
                                                className="w-full border-b p-3 text-left last:border-b-0 hover:bg-gray-50 dark:hover:bg-gray-800"
                                            >
                                                <div className="font-medium">
                                                    {stock.symbol}
                                                </div>
                                                <div className="text-sm text-gray-600 dark:text-gray-400">
                                                    {stock.name}
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                )}

                                {/* Selected Stock Info */}
                                {selectedStock && stockPrice && (
                                    <div className="rounded-lg border bg-gray-50 p-4 dark:bg-gray-800">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <h3 className="text-lg font-bold">
                                                    {selectedStock.symbol}
                                                </h3>
                                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                                    {selectedStock.name}
                                                </p>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-2xl font-bold">
                                                    Rs.{' '}
                                                    {stockPrice.price.toFixed(
                                                        2,
                                                    )}
                                                </div>
                                                <div
                                                    className={`flex items-center ${
                                                        stockPrice.change_percent >=
                                                        0
                                                            ? 'text-green-600'
                                                            : 'text-red-600'
                                                    }`}
                                                >
                                                    {stockPrice.change_percent >=
                                                    0 ? (
                                                        <TrendingUp className="mr-1 h-4 w-4" />
                                                    ) : (
                                                        <TrendingDown className="mr-1 h-4 w-4" />
                                                    )}
                                                    {formatPercentage(
                                                        stockPrice.change_percent,
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        {stockPrice.volume && (
                                            <div className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                                                Volume:{' '}
                                                {stockPrice.volume.toLocaleString()}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Trade Execution */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <DollarSign className="h-5 w-5" />
                                    Trade Execution
                                </CardTitle>
                                <CardDescription>
                                    Set your trade parameters and execute
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {/* Action & Order Type */}
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <Label htmlFor="action">Action</Label>
                                        <Select
                                            value={action}
                                            onValueChange={(
                                                value: 'buy' | 'sell',
                                            ) => setAction(value)}
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="buy">
                                                    Buy
                                                </SelectItem>
                                                <SelectItem value="sell">
                                                    Sell
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div>
                                        <Label htmlFor="order-type">
                                            Order Type
                                        </Label>
                                        <Select
                                            value={orderType}
                                            onValueChange={(
                                                value: 'market' | 'limit',
                                            ) => setOrderType(value)}
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="market">
                                                    Market
                                                </SelectItem>
                                                <SelectItem value="limit">
                                                    Limit
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>

                                {/* Quantity & Price */}
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <Label htmlFor="quantity">
                                            Quantity{' '}
                                            <span className="text-red-500">
                                                *
                                            </span>
                                        </Label>
                                        <Input
                                            id="quantity"
                                            type="number"
                                            min="1"
                                            placeholder="Number of shares"
                                            value={quantity}
                                            onChange={(e) =>
                                                setQuantity(e.target.value)
                                            }
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="price">
                                            Price{' '}
                                            {orderType === 'limit' && (
                                                <span className="text-red-500">
                                                    *
                                                </span>
                                            )}
                                        </Label>
                                        <Input
                                            id="price"
                                            type="number"
                                            step="0.01"
                                            placeholder={
                                                orderType === 'market'
                                                    ? 'Market price'
                                                    : 'Limit price'
                                            }
                                            value={price}
                                            onChange={(e) =>
                                                setPrice(e.target.value)
                                            }
                                            disabled={orderType === 'market'}
                                        />
                                    </div>
                                </div>

                                {/* Stop Loss */}
                                <div className="border-t pt-4">
                                    <div className="mb-3 flex items-center gap-2">
                                        <Shield className="h-4 w-4" />
                                        <Label className="text-base font-medium">
                                            Stop Loss (Optional)
                                        </Label>
                                    </div>
                                    <div className="grid grid-cols-3 gap-4">
                                        <div>
                                            <Label htmlFor="stop-loss-type">
                                                Stop Loss Type
                                            </Label>
                                            <Select
                                                value={stopLossType}
                                                onValueChange={(
                                                    value:
                                                        | 'fixed'
                                                        | 'percentage'
                                                        | 'trailing',
                                                ) => setStopLossType(value)}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="fixed">
                                                        Fixed Price
                                                    </SelectItem>
                                                    <SelectItem value="percentage">
                                                        Percentage
                                                    </SelectItem>
                                                    <SelectItem value="trailing">
                                                        Trailing
                                                    </SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div>
                                            <Label htmlFor="stop-loss-price">
                                                Stop Loss Value
                                            </Label>
                                            <Input
                                                id="stop-loss-price"
                                                type="number"
                                                step="0.01"
                                                placeholder={
                                                    stopLossType ===
                                                    'percentage'
                                                        ? 'Percentage (e.g., 5)'
                                                        : 'Price'
                                                }
                                                value={stopLossPrice}
                                                onChange={(e) =>
                                                    setStopLossPrice(
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                        <div>
                                            <Label htmlFor="stop-loss-action">
                                                Action
                                            </Label>
                                            <Select
                                                value={stopLossAction}
                                                onValueChange={(
                                                    value:
                                                        | 'auto'
                                                        | 'notify'
                                                        | 'both',
                                                ) => setStopLossAction(value)}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="auto">
                                                        Auto-Execute
                                                    </SelectItem>
                                                    <SelectItem value="notify">
                                                        Notify Only
                                                    </SelectItem>
                                                    <SelectItem value="both">
                                                        Execute & Notify
                                                    </SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>
                                </div>

                                {/* Take Profit */}
                                <div className="border-t pt-4">
                                    <div className="mb-3 flex items-center gap-2">
                                        <Target className="h-4 w-4" />
                                        <Label className="text-base font-medium">
                                            Take Profit (Optional)
                                        </Label>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <Label htmlFor="take-profit-price">
                                                Target Price
                                            </Label>
                                            <Input
                                                id="take-profit-price"
                                                type="number"
                                                step="0.01"
                                                placeholder="Target price"
                                                value={takeProfitPrice}
                                                onChange={(e) =>
                                                    setTakeProfitPrice(
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                        <div>
                                            <Label htmlFor="take-profit-action">
                                                Action
                                            </Label>
                                            <Select
                                                value={takeProfitAction}
                                                onValueChange={(
                                                    value:
                                                        | 'auto'
                                                        | 'notify'
                                                        | 'both',
                                                ) => setTakeProfitAction(value)}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="auto">
                                                        Auto-Execute
                                                    </SelectItem>
                                                    <SelectItem value="notify">
                                                        Notify Only
                                                    </SelectItem>
                                                    <SelectItem value="both">
                                                        Execute & Notify
                                                    </SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>
                                </div>

                                {/* Trade Summary */}
                                {selectedStock && quantity && stockPrice && (
                                    <div className="rounded-lg bg-blue-50 p-4 dark:bg-blue-900/20">
                                        <h4 className="mb-2 font-medium">
                                            Trade Summary
                                        </h4>
                                        <div className="space-y-1 text-sm">
                                            <div className="flex justify-between">
                                                <span>Stock:</span>
                                                <span className="font-medium">
                                                    {selectedStock.symbol}
                                                </span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span>Action:</span>
                                                <span
                                                    className={`font-medium ${
                                                        action === 'buy'
                                                            ? 'text-green-600'
                                                            : 'text-red-600'
                                                    }`}
                                                >
                                                    {action.toUpperCase()}
                                                </span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span>Quantity:</span>
                                                <span className="font-medium">
                                                    {quantity}
                                                </span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span>Estimated Value:</span>
                                                <span className="font-medium">
                                                    {formatCurrency(
                                                        parseInt(quantity) *
                                                            (parseFloat(
                                                                price,
                                                            ) ||
                                                                stockPrice.price),
                                                    )}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Execute Button */}
                                <Button
                                    onClick={handleExecuteTrade}
                                    disabled={
                                        !selectedSession ||
                                        !selectedStock ||
                                        !quantity ||
                                        isExecuting ||
                                        (orderType === 'limit' && !price)
                                    }
                                    className={`w-full ${
                                        action === 'buy'
                                            ? 'bg-green-600 hover:bg-green-700'
                                            : 'bg-red-600 hover:bg-red-700'
                                    }`}
                                    size="lg"
                                >
                                    {isExecuting ? (
                                        'Executing Trade...'
                                    ) : (
                                        <>
                                            {action === 'buy' ? (
                                                <TrendingUp className="mr-2 h-4 w-4" />
                                            ) : (
                                                <TrendingDown className="mr-2 h-4 w-4" />
                                            )}
                                            Execute {action.toUpperCase()} Order
                                        </>
                                    )}
                                </Button>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Sidebar */}
                    <div className="space-y-6">
                        {/* Active Sessions */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Active Sessions</CardTitle>
                                <CardDescription>
                                    Currently active bot sessions
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                {activeSessions.length === 0 ? (
                                    <p className="text-sm text-gray-600 dark:text-gray-400">
                                        No active sessions
                                    </p>
                                ) : (
                                    <div className="space-y-2">
                                        {activeSessions.map((session) => (
                                            <div
                                                key={session.id}
                                                className="flex items-center justify-between rounded border p-2"
                                            >
                                                <div>
                                                    <div className="text-sm font-medium">
                                                        {session.trading_account
                                                            ?.tms_username ||
                                                            'Unknown'}
                                                    </div>
                                                    <div className="text-xs text-gray-600 dark:text-gray-400">
                                                        {session.session_id}
                                                    </div>
                                                </div>
                                                <Badge
                                                    variant="outline"
                                                    className="border-green-600 text-green-600"
                                                >
                                                    Active
                                                </Badge>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Recent Positions */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Recent Positions</CardTitle>
                                <CardDescription>
                                    Your latest trading positions
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                {recentPositions.length === 0 ? (
                                    <p className="text-sm text-gray-600 dark:text-gray-400">
                                        No recent positions
                                    </p>
                                ) : (
                                    <div className="space-y-3">
                                        {recentPositions
                                            .slice(0, 5)
                                            .map((position) => (
                                                <div
                                                    key={position.id}
                                                    className="rounded border p-3"
                                                >
                                                    <div className="mb-1 flex items-center justify-between">
                                                        <span className="font-medium">
                                                            {position.symbol}
                                                        </span>
                                                        <Badge
                                                            variant={
                                                                position.type ===
                                                                'long'
                                                                    ? 'default'
                                                                    : 'destructive'
                                                            }
                                                        >
                                                            {position.type.toUpperCase()}
                                                        </Badge>
                                                    </div>
                                                    <div className="text-sm text-gray-600 dark:text-gray-400">
                                                        {position.quantity}{' '}
                                                        shares @{' '}
                                                        {formatCurrency(
                                                            position.entry_price,
                                                        )}
                                                    </div>
                                                    <div className="mt-1 text-xs text-gray-500">
                                                        {new Date(
                                                            position.created_at,
                                                        ).toLocaleDateString()}
                                                    </div>
                                                </div>
                                            ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Quick Actions */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Quick Actions</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                <Button
                                    variant="outline"
                                    className="w-full justify-start"
                                    onClick={() =>
                                        router.visit('/trading/portfolio')
                                    }
                                >
                                    <Target className="mr-2 h-4 w-4" />
                                    View Portfolio
                                </Button>
                                <Button
                                    variant="outline"
                                    className="w-full justify-start"
                                    onClick={() =>
                                        router.visit('/trading/bot-management')
                                    }
                                >
                                    <Activity className="mr-2 h-4 w-4" />
                                    Manage Bots
                                </Button>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </TradingLayout>
    );
}
