import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import TradingLayout from '@/layouts/trading-layout';
import { Head } from '@inertiajs/react';
import axios from 'axios';
import {
    DollarSign,
    Percent,
    Target,
    TrendingDown,
    TrendingUp,
    Trophy,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Legend,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';

interface PerformanceStats {
    overview: {
        total_trades: number;
        winning_trades: number;
        losing_trades: number;
        win_rate: number;
        total_pnl: number;
        unrealized_pnl: number;
        net_pnl: number;
        average_win: number;
        average_loss: number;
        profit_factor: number;
        largest_win: number;
        largest_loss: number;
        total_fees: number;
    };
    pnl_chart: Array<{
        date: string;
        pnl: number;
        cumulative_pnl: number;
    }>;
    trade_distribution: {
        buy?: number;
        sell?: number;
    };
    top_performers: Array<{
        symbol: string;
        total_pnl: number;
        trades: number;
    }>;
    worst_performers: Array<{
        symbol: string;
        total_pnl: number;
        trades: number;
    }>;
    monthly_performance: Array<{
        month: string;
        total_pnl: number;
        trades: number;
        wins: number;
        losses: number;
        win_rate: number;
    }>;
}

export default function PerformanceAnalytics() {
    const [stats, setStats] = useState<PerformanceStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        fetchPerformanceData();
    }, []);

    const fetchPerformanceData = async () => {
        try {
            setLoading(true);
            setError(null);
            const response = await axios.get('/api/trading/performance');
            if (response.data.success) {
                setStats(response.data.stats);
            }
        } catch (err: any) {
            console.error('Error fetching performance data:', err);
            setError(
                err.response?.data?.message ||
                    'Failed to load performance data',
            );
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <TradingLayout>
                <Head title="Performance Analytics" />
                <div className="container mx-auto p-6">
                    <div className="flex h-64 items-center justify-center">
                        <div className="text-lg text-muted-foreground">
                            Loading performance data...
                        </div>
                    </div>
                </div>
            </TradingLayout>
        );
    }

    if (error || !stats) {
        return (
            <TradingLayout>
                <Head title="Performance Analytics" />
                <div className="container mx-auto p-6">
                    <div className="flex h-64 items-center justify-center">
                        <div className="text-lg text-destructive">
                            {error || 'No data available'}
                        </div>
                    </div>
                </div>
            </TradingLayout>
        );
    }

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('en-NP', {
            style: 'currency',
            currency: 'NPR',
            minimumFractionDigits: 2,
        }).format(value);
    };

    return (
        <TradingLayout>
            <Head title="Performance Analytics" />

            <div className="container mx-auto space-y-6 p-6">
                <div className="flex items-center justify-between">
                    <h1 className="text-3xl font-bold">
                        Performance Analytics
                    </h1>
                </div>

                {/* Overview Cards */}
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium">
                                Total P/L
                            </CardTitle>
                            <DollarSign className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div
                                className={`text-2xl font-bold ${stats.overview.net_pnl >= 0 ? 'text-green-600' : 'text-red-600'}`}
                            >
                                {formatCurrency(stats.overview.net_pnl)}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Realized:{' '}
                                {formatCurrency(stats.overview.total_pnl)} |
                                Unrealized:{' '}
                                {formatCurrency(stats.overview.unrealized_pnl)}
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium">
                                Win Rate
                            </CardTitle>
                            <Percent className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {stats.overview.win_rate}%
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                {stats.overview.winning_trades} wins /{' '}
                                {stats.overview.losing_trades} losses
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium">
                                Total Trades
                            </CardTitle>
                            <Target className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {stats.overview.total_trades}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Avg Win:{' '}
                                {formatCurrency(stats.overview.average_win)}
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium">
                                Profit Factor
                            </CardTitle>
                            <Trophy className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {stats.overview.profit_factor.toFixed(2)}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Avg Loss:{' '}
                                {formatCurrency(stats.overview.average_loss)}
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* P/L Chart */}
                <Card>
                    <CardHeader>
                        <CardTitle>Cumulative P/L Over Time</CardTitle>
                        <CardDescription>
                            Your trading performance progression
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {stats.pnl_chart.length > 0 ? (
                            <ResponsiveContainer width="100%" height={300}>
                                <LineChart data={stats.pnl_chart}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="date" />
                                    <YAxis />
                                    <Tooltip
                                        formatter={(value: number) =>
                                            formatCurrency(value)
                                        }
                                    />
                                    <Legend />
                                    <Line
                                        type="monotone"
                                        dataKey="cumulative_pnl"
                                        stroke="#8884d8"
                                        name="Cumulative P/L"
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="py-12 text-center text-muted-foreground">
                                No trade data available
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Monthly Performance */}
                <Card>
                    <CardHeader>
                        <CardTitle>Monthly Performance</CardTitle>
                        <CardDescription>
                            Last 12 months breakdown
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {stats.monthly_performance.length > 0 ? (
                            <ResponsiveContainer width="100%" height={300}>
                                <BarChart data={stats.monthly_performance}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="month" />
                                    <YAxis />
                                    <Tooltip
                                        formatter={(value: number) =>
                                            formatCurrency(value)
                                        }
                                    />
                                    <Legend />
                                    <Bar
                                        dataKey="total_pnl"
                                        fill="#82ca9d"
                                        name="Monthly P/L"
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="py-12 text-center text-muted-foreground">
                                No monthly data available
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Top and Worst Performers */}
                <div className="grid gap-4 md:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <TrendingUp className="h-5 w-5 text-green-600" />
                                Top Performers
                            </CardTitle>
                            <CardDescription>
                                Best performing stocks
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {stats.top_performers.length > 0 ? (
                                <div className="space-y-3">
                                    {stats.top_performers.map((stock, idx) => (
                                        <div
                                            key={idx}
                                            className="flex items-center justify-between"
                                        >
                                            <div>
                                                <div className="font-semibold">
                                                    {stock.symbol}
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    {stock.trades} trades
                                                </div>
                                            </div>
                                            <div className="font-bold text-green-600">
                                                {formatCurrency(
                                                    stock.total_pnl,
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="py-6 text-center text-muted-foreground">
                                    No data available
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <TrendingDown className="h-5 w-5 text-red-600" />
                                Worst Performers
                            </CardTitle>
                            <CardDescription>
                                Stocks to watch or avoid
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {stats.worst_performers.length > 0 ? (
                                <div className="space-y-3">
                                    {stats.worst_performers.map(
                                        (stock, idx) => (
                                            <div
                                                key={idx}
                                                className="flex items-center justify-between"
                                            >
                                                <div>
                                                    <div className="font-semibold">
                                                        {stock.symbol}
                                                    </div>
                                                    <div className="text-xs text-muted-foreground">
                                                        {stock.trades} trades
                                                    </div>
                                                </div>
                                                <div className="font-bold text-red-600">
                                                    {formatCurrency(
                                                        stock.total_pnl,
                                                    )}
                                                </div>
                                            </div>
                                        ),
                                    )}
                                </div>
                            ) : (
                                <div className="py-6 text-center text-muted-foreground">
                                    No data available
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Additional Metrics */}
                <Card>
                    <CardHeader>
                        <CardTitle>Risk & Reward Metrics</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid gap-4 md:grid-cols-3">
                            <div className="space-y-1">
                                <div className="text-sm text-muted-foreground">
                                    Largest Win
                                </div>
                                <div className="text-lg font-bold text-green-600">
                                    {formatCurrency(stats.overview.largest_win)}
                                </div>
                            </div>
                            <div className="space-y-1">
                                <div className="text-sm text-muted-foreground">
                                    Largest Loss
                                </div>
                                <div className="text-lg font-bold text-red-600">
                                    {formatCurrency(
                                        stats.overview.largest_loss,
                                    )}
                                </div>
                            </div>
                            <div className="space-y-1">
                                <div className="text-sm text-muted-foreground">
                                    Total Fees Paid
                                </div>
                                <div className="text-lg font-bold">
                                    {formatCurrency(stats.overview.total_fees)}
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </TradingLayout>
    );
}
