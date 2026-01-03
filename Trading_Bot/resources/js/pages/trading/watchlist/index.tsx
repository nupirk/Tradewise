import { Alert, AlertDescription } from '@/components/ui/alert';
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
import { Head, router, useForm } from '@inertiajs/react';
import { Plus, StarOff, TrendingDown, TrendingUp } from 'lucide-react';
import { useEffect, useState } from 'react';

interface Stock {
    id: number;
    symbol: string;
    name: string;
    current_price: number | null;
    change_percent: number | null;
    volume: number | null;
    pivot: {
        watch_for_buy: boolean;
        watch_for_sell: boolean;
        target_buy_price?: number;
        target_sell_price?: number;
        created_at: string;
    };
}

interface Portfolio {
    id: number;
    name: string;
    is_default: boolean;
    stocks: Stock[];
}

interface Props {
    portfolios: Portfolio[];
}

export default function Watchlist({ portfolios }: Props) {
    const [selectedPortfolio, setSelectedPortfolio] =
        useState<Portfolio | null>(
            portfolios.length > 0 ? portfolios[0] : null,
        );
    const [addSymbol, setAddSymbol] = useState('');
    const [message, setMessage] = useState<{
        type: 'success' | 'error';
        text: string;
    } | null>(null);

    const addStockForm = useForm({
        portfolio_id: selectedPortfolio?.id.toString() || '',
        symbol: '',
    });

    // Sync selected portfolio when portfolios change
    useEffect(() => {
        if (portfolios.length > 0 && !selectedPortfolio) {
            setSelectedPortfolio(portfolios[0]);
        } else if (selectedPortfolio && portfolios.length > 0) {
            const updatedPortfolio = portfolios.find(
                (p) => p.id === selectedPortfolio.id,
            );
            if (updatedPortfolio) {
                setSelectedPortfolio(updatedPortfolio);
            }
        }
    }, [portfolios]);

    // Update form when portfolio changes
    useEffect(() => {
        if (selectedPortfolio) {
            addStockForm.setData(
                'portfolio_id',
                selectedPortfolio.id.toString(),
            );
        }
    }, [selectedPortfolio?.id]);

    const addToWatchlist = async () => {
        if (!addSymbol.trim()) return;

        const portfolioId =
            addStockForm.data.portfolio_id || selectedPortfolio?.id;

        if (!portfolioId) {
            setMessage({ type: 'error', text: 'Please select a portfolio' });
            return;
        }

        addStockForm.setData('symbol', addSymbol.toUpperCase());
        addStockForm.post(`/trading/portfolio/${portfolioId}/stocks`, {
            preserveScroll: true,
            onSuccess: () => {
                setMessage({
                    type: 'success',
                    text: 'Stock added to watchlist',
                });
                setAddSymbol('');
                router.reload({ only: ['portfolios'] });
            },
            onError: () => {
                setMessage({
                    type: 'error',
                    text: 'Failed to add stock to watchlist',
                });
            },
        });
    };

    const removeFromWatchlist = async (stockId: number, symbol: string) => {
        if (!confirm(`Remove ${symbol} from watchlist?`)) return;

        if (!selectedPortfolio) return;

        router.delete(
            `/trading/portfolio/${selectedPortfolio.id}/stocks/${stockId}`,
            {
                preserveScroll: true,
                onSuccess: () => {
                    setMessage({
                        type: 'success',
                        text: 'Stock removed from watchlist',
                    });
                    router.reload({ only: ['portfolios'] });
                },
                onError: () => {
                    setMessage({
                        type: 'error',
                        text: 'Failed to remove stock',
                    });
                },
            },
        );
    };

    const formatPrice = (price: number | null) => {
        if (price === null) return 'N/A';
        return `Rs. ${price.toFixed(2)}`;
    };

    const formatPercent = (percent: number | null) => {
        if (percent === null) return 'N/A';
        const sign = percent >= 0 ? '+' : '';
        return `${sign}${percent.toFixed(2)}%`;
    };

    return (
        <TradingLayout>
            <Head title="Watchlist" />

            <div className="space-y-6 p-6">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                        Watchlist
                    </h1>
                    <p className="mt-2 text-gray-600 dark:text-gray-400">
                        Track your favorite stocks and monitor price changes
                    </p>
                </div>

                {message && (
                    <Alert
                        variant={
                            message.type === 'error' ? 'destructive' : 'default'
                        }
                    >
                        <AlertDescription>{message.text}</AlertDescription>
                    </Alert>
                )}

                {/* Add Stock */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Plus className="h-5 w-5" />
                            Add to Watchlist
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="flex gap-2">
                            <Input
                                placeholder="Enter symbol (e.g., NABIL)"
                                value={addSymbol}
                                onChange={(e) =>
                                    setAddSymbol(e.target.value.toUpperCase())
                                }
                            />
                            <Button onClick={addToWatchlist}>
                                <Plus className="mr-1 h-4 w-4" />
                                Add
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                {/* Portfolio Selector */}
                {portfolios.length > 1 && (
                    <Card>
                        <CardContent className="flex items-center gap-4 p-4">
                            <Label
                                htmlFor="watchlist-portfolio"
                                className="font-semibold"
                            >
                                Portfolio:
                            </Label>
                            <Select
                                value={selectedPortfolio?.id.toString() || ''}
                                onValueChange={(value) => {
                                    const portfolio = portfolios.find(
                                        (p) => p.id.toString() === value,
                                    );
                                    if (portfolio) {
                                        setSelectedPortfolio(portfolio);
                                    }
                                }}
                            >
                                <SelectTrigger
                                    id="watchlist-portfolio"
                                    className="w-[300px]"
                                >
                                    <SelectValue placeholder="Select portfolio" />
                                </SelectTrigger>
                                <SelectContent>
                                    {portfolios.map((portfolio) => (
                                        <SelectItem
                                            key={portfolio.id}
                                            value={portfolio.id.toString()}
                                        >
                                            {portfolio.name}
                                            {portfolio.is_default && ' ⭐'}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </CardContent>
                    </Card>
                )}

                {/* Watchlist Grid */}
                {selectedPortfolio && (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {selectedPortfolio.stocks.map((item) => {
                            const changePercent = item.change_percent || 0;
                            const isPositive = changePercent >= 0;

                            return (
                                <Card
                                    key={item.id}
                                    className="transition-shadow hover:shadow-lg"
                                >
                                    <CardHeader className="pb-3">
                                        <div className="flex items-start justify-between">
                                            <div>
                                                <CardTitle className="text-xl">
                                                    {item.symbol}
                                                </CardTitle>
                                                <CardDescription className="text-xs">
                                                    {item.name}
                                                </CardDescription>
                                            </div>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() =>
                                                    removeFromWatchlist(
                                                        item.id,
                                                        item.symbol,
                                                    )
                                                }
                                                className="h-8 w-8 p-0"
                                            >
                                                <StarOff className="h-4 w-4 text-yellow-500" />
                                            </Button>
                                        </div>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="space-y-3">
                                            <div>
                                                <p className="text-2xl font-bold">
                                                    {formatPrice(
                                                        item.current_price,
                                                    )}
                                                </p>
                                                {item.current_price !== null ? (
                                                    <div className="mt-1 flex items-center gap-2">
                                                        {isPositive ? (
                                                            <TrendingUp className="h-4 w-4 text-green-500" />
                                                        ) : (
                                                            <TrendingDown className="h-4 w-4 text-red-500" />
                                                        )}
                                                        <span
                                                            className={`text-sm font-medium ${
                                                                isPositive
                                                                    ? 'text-green-600'
                                                                    : 'text-red-600'
                                                            }`}
                                                        >
                                                            {formatPercent(
                                                                item.change_percent,
                                                            )}
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <p className="mt-1 text-xs text-gray-400">
                                                        No market data available
                                                    </p>
                                                )}
                                            </div>

                                            {item.volume && (
                                                <div className="text-sm text-gray-500">
                                                    Volume:{' '}
                                                    {item.volume.toLocaleString()}
                                                </div>
                                            )}

                                            {/* Target Prices */}
                                            {(item.pivot.target_buy_price ||
                                                item.pivot
                                                    .target_sell_price) && (
                                                <div className="space-y-1 border-t pt-2">
                                                    {item.pivot
                                                        .target_buy_price && (
                                                        <div className="flex justify-between text-sm">
                                                            <span className="text-gray-500">
                                                                Target Buy:
                                                            </span>
                                                            <span className="font-medium text-green-600">
                                                                Rs.{' '}
                                                                {Number(
                                                                    item.pivot
                                                                        .target_buy_price,
                                                                ).toFixed(2)}
                                                            </span>
                                                        </div>
                                                    )}
                                                    {item.pivot
                                                        .target_sell_price && (
                                                        <div className="flex justify-between text-sm">
                                                            <span className="text-gray-500">
                                                                Target Sell:
                                                            </span>
                                                            <span className="font-medium text-red-600">
                                                                Rs.{' '}
                                                                {Number(
                                                                    item.pivot
                                                                        .target_sell_price,
                                                                ).toFixed(2)}
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                            )}

                                            {/* Alerts */}
                                            {(item.pivot.watch_for_buy ||
                                                item.pivot.watch_for_sell) && (
                                                <div className="flex flex-wrap gap-2">
                                                    {item.pivot
                                                        .watch_for_buy && (
                                                        <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-800 dark:bg-green-900 dark:text-green-200">
                                                            🔔 Buy Alert
                                                        </span>
                                                    )}
                                                    {item.pivot
                                                        .watch_for_sell && (
                                                        <span className="inline-flex items-center rounded-full bg-red-100 px-2 py-1 text-xs font-medium text-red-800 dark:bg-red-900 dark:text-red-200">
                                                            🔔 Sell Alert
                                                        </span>
                                                    )}
                                                </div>
                                            )}

                                            <div className="text-xs text-gray-400">
                                                Added{' '}
                                                {new Date(
                                                    item.pivot.created_at,
                                                ).toLocaleDateString()}
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                )}
            </div>
        </TradingLayout>
    );
}
