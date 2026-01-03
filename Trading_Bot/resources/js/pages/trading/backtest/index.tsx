import { Badge } from '@/components/ui/badge';
import TradingLayout from '@/layouts/trading-layout';
import { cn } from '@/lib/utils';
import {
    Activity,
    BarChart3,
    Calendar,
    ChevronDown,
    ChevronRight,
    DollarSign,
    Download,
    LineChart,
    Loader2,
    Percent,
    PlayCircle,
    Search,
    Target,
    TrendingDown,
    TrendingUp,
    Zap,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Legend,
    Pie,
    PieChart,
    PolarAngleAxis,
    PolarGrid,
    PolarRadiusAxis,
    Radar,
    RadarChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';

interface Strategy {
    id: string;
    name: string;
    description: string;
    parameters: Array<{
        name: string;
        label: string;
        description?: string;
        type: string;
        default: number;
        min?: number;
        max?: number;
    }>;
}

interface BacktestResult {
    strategy_name: string;
    start_date: string;
    end_date: string;
    initial_capital: number;
    final_capital: number;
    total_return: number;
    total_return_percent: number;
    total_trades: number;
    winning_trades: number;
    losing_trades: number;
    win_rate: number;
    max_drawdown: number;
    max_drawdown_percent: number;
    sharpe_ratio: number;
    trades: any[];
    equity_curve: any[];
    positions: any[];
    realized_pnl: number;
    unrealized_pnl: number;
    total_commissions: number;
    avg_win: number;
    avg_loss: number;
    profit_factor: number;
    gross_profit: number;
    gross_loss: number;
}

interface BacktestIndexProps {
    strategies: Strategy[];
    fastApiConnected: boolean;
}

export default function BacktestIndex({
    strategies,
    fastApiConnected,
}: BacktestIndexProps) {
    const [selectedStrategy, setSelectedStrategy] = useState<string>('');
    const [symbol, setSymbol] = useState('NABIL');
    const [searchQuery, setSearchQuery] = useState('NABIL');
    const [showDropdown, setShowDropdown] = useState(false);
    const [searchResults, setSearchResults] = useState<
        Array<{ symbol: string; name: string }>
    >([]);
    const [isSearching, setIsSearching] = useState(false);
    const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const [startDate, setStartDate] = useState('2024-01-01');
    const [endDate, setEndDate] = useState('2024-12-31');
    const [initialCapital, setInitialCapital] = useState(100000);
    const [parameters, setParameters] = useState<Record<string, number>>({});
    const [isRunning, setIsRunning] = useState(false);
    const [result, setResult] = useState<BacktestResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [expandedSections, setExpandedSections] = useState<
        Record<string, boolean>
    >({
        settings: true,
        overview: true,
        charts: true,
        trades: true,
    });

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target as Node)
            ) {
                setShowDropdown(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () =>
            document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Search stocks with debounce
    useEffect(() => {
        if (searchQuery.length < 1) {
            setSearchResults([]);
            setShowDropdown(false);
            return;
        }

        setIsSearching(true);

        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
        }

        searchTimeoutRef.current = setTimeout(async () => {
            try {
                const response = await fetch(
                    `/trading/backtest/search-stocks?q=${encodeURIComponent(searchQuery)}`,
                );
                const data = await response.json();

                if (data.success) {
                    setSearchResults(data.stocks);
                    setShowDropdown(data.stocks.length > 0);
                }
            } catch (error) {
                console.error('Error searching stocks:', error);
            } finally {
                setIsSearching(false);
            }
        }, 300);

        return () => {
            if (searchTimeoutRef.current) {
                clearTimeout(searchTimeoutRef.current);
            }
        };
    }, [searchQuery]);

    const selectedStrategyData = strategies.find(
        (s) => s.id === selectedStrategy,
    );

    const handleStrategyChange = (strategyId: string) => {
        setSelectedStrategy(strategyId);
        const strategy = strategies.find((s) => s.id === strategyId);
        if (strategy) {
            const defaultParams: Record<string, number> = {};
            strategy.parameters.forEach((param) => {
                defaultParams[param.name] = param.default;
            });
            setParameters(defaultParams);
        }
        setResult(null);
        setError(null);
    };

    const handleParameterChange = (name: string, value: number) => {
        setParameters((prev) => ({ ...prev, [name]: value }));
    };

    const toggleSection = (section: string) => {
        setExpandedSections((prev) => ({
            ...prev,
            [section]: !prev[section],
        }));
    };

    const runBacktest = async () => {
        if (!selectedStrategy) {
            setError('Please select a strategy');
            return;
        }

        if (!fastApiConnected) {
            setError(
                'FastAPI service is not connected. Please start the service.',
            );
            return;
        }

        setIsRunning(true);
        setError(null);
        setResult(null);

        try {
            const csrfToken = document
                .querySelector('meta[name="csrf-token"]')
                ?.getAttribute('content');

            if (!csrfToken) {
                throw new Error('CSRF token not found');
            }

            const response = await fetch('/trading/backtest/run', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                    'X-Requested-With': 'XMLHttpRequest',
                },
                body: JSON.stringify({
                    symbol,
                    strategy: selectedStrategy,
                    start_date: startDate,
                    end_date: endDate,
                    initial_capital: initialCapital,
                    parameters,
                }),
            });

            // Check if response is JSON
            const contentType = response.headers.get('content-type');
            if (!contentType || !contentType.includes('application/json')) {
                const text = await response.text();
                console.error('Non-JSON response:', text);
                throw new Error(
                    'Server returned invalid response. Check if FastAPI is running.',
                );
            }

            const data = await response.json();

            if (data.success) {
                setResult(data.result);
            } else {
                setError(data.error || 'Backtest failed');
            }
        } catch (err: any) {
            console.error('Backtest error:', err);
            setError(err.message || 'Failed to run backtest');
        } finally {
            setIsRunning(false);
        }
    };

    const exportResults = () => {
        if (!result) return;

        const data = {
            strategy: result.strategy_name,
            symbol,
            period: `${result.start_date} to ${result.end_date}`,
            metrics: {
                initial_capital: result.initial_capital,
                final_capital: result.final_capital,
                total_return: result.total_return_percent,
                win_rate: result.win_rate,
                sharpe_ratio: result.sharpe_ratio,
                max_drawdown: result.max_drawdown_percent,
            },
            trades: result.trades,
        };

        const blob = new Blob([JSON.stringify(data, null, 2)], {
            type: 'application/json',
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `backtest_${symbol}_${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
    };

    // Prepare chart data
    const equityChartData = result?.equity_curve.map((point) => ({
        date: new Date(point.date).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
        }),
        equity: point.equity,
        cash: point.cash,
        positions: point.positions_value,
    }));

    const drawdownData = result?.equity_curve.map((point, idx) => {
        const peak = Math.max(
            ...result.equity_curve.slice(0, idx + 1).map((p) => p.equity),
        );
        const drawdown = ((point.equity - peak) / peak) * 100;
        return {
            date: new Date(point.date).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
            }),
            drawdown: Math.abs(drawdown),
        };
    });

    const tradeDistribution = result
        ? [
              {
                  name: 'Winning',
                  value: result.winning_trades,
                  color: '#10b981',
              },
              { name: 'Losing', value: result.losing_trades, color: '#ef4444' },
          ]
        : [];

    const monthlyReturns = result?.trades.reduce((acc: any, trade: any) => {
        if (trade.type === 'SELL' && trade.pnl) {
            const month = new Date(trade.timestamp).toLocaleDateString(
                'en-US',
                { month: 'short', year: '2-digit' },
            );
            if (!acc[month]) {
                acc[month] = 0;
            }
            acc[month] += trade.pnl;
        }
        return acc;
    }, {});

    const monthlyReturnsData = monthlyReturns
        ? Object.entries(monthlyReturns).map(([month, pnl]) => ({
              month,
              pnl: pnl as number,
          }))
        : [];

    const performanceRadarData = result
        ? [
              {
                  metric: 'Return',
                  value: Math.min(result.total_return_percent * 10, 100),
              },
              { metric: 'Win Rate', value: result.win_rate },
              {
                  metric: 'Sharpe',
                  value: Math.min(result.sharpe_ratio * 20, 100),
              },
              {
                  metric: 'Risk Control',
                  value: Math.max(100 - result.max_drawdown_percent * 2, 0),
              },
              {
                  metric: 'Trade Freq',
                  value: Math.min((result.total_trades / 365) * 100, 100),
              },
          ]
        : [];

    return (
        <TradingLayout title="Backtesting - TradeWise">
            <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-8 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
                {/* Header */}
                <div className="mb-8">
                    <div className="flex items-center justify-between">
                        <div>
                            <h1 className="flex items-center gap-3 bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-4xl font-bold text-transparent dark:from-blue-400 dark:to-indigo-400">
                                <Zap className="h-10 w-10 text-blue-600 dark:text-blue-400" />
                                Strategy Backtesting Engine
                            </h1>
                            <p className="mt-2 text-gray-600 dark:text-gray-400">
                                Advanced algorithmic strategy testing with
                                real-time analytics
                            </p>
                        </div>
                        <div className="flex items-center gap-4">
                            {result && (
                                <button
                                    onClick={exportResults}
                                    className="flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm transition-all hover:bg-gray-50 dark:bg-slate-800 dark:text-gray-300 dark:hover:bg-slate-700"
                                >
                                    <Download className="h-4 w-4" />
                                    Export
                                </button>
                            )}
                            <Badge
                                variant={
                                    fastApiConnected ? 'default' : 'destructive'
                                }
                                className="text-sm"
                            >
                                {fastApiConnected ? (
                                    <>
                                        <span className="mr-2 inline-block h-2 w-2 animate-pulse rounded-full bg-green-400"></span>
                                        Engine Active
                                    </>
                                ) : (
                                    <>
                                        <span className="mr-2 inline-block h-2 w-2 rounded-full bg-red-400"></span>
                                        Engine Offline
                                    </>
                                )}
                            </Badge>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    {/* Settings Panel */}
                    <div className="lg:col-span-4">
                        <div className="sticky top-8 rounded-2xl border border-blue-200 bg-white p-6 shadow-lg dark:border-blue-900 dark:bg-slate-800">
                            <div
                                className="mb-6 flex cursor-pointer items-center justify-between"
                                onClick={() => toggleSection('settings')}
                            >
                                <h2 className="flex items-center gap-2 text-xl font-bold text-gray-900 dark:text-white">
                                    <Target className="h-5 w-5 text-blue-600" />
                                    Configuration
                                </h2>
                                {expandedSections.settings ? (
                                    <ChevronDown className="h-5 w-5 text-gray-500" />
                                ) : (
                                    <ChevronRight className="h-5 w-5 text-gray-500" />
                                )}
                            </div>

                            {expandedSections.settings && (
                                <div className="space-y-5">
                                    {/* Symbol Input with Autocomplete */}
                                    <div className="relative" ref={dropdownRef}>
                                        <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                                            <Activity className="h-4 w-4" />
                                            Stock Symbol
                                        </label>
                                        <div className="relative">
                                            <input
                                                type="text"
                                                value={searchQuery}
                                                onChange={(e) => {
                                                    setSearchQuery(
                                                        e.target.value.toUpperCase(),
                                                    );
                                                    setShowDropdown(true);
                                                }}
                                                onFocus={() => {
                                                    if (
                                                        searchResults.length > 0
                                                    ) {
                                                        setShowDropdown(true);
                                                    }
                                                }}
                                                className="w-full rounded-lg border-2 border-gray-300 bg-white px-4 py-3 pr-10 text-gray-900 transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-slate-700 dark:text-white"
                                                placeholder="Search symbol (e.g., NABIL, NICA)"
                                            />
                                            <div className="absolute top-1/2 right-3 -translate-y-1/2">
                                                {isSearching ? (
                                                    <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
                                                ) : (
                                                    <Search className="h-4 w-4 text-gray-400" />
                                                )}
                                            </div>
                                        </div>

                                        {/* Autocomplete Dropdown */}
                                        {showDropdown &&
                                            searchResults.length > 0 && (
                                                <div className="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-gray-200 bg-white shadow-lg dark:border-gray-600 dark:bg-slate-700">
                                                    {searchResults.map(
                                                        (stock) => (
                                                            <button
                                                                key={
                                                                    stock.symbol
                                                                }
                                                                type="button"
                                                                onClick={() => {
                                                                    setSymbol(
                                                                        stock.symbol,
                                                                    );
                                                                    setSearchQuery(
                                                                        stock.symbol,
                                                                    );
                                                                    setShowDropdown(
                                                                        false,
                                                                    );
                                                                }}
                                                                className="flex w-full items-center justify-between px-4 py-2.5 text-left transition-colors hover:bg-blue-50 dark:hover:bg-slate-600"
                                                            >
                                                                <span className="font-medium text-gray-900 dark:text-white">
                                                                    {
                                                                        stock.symbol
                                                                    }
                                                                </span>
                                                                <Badge
                                                                    variant="outline"
                                                                    className="text-xs"
                                                                >
                                                                    {stock.name}
                                                                </Badge>
                                                            </button>
                                                        ),
                                                    )}
                                                </div>
                                            )}
                                    </div>

                                    {/* Date Range with Calendar Icon */}
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                                                <Calendar className="h-4 w-4" />
                                                Start Date
                                            </label>
                                            <input
                                                type="date"
                                                value={startDate}
                                                onChange={(e) =>
                                                    setStartDate(e.target.value)
                                                }
                                                className="w-full rounded-lg border-2 border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-slate-700 dark:text-white"
                                            />
                                        </div>
                                        <div>
                                            <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                                                <Calendar className="h-4 w-4" />
                                                End Date
                                            </label>
                                            <input
                                                type="date"
                                                value={endDate}
                                                onChange={(e) =>
                                                    setEndDate(e.target.value)
                                                }
                                                className="w-full rounded-lg border-2 border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-slate-700 dark:text-white"
                                            />
                                        </div>
                                    </div>

                                    {/* Initial Capital */}
                                    <div>
                                        <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                                            <DollarSign className="h-4 w-4" />
                                            Initial Capital (NPR)
                                        </label>
                                        <input
                                            type="number"
                                            value={initialCapital}
                                            onChange={(e) =>
                                                setInitialCapital(
                                                    parseFloat(e.target.value),
                                                )
                                            }
                                            className="w-full rounded-lg border-2 border-gray-300 bg-white px-4 py-3 text-gray-900 transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-slate-700 dark:text-white"
                                            min="1000"
                                            step="1000"
                                        />
                                    </div>

                                    {/* Strategy Selection */}
                                    <div>
                                        <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                                            <LineChart className="h-4 w-4" />
                                            Trading Strategy
                                        </label>
                                        <select
                                            value={selectedStrategy}
                                            onChange={(e) =>
                                                handleStrategyChange(
                                                    e.target.value,
                                                )
                                            }
                                            className="w-full rounded-lg border-2 border-gray-300 bg-white px-4 py-3 text-gray-900 transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-slate-700 dark:text-white"
                                        >
                                            <option value="">
                                                Select a strategy...
                                            </option>
                                            {strategies.map((strategy) => (
                                                <option
                                                    key={strategy.id}
                                                    value={strategy.id}
                                                >
                                                    {strategy.name}
                                                </option>
                                            ))}
                                        </select>
                                        {selectedStrategyData && (
                                            <p className="mt-2 rounded-lg bg-blue-50 p-3 text-sm text-blue-700 dark:bg-blue-900/20 dark:text-blue-300">
                                                {
                                                    selectedStrategyData.description
                                                }
                                            </p>
                                        )}
                                    </div>

                                    {/* Strategy Parameters */}
                                    {selectedStrategyData &&
                                        selectedStrategyData.parameters.length >
                                            0 && (
                                            <div className="space-y-3 rounded-xl border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-50 p-4 dark:border-blue-900 dark:from-slate-700/50 dark:to-slate-600/50">
                                                <h3 className="flex items-center gap-2 font-semibold text-gray-900 dark:text-white">
                                                    <Zap className="h-4 w-4 text-blue-600" />
                                                    Strategy Parameters
                                                </h3>
                                                {selectedStrategyData.parameters.map(
                                                    (param) => (
                                                        <div key={param.name}>
                                                            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                                                {param.label}
                                                            </label>
                                                            {param.description && (
                                                                <p className="mb-2 text-xs text-gray-500 dark:text-gray-400">
                                                                    {
                                                                        param.description
                                                                    }
                                                                </p>
                                                            )}
                                                            <input
                                                                type="number"
                                                                value={
                                                                    parameters[
                                                                        param
                                                                            .name
                                                                    ] ||
                                                                    param.default
                                                                }
                                                                onChange={(e) =>
                                                                    handleParameterChange(
                                                                        param.name,
                                                                        parseFloat(
                                                                            e
                                                                                .target
                                                                                .value,
                                                                        ),
                                                                    )
                                                                }
                                                                min={param.min}
                                                                max={param.max}
                                                                className="w-full rounded-lg border-2 border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-slate-600 dark:text-white"
                                                            />
                                                        </div>
                                                    ),
                                                )}
                                            </div>
                                        )}

                                    {/* Run Button */}
                                    <button
                                        onClick={runBacktest}
                                        disabled={
                                            isRunning ||
                                            !selectedStrategy ||
                                            !fastApiConnected
                                        }
                                        className="relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 px-6 py-4 font-bold text-white shadow-lg transition-all hover:scale-[1.02] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
                                    >
                                        <div className="absolute inset-0 bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 opacity-0 transition-opacity hover:opacity-20"></div>
                                        {isRunning ? (
                                            <>
                                                <Loader2 className="h-5 w-5 animate-spin" />
                                                <span>Running Backtest...</span>
                                            </>
                                        ) : (
                                            <>
                                                <PlayCircle className="h-5 w-5" />
                                                <span>Run Backtest</span>
                                            </>
                                        )}
                                    </button>

                                    {!fastApiConnected && (
                                        <div className="rounded-lg bg-red-50 p-4 dark:bg-red-900/20">
                                            <p className="text-center text-sm font-medium text-red-600 dark:text-red-400">
                                                ⚠️ FastAPI service offline.
                                                Start the engine first.
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Results Panel */}
                    <div className="lg:col-span-8">
                        {error && (
                            <div className="mb-6 rounded-2xl border-2 border-red-200 bg-red-50 p-6 animate-in fade-in slide-in-from-top-4 dark:border-red-900 dark:bg-red-900/20">
                                <p className="font-medium text-red-600 dark:text-red-400">
                                    {error}
                                </p>
                            </div>
                        )}

                        {result ? (
                            <div className="space-y-6">
                                {/* Performance Overview */}
                                <div className="rounded-2xl border border-blue-200 bg-white p-6 shadow-lg animate-in fade-in slide-in-from-bottom-4 dark:border-blue-900 dark:bg-slate-800">
                                    <div className="mb-6 flex items-center justify-between">
                                        <h2 className="flex items-center gap-2 text-2xl font-bold text-gray-900 dark:text-white">
                                            <BarChart3 className="h-6 w-6 text-blue-600" />
                                            Performance Overview
                                        </h2>
                                        <Badge
                                            variant={
                                                result.total_return > 0
                                                    ? 'default'
                                                    : 'destructive'
                                            }
                                            className="px-4 py-1 text-base"
                                        >
                                            {result.strategy_name}
                                        </Badge>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                                        <AnimatedMetricCard
                                            label="Total Return"
                                            value={`${result.total_return_percent.toFixed(2)}%`}
                                            subValue={`NPR ${result.total_return.toLocaleString()}`}
                                            trend={
                                                result.total_return > 0
                                                    ? 'up'
                                                    : 'down'
                                            }
                                            icon={
                                                <Percent className="h-5 w-5" />
                                            }
                                        />
                                        <AnimatedMetricCard
                                            label="Win Rate"
                                            value={`${result.win_rate.toFixed(1)}%`}
                                            subValue={`${result.winning_trades}/${result.total_trades} wins`}
                                            icon={
                                                <Target className="h-5 w-5" />
                                            }
                                        />
                                        <AnimatedMetricCard
                                            label="Sharpe Ratio"
                                            value={result.sharpe_ratio.toFixed(
                                                2,
                                            )}
                                            subValue="Risk-adjusted"
                                            icon={
                                                <TrendingUp className="h-5 w-5" />
                                            }
                                        />
                                        <AnimatedMetricCard
                                            label="Max Drawdown"
                                            value={`${result.max_drawdown_percent.toFixed(2)}%`}
                                            subValue={`NPR ${result.max_drawdown.toLocaleString()}`}
                                            trend="down"
                                            icon={
                                                <TrendingDown className="h-5 w-5" />
                                            }
                                        />
                                    </div>

                                    <div className="mt-6 grid grid-cols-2 gap-4">
                                        <div className="group rounded-xl border-2 border-green-200 bg-gradient-to-br from-green-50 to-emerald-50 p-5 transition-all hover:shadow-lg dark:border-green-900 dark:from-green-900/20 dark:to-emerald-900/20">
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <p className="text-sm font-medium text-green-700 dark:text-green-400">
                                                        Initial Capital
                                                    </p>
                                                    <p className="mt-2 text-3xl font-bold text-green-900 dark:text-green-300">
                                                        NPR{' '}
                                                        {result.initial_capital.toLocaleString()}
                                                    </p>
                                                </div>
                                                <DollarSign className="h-12 w-12 text-green-600/20 transition-all group-hover:scale-110" />
                                            </div>
                                        </div>
                                        <div className="group rounded-xl border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-50 p-5 transition-all hover:shadow-lg dark:border-blue-900 dark:from-blue-900/20 dark:to-indigo-900/20">
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <p className="text-sm font-medium text-blue-700 dark:text-blue-400">
                                                        Final Capital
                                                    </p>
                                                    <p className="mt-2 text-3xl font-bold text-blue-900 dark:text-blue-300">
                                                        NPR{' '}
                                                        {result.final_capital.toLocaleString()}
                                                    </p>
                                                </div>
                                                <DollarSign className="h-12 w-12 text-blue-600/20 transition-all group-hover:scale-110" />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Charts Section */}
                                <div className="space-y-6">
                                    {/* Equity Curve */}
                                    <ChartSection
                                        title="Equity Curve"
                                        icon={<LineChart className="h-5 w-5" />}
                                    >
                                        <ResponsiveContainer
                                            width="100%"
                                            height={350}
                                        >
                                            <AreaChart data={equityChartData}>
                                                <defs>
                                                    <linearGradient
                                                        id="equityGradient"
                                                        x1="0"
                                                        y1="0"
                                                        x2="0"
                                                        y2="1"
                                                    >
                                                        <stop
                                                            offset="5%"
                                                            stopColor="#3b82f6"
                                                            stopOpacity={0.8}
                                                        />
                                                        <stop
                                                            offset="95%"
                                                            stopColor="#3b82f6"
                                                            stopOpacity={0.1}
                                                        />
                                                    </linearGradient>
                                                </defs>
                                                <CartesianGrid
                                                    strokeDasharray="3 3"
                                                    stroke="#e5e7eb"
                                                    opacity={0.3}
                                                />
                                                <XAxis
                                                    dataKey="date"
                                                    stroke="#6b7280"
                                                    fontSize={12}
                                                />
                                                <YAxis
                                                    stroke="#6b7280"
                                                    fontSize={12}
                                                    tickFormatter={(value) =>
                                                        `${(value / 1000).toFixed(0)}K`
                                                    }
                                                />
                                                <Tooltip
                                                    contentStyle={{
                                                        backgroundColor:
                                                            'rgba(255, 255, 255, 0.95)',
                                                        border: 'none',
                                                        borderRadius: '12px',
                                                        boxShadow:
                                                            '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                                                    }}
                                                />
                                                <Legend />
                                                <Area
                                                    type="monotone"
                                                    dataKey="equity"
                                                    stroke="#3b82f6"
                                                    strokeWidth={3}
                                                    fill="url(#equityGradient)"
                                                    name="Portfolio Value"
                                                />
                                            </AreaChart>
                                        </ResponsiveContainer>
                                    </ChartSection>

                                    {/* Two Column Charts */}
                                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                                        {/* Drawdown Chart */}
                                        <ChartSection
                                            title="Drawdown Analysis"
                                            icon={
                                                <TrendingDown className="h-5 w-5" />
                                            }
                                        >
                                            <ResponsiveContainer
                                                width="100%"
                                                height={250}
                                            >
                                                <AreaChart data={drawdownData}>
                                                    <defs>
                                                        <linearGradient
                                                            id="drawdownGradient"
                                                            x1="0"
                                                            y1="0"
                                                            x2="0"
                                                            y2="1"
                                                        >
                                                            <stop
                                                                offset="5%"
                                                                stopColor="#ef4444"
                                                                stopOpacity={
                                                                    0.8
                                                                }
                                                            />
                                                            <stop
                                                                offset="95%"
                                                                stopColor="#ef4444"
                                                                stopOpacity={
                                                                    0.1
                                                                }
                                                            />
                                                        </linearGradient>
                                                    </defs>
                                                    <CartesianGrid
                                                        strokeDasharray="3 3"
                                                        stroke="#e5e7eb"
                                                        opacity={0.3}
                                                    />
                                                    <XAxis
                                                        dataKey="date"
                                                        stroke="#6b7280"
                                                        fontSize={11}
                                                    />
                                                    <YAxis
                                                        stroke="#6b7280"
                                                        fontSize={11}
                                                        tickFormatter={(
                                                            value,
                                                        ) =>
                                                            `${value.toFixed(1)}%`
                                                        }
                                                    />
                                                    <Tooltip
                                                        contentStyle={{
                                                            backgroundColor:
                                                                'rgba(255, 255, 255, 0.95)',
                                                            border: 'none',
                                                            borderRadius:
                                                                '12px',
                                                            boxShadow:
                                                                '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                                                        }}
                                                        formatter={(
                                                            value: any,
                                                        ) =>
                                                            `${value.toFixed(2)}%`
                                                        }
                                                    />
                                                    <Area
                                                        type="monotone"
                                                        dataKey="drawdown"
                                                        stroke="#ef4444"
                                                        strokeWidth={2}
                                                        fill="url(#drawdownGradient)"
                                                        name="Drawdown %"
                                                    />
                                                </AreaChart>
                                            </ResponsiveContainer>
                                        </ChartSection>

                                        {/* Trade Distribution */}
                                        <ChartSection
                                            title="Win/Loss Distribution"
                                            icon={
                                                <Target className="h-5 w-5" />
                                            }
                                        >
                                            <ResponsiveContainer
                                                width="100%"
                                                height={250}
                                            >
                                                <PieChart>
                                                    <Pie
                                                        data={tradeDistribution}
                                                        cx="50%"
                                                        cy="50%"
                                                        innerRadius={60}
                                                        outerRadius={90}
                                                        paddingAngle={5}
                                                        dataKey="value"
                                                        label={(entry) =>
                                                            `${entry.name}: ${entry.value}`
                                                        }
                                                    >
                                                        {tradeDistribution.map(
                                                            (entry, index) => (
                                                                <Cell
                                                                    key={`cell-${index}`}
                                                                    fill={
                                                                        entry.color
                                                                    }
                                                                />
                                                            ),
                                                        )}
                                                    </Pie>
                                                    <Tooltip
                                                        contentStyle={{
                                                            backgroundColor:
                                                                'rgba(255, 255, 255, 0.95)',
                                                            border: 'none',
                                                            borderRadius:
                                                                '12px',
                                                            boxShadow:
                                                                '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                                                        }}
                                                    />
                                                </PieChart>
                                            </ResponsiveContainer>
                                        </ChartSection>
                                    </div>

                                    {/* Monthly Returns & Performance Radar */}
                                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                                        {/* Monthly Returns */}
                                        <ChartSection
                                            title="Monthly Returns"
                                            icon={
                                                <BarChart3 className="h-5 w-5" />
                                            }
                                        >
                                            <ResponsiveContainer
                                                width="100%"
                                                height={250}
                                            >
                                                <BarChart
                                                    data={monthlyReturnsData}
                                                >
                                                    <CartesianGrid
                                                        strokeDasharray="3 3"
                                                        stroke="#e5e7eb"
                                                        opacity={0.3}
                                                    />
                                                    <XAxis
                                                        dataKey="month"
                                                        stroke="#6b7280"
                                                        fontSize={11}
                                                    />
                                                    <YAxis
                                                        stroke="#6b7280"
                                                        fontSize={11}
                                                    />
                                                    <Tooltip
                                                        contentStyle={{
                                                            backgroundColor:
                                                                'rgba(255, 255, 255, 0.95)',
                                                            border: 'none',
                                                            borderRadius:
                                                                '12px',
                                                            boxShadow:
                                                                '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                                                        }}
                                                        formatter={(
                                                            value: any,
                                                        ) =>
                                                            `NPR ${value.toFixed(2)}`
                                                        }
                                                    />
                                                    <Bar
                                                        dataKey="pnl"
                                                        fill="#3b82f6"
                                                        radius={[8, 8, 0, 0]}
                                                    >
                                                        {monthlyReturnsData.map(
                                                            (entry, index) => (
                                                                <Cell
                                                                    key={`cell-${index}`}
                                                                    fill={
                                                                        entry.pnl >
                                                                        0
                                                                            ? '#10b981'
                                                                            : '#ef4444'
                                                                    }
                                                                />
                                                            ),
                                                        )}
                                                    </Bar>
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </ChartSection>

                                        {/* Performance Radar */}
                                        <ChartSection
                                            title="Performance Metrics"
                                            icon={
                                                <Activity className="h-5 w-5" />
                                            }
                                        >
                                            <ResponsiveContainer
                                                width="100%"
                                                height={250}
                                            >
                                                <RadarChart
                                                    data={performanceRadarData}
                                                >
                                                    <PolarGrid stroke="#e5e7eb" />
                                                    <PolarAngleAxis
                                                        dataKey="metric"
                                                        stroke="#6b7280"
                                                        fontSize={11}
                                                    />
                                                    <PolarRadiusAxis
                                                        angle={90}
                                                        domain={[0, 100]}
                                                        stroke="#6b7280"
                                                        fontSize={10}
                                                    />
                                                    <Radar
                                                        name="Performance"
                                                        dataKey="value"
                                                        stroke="#3b82f6"
                                                        fill="#3b82f6"
                                                        fillOpacity={0.6}
                                                    />
                                                    <Tooltip
                                                        contentStyle={{
                                                            backgroundColor:
                                                                'rgba(255, 255, 255, 0.95)',
                                                            border: 'none',
                                                            borderRadius:
                                                                '12px',
                                                            boxShadow:
                                                                '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                                                        }}
                                                    />
                                                </RadarChart>
                                            </ResponsiveContainer>
                                        </ChartSection>
                                    </div>
                                </div>

                                {/* P&L Section - Zerodha Style */}
                                <div className="rounded-2xl border border-blue-200 bg-white p-6 shadow-lg animate-in fade-in slide-in-from-bottom-4 dark:border-blue-900 dark:bg-slate-800">
                                    <h2 className="mb-6 flex items-center gap-2 text-2xl font-bold text-gray-900 dark:text-white">
                                        <DollarSign className="h-6 w-6 text-blue-600" />
                                        Profit & Loss Analysis
                                    </h2>

                                    {/* Overall P&L Summary */}
                                    <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
                                        <div className="rounded-xl border-2 border-gray-200 bg-gradient-to-br from-gray-50 to-white p-5 dark:border-gray-700 dark:from-slate-700 dark:to-slate-800">
                                            <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                                                Total P&L
                                            </p>
                                            <p
                                                className={cn(
                                                    'mt-2 text-3xl font-bold',
                                                    result.total_return > 0
                                                        ? 'text-green-600 dark:text-green-400'
                                                        : result.total_return <
                                                            0
                                                          ? 'text-red-600 dark:text-red-400'
                                                          : 'text-gray-600',
                                                )}
                                            >
                                                {result.total_return > 0
                                                    ? '+'
                                                    : ''}
                                                NPR{' '}
                                                {result.total_return.toFixed(2)}
                                            </p>
                                            <p className="mt-1 text-sm text-gray-500">
                                                {result.total_return_percent > 0
                                                    ? '+'
                                                    : ''}
                                                {result.total_return_percent.toFixed(
                                                    2,
                                                )}
                                                %
                                            </p>
                                        </div>

                                        <div className="rounded-xl border-2 border-green-200 bg-gradient-to-br from-green-50 to-emerald-50 p-5 dark:border-green-900 dark:from-green-900/20 dark:to-emerald-900/20">
                                            <p className="text-sm font-medium text-green-700 dark:text-green-400">
                                                Realized P&L
                                            </p>
                                            <p className="mt-2 text-3xl font-bold text-green-600 dark:text-green-400">
                                                {result.realized_pnl > 0
                                                    ? '+'
                                                    : ''}
                                                NPR{' '}
                                                {result.realized_pnl.toFixed(2)}
                                            </p>
                                            <p className="mt-1 text-xs text-green-600 dark:text-green-500">
                                                From {result.total_trades}{' '}
                                                closed trades
                                            </p>
                                        </div>

                                        <div className="rounded-xl border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-50 p-5 dark:border-blue-900 dark:from-blue-900/20 dark:to-indigo-900/20">
                                            <p className="text-sm font-medium text-blue-700 dark:text-blue-400">
                                                Unrealized P&L
                                            </p>
                                            <p
                                                className={cn(
                                                    'mt-2 text-3xl font-bold',
                                                    result.unrealized_pnl > 0
                                                        ? 'text-blue-600 dark:text-blue-400'
                                                        : 'text-gray-600',
                                                )}
                                            >
                                                {result.unrealized_pnl > 0
                                                    ? '+'
                                                    : ''}
                                                NPR{' '}
                                                {result.unrealized_pnl.toFixed(
                                                    2,
                                                )}
                                            </p>
                                            <p className="mt-1 text-xs text-blue-600 dark:text-blue-500">
                                                From {result.positions.length}{' '}
                                                open positions
                                            </p>
                                        </div>
                                    </div>

                                    {/* Detailed P&L Metrics */}
                                    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                                        <PLMetricCard
                                            label="Gross Profit"
                                            value={`NPR ${result.gross_profit.toFixed(2)}`}
                                            trend="up"
                                        />
                                        <PLMetricCard
                                            label="Gross Loss"
                                            value={`NPR ${Math.abs(result.gross_loss).toFixed(2)}`}
                                            trend="down"
                                        />
                                        <PLMetricCard
                                            label="Average Win"
                                            value={`NPR ${result.avg_win.toFixed(2)}`}
                                            subValue={`${result.winning_trades} winning trades`}
                                        />
                                        <PLMetricCard
                                            label="Average Loss"
                                            value={`NPR ${Math.abs(result.avg_loss).toFixed(2)}`}
                                            subValue={`${result.losing_trades} losing trades`}
                                        />
                                        <PLMetricCard
                                            label="Profit Factor"
                                            value={result.profit_factor.toFixed(
                                                2,
                                            )}
                                            subValue={
                                                result.profit_factor > 1
                                                    ? 'Profitable'
                                                    : 'Unprofitable'
                                            }
                                        />
                                        <PLMetricCard
                                            label="Total Commissions"
                                            value={`NPR ${result.total_commissions.toFixed(2)}`}
                                            subValue="Fees paid"
                                        />
                                        <PLMetricCard
                                            label="Net Profit"
                                            value={`NPR ${(result.realized_pnl - result.total_commissions).toFixed(2)}`}
                                            subValue="After commissions"
                                        />
                                        <PLMetricCard
                                            label="Win/Loss Ratio"
                                            value={(
                                                Math.abs(
                                                    result.avg_win /
                                                        result.avg_loss,
                                                ) || 0
                                            ).toFixed(2)}
                                            subValue="Avg win ÷ Avg loss"
                                        />
                                    </div>

                                    {/* P&L Breakdown Chart */}
                                    {result.trades.length > 0 && (
                                        <div className="mt-6">
                                            <h3 className="mb-4 text-lg font-semibold text-gray-900 dark:text-white">
                                                Trade-by-Trade P&L
                                            </h3>
                                            <ResponsiveContainer
                                                width="100%"
                                                height={200}
                                            >
                                                <BarChart
                                                    data={result.trades
                                                        .filter(
                                                            (t) =>
                                                                t.type ===
                                                                'SELL',
                                                        )
                                                        .map((t, idx) => ({
                                                            trade: `#${idx + 1}`,
                                                            pnl: t.pnl || 0,
                                                        }))}
                                                >
                                                    <CartesianGrid
                                                        strokeDasharray="3 3"
                                                        stroke="#e5e7eb"
                                                        opacity={0.3}
                                                    />
                                                    <XAxis
                                                        dataKey="trade"
                                                        stroke="#6b7280"
                                                        fontSize={10}
                                                    />
                                                    <YAxis
                                                        stroke="#6b7280"
                                                        fontSize={10}
                                                    />
                                                    <Tooltip
                                                        contentStyle={{
                                                            backgroundColor:
                                                                'rgba(255, 255, 255, 0.95)',
                                                            border: 'none',
                                                            borderRadius:
                                                                '12px',
                                                            boxShadow:
                                                                '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                                                        }}
                                                        formatter={(
                                                            value: any,
                                                        ) =>
                                                            `NPR ${value.toFixed(2)}`
                                                        }
                                                    />
                                                    <Bar
                                                        dataKey="pnl"
                                                        fill="#3b82f6"
                                                        radius={[4, 4, 0, 0]}
                                                    >
                                                        {result.trades
                                                            .filter(
                                                                (t) =>
                                                                    t.type ===
                                                                    'SELL',
                                                            )
                                                            .map((t, index) => (
                                                                <Cell
                                                                    key={`cell-${index}`}
                                                                    fill={
                                                                        t.pnl >
                                                                        0
                                                                            ? '#10b981'
                                                                            : '#ef4444'
                                                                    }
                                                                />
                                                            ))}
                                                    </Bar>
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </div>
                                    )}
                                </div>

                                {/* Trade History */}
                                {result.trades && result.trades.length > 0 && (
                                    <div className="rounded-2xl border border-blue-200 bg-white p-6 shadow-lg animate-in fade-in slide-in-from-bottom-4 dark:border-blue-900 dark:bg-slate-800">
                                        <h2 className="mb-4 flex items-center gap-2 text-xl font-bold text-gray-900 dark:text-white">
                                            <Activity className="h-5 w-5 text-blue-600" />
                                            Trade History
                                            <Badge variant="secondary">
                                                {result.trades.length} trades
                                            </Badge>
                                        </h2>
                                        <div className="max-h-96 overflow-y-auto rounded-lg border border-gray-200 dark:border-gray-700">
                                            <table className="w-full">
                                                <thead className="sticky top-0 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-slate-700 dark:to-slate-600">
                                                    <tr>
                                                        <th className="px-4 py-3 text-left text-xs font-bold tracking-wider text-gray-700 uppercase dark:text-gray-300">
                                                            Date
                                                        </th>
                                                        <th className="px-4 py-3 text-left text-xs font-bold tracking-wider text-gray-700 uppercase dark:text-gray-300">
                                                            Type
                                                        </th>
                                                        <th className="px-4 py-3 text-right text-xs font-bold tracking-wider text-gray-700 uppercase dark:text-gray-300">
                                                            Qty
                                                        </th>
                                                        <th className="px-4 py-3 text-right text-xs font-bold tracking-wider text-gray-700 uppercase dark:text-gray-300">
                                                            Price
                                                        </th>
                                                        <th className="px-4 py-3 text-right text-xs font-bold tracking-wider text-gray-700 uppercase dark:text-gray-300">
                                                            Total
                                                        </th>
                                                        <th className="px-4 py-3 text-right text-xs font-bold tracking-wider text-gray-700 uppercase dark:text-gray-300">
                                                            P&L
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                                    {result.trades.map(
                                                        (trade, idx) => (
                                                            <tr
                                                                key={idx}
                                                                className="transition-colors hover:bg-gray-50 dark:hover:bg-slate-700/50"
                                                            >
                                                                <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                                                                    {new Date(
                                                                        trade.timestamp,
                                                                    ).toLocaleDateString()}
                                                                </td>
                                                                <td className="px-4 py-3">
                                                                    <Badge
                                                                        variant={
                                                                            trade.type ===
                                                                            'BUY'
                                                                                ? 'default'
                                                                                : 'secondary'
                                                                        }
                                                                        className="font-bold"
                                                                    >
                                                                        {
                                                                            trade.type
                                                                        }
                                                                    </Badge>
                                                                </td>
                                                                <td className="px-4 py-3 text-right text-sm font-medium text-gray-900 dark:text-white">
                                                                    {
                                                                        trade.quantity
                                                                    }
                                                                </td>
                                                                <td className="px-4 py-3 text-right font-mono text-sm text-gray-900 dark:text-white">
                                                                    {trade.price.toFixed(
                                                                        2,
                                                                    )}
                                                                </td>
                                                                <td className="px-4 py-3 text-right font-mono text-sm text-gray-900 dark:text-white">
                                                                    {trade.total.toFixed(
                                                                        2,
                                                                    )}
                                                                </td>
                                                                <td
                                                                    className={cn(
                                                                        'px-4 py-3 text-right text-sm font-bold',
                                                                        trade.pnl >
                                                                            0
                                                                            ? 'text-green-600 dark:text-green-400'
                                                                            : trade.pnl <
                                                                                0
                                                                              ? 'text-red-600 dark:text-red-400'
                                                                              : 'text-gray-500',
                                                                    )}
                                                                >
                                                                    {trade.pnl
                                                                        ? `${trade.pnl > 0 ? '+' : ''}${trade.pnl.toFixed(2)}`
                                                                        : '-'}
                                                                </td>
                                                            </tr>
                                                        ),
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="flex h-[600px] items-center justify-center rounded-2xl border-2 border-dashed border-gray-300 bg-white/50 shadow-sm dark:border-gray-700 dark:bg-slate-800/50">
                                <div className="text-center">
                                    <BarChart3 className="mx-auto h-24 w-24 text-gray-300 dark:text-gray-600" />
                                    <p className="mt-6 text-xl font-medium text-gray-600 dark:text-gray-400">
                                        Ready to Test Your Strategy
                                    </p>
                                    <p className="mt-2 text-sm text-gray-500 dark:text-gray-500">
                                        Configure your parameters and run a
                                        backtest to see detailed analytics
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </TradingLayout>
    );
}

// Animated Metric Card Component
interface AnimatedMetricCardProps {
    label: string;
    value: string;
    subValue?: string;
    trend?: 'up' | 'down';
    icon?: React.ReactNode;
}

function AnimatedMetricCard({
    label,
    value,
    subValue,
    trend,
    icon,
}: AnimatedMetricCardProps) {
    return (
        <div className="group relative overflow-hidden rounded-xl border-2 border-gray-200 bg-gradient-to-br from-white to-gray-50 p-5 transition-all hover:scale-105 hover:shadow-xl dark:border-gray-700 dark:from-slate-800 dark:to-slate-700">
            <div className="absolute top-0 right-0 h-20 w-20 translate-x-8 -translate-y-8 rounded-full bg-blue-500/10 transition-transform group-hover:scale-150"></div>
            <div className="relative">
                <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                        {label}
                    </p>
                    <div
                        className={cn(
                            'rounded-lg p-2',
                            trend === 'up'
                                ? 'bg-green-100 text-green-600 dark:bg-green-900/30'
                                : trend === 'down'
                                  ? 'bg-red-100 text-red-600 dark:bg-red-900/30'
                                  : 'bg-blue-100 text-blue-600 dark:bg-blue-900/30',
                        )}
                    >
                        {icon}
                        {trend === 'up' && <TrendingUp className="h-4 w-4" />}
                        {trend === 'down' && (
                            <TrendingDown className="h-4 w-4" />
                        )}
                    </div>
                </div>
                <p
                    className={cn(
                        'mt-3 text-3xl font-bold transition-colors',
                        trend === 'up'
                            ? 'text-green-600 dark:text-green-400'
                            : trend === 'down'
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-gray-900 dark:text-white',
                    )}
                >
                    {value}
                </p>
                {subValue && (
                    <p className="mt-2 text-xs font-medium text-gray-500 dark:text-gray-500">
                        {subValue}
                    </p>
                )}
            </div>
        </div>
    );
}

// Chart Section Component
interface ChartSectionProps {
    title: string;
    icon?: React.ReactNode;
    children: React.ReactNode;
}

function ChartSection({ title, icon, children }: ChartSectionProps) {
    return (
        <div className="rounded-2xl border border-blue-200 bg-white p-6 shadow-lg animate-in fade-in slide-in-from-bottom-4 dark:border-blue-900 dark:bg-slate-800">
            <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-gray-900 dark:text-white">
                {icon}
                {title}
            </h3>
            {children}
        </div>
    );
}

// P&L Metric Card Component
interface PLMetricCardProps {
    label: string;
    value: string;
    subValue?: string;
    trend?: 'up' | 'down';
}

function PLMetricCard({ label, value, subValue, trend }: PLMetricCardProps) {
    return (
        <div className="rounded-lg border border-gray-200 bg-gradient-to-br from-gray-50 to-white p-4 dark:border-gray-700 dark:from-slate-700 dark:to-slate-800">
            <p className="text-xs font-medium tracking-wider text-gray-600 uppercase dark:text-gray-400">
                {label}
            </p>
            <p
                className={cn(
                    'mt-2 text-xl font-bold',
                    trend === 'up'
                        ? 'text-green-600 dark:text-green-400'
                        : trend === 'down'
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-gray-900 dark:text-white',
                )}
            >
                {value}
            </p>
            {subValue && (
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {subValue}
                </p>
            )}
        </div>
    );
}
