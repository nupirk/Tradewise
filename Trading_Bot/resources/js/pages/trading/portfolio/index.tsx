import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import TradingLayout from '@/layouts/trading-layout';
import { cn } from '@/lib/utils';
import { Head, router, useForm } from '@inertiajs/react';
import {
    EyeIcon,
    PieChartIcon,
    PlusIcon,
    SearchIcon,
    TrendingDownIcon,
    TrendingUpIcon,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import {
    Cell,
    Legend,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
} from 'recharts';

interface Stock {
    id: number;
    symbol: string;
    name: string;
    is_active: boolean;
    pivot?: {
        watch_for_buy: boolean;
        watch_for_sell: boolean;
        target_buy_price?: number;
        target_sell_price?: number;
        created_at: string;
    };
    latest_market_data?: {
        price: number;
        change_percent: number;
        volume: number;
        market_date: string;
    };
}

interface Position {
    id: number;
    type: 'long' | 'short';
    quantity: number;
    entry_price: number;
    current_price?: number;
    unrealized_pnl?: number;
    status: 'active' | 'closed';
    stock: {
        symbol: string;
        name: string;
    };
}

interface Portfolio {
    id: number;
    name: string;
    description?: string;
    is_default: boolean;
    total_value: number;
    total_pnl: number;
    performance_percentage: number;
    stocks: Stock[];
    holdings?: Holding[];
    active_positions: Position[];
    stocks_count: number;
    created_at: string;
}

interface PortfolioSummary {
    total_value: number;
    total_cost: number;
    total_pl: number;
    total_pl_percent: number;
    positions_count: number;
    todays_change: number;
    todays_change_percent: number;
    best_performer: {
        symbol: string;
        pl_percent: number;
        pl: number;
    } | null;
    worst_performer: {
        symbol: string;
        pl_percent: number;
        pl: number;
    } | null;
}

interface PositionDetail {
    id: number;
    symbol: string;
    name: string;
    type: 'long' | 'short';
    quantity: number;
    entry_price: number;
    current_price: number;
    cost_basis: number;
    current_value: number;
    pl: number;
    pl_percent: number;
    status: string;
    stop_loss?: number;
    take_profit?: number;
    created_at: string;
}

interface SectorBreakdown {
    sector: string;
    value: number;
    percentage: number;
    count: number;
    stocks: string[];
}

interface User {
    id: number;
    name: string;
    default_portfolio_id?: number;
}

interface Holding {
    id: number;
    portfolio_id: number;
    stock_id: number;
    symbol: string;
    name: string;
    quantity: number;
    entry_price: number;
    cost_basis: number;
    current_price: number | null;
    current_value: number;
    pl: number;
    pl_percent: number;
    purchased_at?: string;
    notes?: string;
}

interface Props {
    portfolios: Portfolio[];
    defaultPortfolio?: Portfolio;
    portfolioSummary: PortfolioSummary;
    positions: PositionDetail[];
    holdings: Holding[];
    sectorBreakdown: SectorBreakdown[];
    diversificationScore: number;
    auth: {
        user: User;
    };
}

export default function PortfolioIndex({
    portfolios,
    defaultPortfolio,
    portfolioSummary,
    positions,
    holdings,
    sectorBreakdown,
    diversificationScore,
    auth,
}: Props) {
    const [selectedPortfolio, setSelectedPortfolio] =
        useState<Portfolio | null>(
            portfolios.length > 0 ? portfolios[0] : null,
        );
    const [createPortfolioOpen, setCreatePortfolioOpen] = useState(false);
    const [addStockOpen, setAddStockOpen] = useState(false);
    const [addHoldingOpen, setAddHoldingOpen] = useState(false);
    const [stockSuggestions, setStockSuggestions] = useState<string[]>([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [selectedStockLTP, setSelectedStockLTP] = useState<number | null>(
        null,
    );
    const [loadingLTP, setLoadingLTP] = useState(false);
    const [positionSearch, setPositionSearch] = useState('');
    const [positionTypeFilter, setPositionTypeFilter] = useState<
        'all' | 'long' | 'short'
    >('all');

    const createPortfolioForm = useForm({
        name: '',
        description: '',
        is_default: false,
    });

    const addStockForm = useForm({
        portfolio_id:
            selectedPortfolio?.id.toString() ||
            portfolios[0]?.id.toString() ||
            '',
        symbol: '',
        watch_for_buy: false,
        watch_for_sell: false,
        target_buy_price: '',
        target_sell_price: '',
    });

    const addHoldingForm = useForm({
        portfolio_id:
            selectedPortfolio?.id.toString() ||
            portfolios[0]?.id.toString() ||
            '',
        symbol: '',
        quantity: '',
        entry_price: '',
        purchased_at: new Date().toISOString().split('T')[0],
        notes: '',
    });

    const handleCreatePortfolio = (e: React.FormEvent) => {
        e.preventDefault();
        createPortfolioForm.post('/trading/portfolio', {
            onSuccess: () => {
                setCreatePortfolioOpen(false);
                createPortfolioForm.reset();
                // Reload portfolios list
                router.reload({ only: ['portfolios'] });
            },
        });
    };

    // Sync selected portfolio when portfolios list changes
    useEffect(() => {
        if (portfolios.length > 0 && !selectedPortfolio) {
            setSelectedPortfolio(portfolios[0]);
        } else if (selectedPortfolio && portfolios.length > 0) {
            // Update selected portfolio with fresh data
            const updatedPortfolio = portfolios.find(
                (p) => p.id === selectedPortfolio.id,
            );
            if (updatedPortfolio) {
                setSelectedPortfolio(updatedPortfolio);
            }
        }
    }, [portfolios]);

    // Update form defaults when selected portfolio changes
    useEffect(() => {
        if (selectedPortfolio) {
            addStockForm.setData(
                'portfolio_id',
                selectedPortfolio.id.toString(),
            );
            addHoldingForm.setData(
                'portfolio_id',
                selectedPortfolio.id.toString(),
            );
        }
    }, [selectedPortfolio?.id]);

    const fetchStockSuggestions = async (query: string) => {
        if (query.length < 1) {
            setStockSuggestions([]);
            setShowSuggestions(false);
            return;
        }

        try {
            const response = await fetch('/api/trading/price-cache-symbols');
            const data = await response.json();
            const filtered = data.symbols
                .filter((symbol: string) =>
                    symbol.toUpperCase().includes(query.toUpperCase()),
                )
                .slice(0, 10);
            setStockSuggestions(filtered);
            setShowSuggestions(filtered.length > 0);
        } catch (error) {
            console.error('Error fetching stock suggestions:', error);
        }
    };

    const fetchStockLTP = async (symbol: string) => {
        if (!symbol) {
            setSelectedStockLTP(null);
            return;
        }

        setLoadingLTP(true);
        try {
            const response = await fetch(`/api/trading/price?symbol=${symbol}`);
            const data = await response.json();
            if (
                data.success &&
                data.data &&
                data.data.price !== null &&
                data.data.price !== undefined
            ) {
                setSelectedStockLTP(data.data.price);
            } else {
                setSelectedStockLTP(null);
            }
        } catch (error) {
            console.error('Error fetching LTP:', error);
            setSelectedStockLTP(null);
        } finally {
            setLoadingLTP(false);
        }
    };

    const handleSymbolSelect = (symbol: string) => {
        addStockForm.setData('symbol', symbol);
        setShowSuggestions(false);
        fetchStockLTP(symbol);
    };

    const handleAddStock = (e: React.FormEvent) => {
        e.preventDefault();

        // Use portfolio_id from form or fall back
        const portfolioId =
            addStockForm.data.portfolio_id ||
            selectedPortfolio?.id ||
            portfolios[0]?.id;

        if (!portfolioId) {
            console.error('No portfolio selected');
            return;
        }

        addStockForm.post(`/trading/portfolio/${portfolioId}/stocks`, {
            onSuccess: () => {
                setAddStockOpen(false);
                addStockForm.reset();
                setSelectedStockLTP(null);
                setStockSuggestions([]);
                setShowSuggestions(false);
                // Reload the page data to show the newly added stock
                router.reload({ only: ['portfolios'] });
            },
            onError: (errors) => {
                console.error('Error adding stock to watchlist:', errors);
            },
        });
    };

    const handleAddHolding = (e: React.FormEvent) => {
        e.preventDefault();

        // Use portfolio_id from form or fall back
        const portfolioId =
            addHoldingForm.data.portfolio_id ||
            selectedPortfolio?.id ||
            portfolios[0]?.id;

        if (!portfolioId) {
            console.error('No portfolio selected');
            return;
        }

        addHoldingForm.post(`/trading/portfolio/${portfolioId}/holdings`, {
            onSuccess: () => {
                setAddHoldingOpen(false);
                addHoldingForm.reset();
                setSelectedStockLTP(null);
                setStockSuggestions([]);
                setShowSuggestions(false);
                // Reload the page data to show the newly added holding
                router.reload({
                    only: ['holdings', 'portfolios', 'portfolioSummary'],
                });
            },
            onError: (errors) => {
                console.error('Error adding holding:', errors);
            },
        });
    };

    const handleDeletePortfolio = (portfolio: Portfolio) => {
        if (confirm(`Are you sure you want to delete "${portfolio.name}"?`)) {
            router.delete(`/trading/portfolio/${portfolio.id}`, {
                onSuccess: () => {
                    // Reload data after deletion
                    router.reload({ only: ['portfolios'] });
                },
            });
        }
    };

    const formatCurrency = (amount: number | null | undefined) => {
        const value = amount ?? 0;
        return `Rs. ${new Intl.NumberFormat('en-NP', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(value)}`;
    };

    const formatPercentage = (percent: number | null | undefined) => {
        const value = percent ?? 0;
        return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
    };

    const positionsForTable = React.useMemo(() => {
        const query = positionSearch.trim().toLowerCase();

        return positions.filter((position) => {
            const matchesSearch = query
                ? `${position.symbol} ${position.name}`
                      .toLowerCase()
                      .includes(query)
                : true;

            const matchesType =
                positionTypeFilter === 'all' ||
                position.type === positionTypeFilter;

            return matchesSearch && matchesType;
        });
    }, [positions, positionSearch, positionTypeFilter]);

    const positionsTotalCost = positionsForTable.reduce(
        (sum, p) => sum + p.entry_price * p.quantity,
        0,
    );
    const positionsTotalValue = positionsForTable.reduce(
        (sum, p) => sum + p.current_price * p.quantity,
        0,
    );
    const positionsTotalPl = positionsForTable.reduce(
        (sum, p) => sum + p.pl,
        0,
    );
    const positionsTotalPlPercent =
        positionsTotalCost > 0
            ? (positionsTotalPl / positionsTotalCost) * 100
            : 0;

    const watchlistItems = selectedPortfolio?.stocks ?? [];

    // Filter holdings by selected portfolio
    const portfolioHoldings =
        selectedPortfolio?.holdings ??
        holdings.filter(
            (holding) => holding.portfolio_id === selectedPortfolio?.id,
        );

    const positionColumns = [
        { key: 'symbol', label: 'Symbol', align: 'left' as const },
        { key: 'type', label: 'Type', align: 'left' as const },
        { key: 'qty', label: 'Qty', align: 'right' as const },
        { key: 'entry', label: 'Entry', align: 'right' as const },
        { key: 'ltp', label: 'LTP', align: 'right' as const },
        { key: 'diff', label: 'Diff', align: 'right' as const },
        { key: 'cost', label: 'Cost', align: 'right' as const },
        { key: 'value', label: 'Value', align: 'right' as const },
        { key: 'pl', label: 'P/L', align: 'right' as const },
        { key: 'plp', label: 'P/L %', align: 'right' as const },
    ];

    const watchlistColumns = [
        {
            key: 'symbol',
            label: 'Symbol',
            align: 'left' as const,
            width: 'min-w-[140px]',
        },
        {
            key: 'ltp',
            label: 'LTP',
            align: 'right' as const,
            width: 'min-w-[120px]',
        },
        {
            key: 'buy',
            label: 'Target Buy',
            align: 'right' as const,
            width: 'min-w-[130px]',
        },
        {
            key: 'sell',
            label: 'Target Sell',
            align: 'right' as const,
            width: 'min-w-[130px]',
        },
        {
            key: 'alerts',
            label: 'Alerts',
            align: 'left' as const,
            width: 'min-w-[150px]',
        },
        {
            key: 'updated',
            label: 'Updated',
            align: 'right' as const,
            width: 'min-w-[110px]',
        },
    ];

    return (
        <TradingLayout>
            <Head title="Portfolio Management" />

            <div className="p-6">
                <div className="mb-6 flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                            Portfolio Management
                        </h1>
                        <p className="mt-1 text-gray-600 dark:text-gray-400">
                            Manage your investment portfolios and watchlists
                        </p>
                    </div>

                    <Dialog
                        open={createPortfolioOpen}
                        onOpenChange={setCreatePortfolioOpen}
                    >
                        <DialogTrigger asChild>
                            <Button>
                                <PlusIcon className="mr-2 h-4 w-4" />
                                Create Portfolio
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Create New Portfolio</DialogTitle>
                                <DialogDescription>
                                    Create a new portfolio to organize your
                                    investments and watchlists.
                                </DialogDescription>
                            </DialogHeader>
                            <form
                                onSubmit={handleCreatePortfolio}
                                className="space-y-4"
                            >
                                <div>
                                    <Label htmlFor="name">Portfolio Name</Label>
                                    <Input
                                        id="name"
                                        value={createPortfolioForm.data.name}
                                        onChange={(e) =>
                                            createPortfolioForm.setData(
                                                'name',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="My Investment Portfolio"
                                        required
                                    />
                                    {createPortfolioForm.errors.name && (
                                        <p className="mt-1 text-sm text-red-600">
                                            {createPortfolioForm.errors.name}
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <Label htmlFor="description">
                                        Description (Optional)
                                    </Label>
                                    <Textarea
                                        id="description"
                                        value={
                                            createPortfolioForm.data.description
                                        }
                                        onChange={(
                                            e: React.ChangeEvent<HTMLTextAreaElement>,
                                        ) =>
                                            createPortfolioForm.setData(
                                                'description',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Describe your investment strategy..."
                                    />
                                </div>
                                <div className="flex items-center space-x-2">
                                    <Checkbox
                                        id="is_default"
                                        checked={
                                            createPortfolioForm.data.is_default
                                        }
                                        onCheckedChange={(checked) =>
                                            createPortfolioForm.setData(
                                                'is_default',
                                                !!checked,
                                            )
                                        }
                                    />
                                    <Label htmlFor="is_default">
                                        Set as default portfolio
                                    </Label>
                                </div>
                                <div className="flex justify-end space-x-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() =>
                                            setCreatePortfolioOpen(false)
                                        }
                                    >
                                        Cancel
                                    </Button>
                                    <Button
                                        type="submit"
                                        disabled={
                                            createPortfolioForm.processing
                                        }
                                    >
                                        Create Portfolio
                                    </Button>
                                </div>
                            </form>
                        </DialogContent>
                    </Dialog>
                </div>

                {/* Portfolio Selector */}
                {portfolios.length > 1 && (
                    <Card className="mb-6">
                        <CardContent className="flex items-center gap-4 p-4">
                            <Label
                                htmlFor="view-portfolio"
                                className="font-semibold"
                            >
                                Viewing Portfolio:
                            </Label>
                            <Select
                                value={selectedPortfolio?.id.toString() || ''}
                                onValueChange={(value) => {
                                    const portfolio = portfolios.find(
                                        (p) => p.id.toString() === value,
                                    );
                                    if (portfolio) {
                                        setSelectedPortfolio(portfolio);
                                        // Update form defaults
                                        addStockForm.setData(
                                            'portfolio_id',
                                            value,
                                        );
                                        addHoldingForm.setData(
                                            'portfolio_id',
                                            value,
                                        );
                                    }
                                }}
                            >
                                <SelectTrigger
                                    id="view-portfolio"
                                    className="w-[300px]"
                                >
                                    <SelectValue placeholder="Select portfolio to view" />
                                </SelectTrigger>
                                <SelectContent>
                                    {portfolios.map((portfolio) => (
                                        <SelectItem
                                            key={portfolio.id}
                                            value={portfolio.id.toString()}
                                        >
                                            {portfolio.name}
                                            {portfolio.is_default &&
                                                ' ⭐ (Default)'}
                                            <span className="ml-2 text-xs text-gray-500">
                                                ({portfolio.stocks_count || 0}{' '}
                                                stocks)
                                            </span>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <div className="ml-auto flex gap-2">
                                <Badge variant="outline">
                                    {selectedPortfolio?.stocks_count || 0}{' '}
                                    stocks
                                </Badge>
                                {selectedPortfolio?.is_default && (
                                    <Badge variant="secondary">Default</Badge>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                )}

                {/* Portfolio Cockpit */}
                <div className="mb-8 overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-blue-900 text-white shadow-xl ring-1 ring-white/10">
                    <div className="flex flex-col gap-6 p-8 lg:flex-row lg:items-start lg:justify-between">
                        <div className="lg:max-w-md">
                            <p className="text-xs font-semibold tracking-widest text-blue-200/90 uppercase">
                                Live overview • Real-time prices
                            </p>
                            <h2 className="mt-3 text-2xl leading-tight font-bold lg:text-3xl">
                                Portfolio Performance Dashboard
                            </h2>
                            <p className="mt-2 text-sm text-blue-100/80">
                                Track your positions, holdings, and watchlist
                                with live market data
                            </p>
                            <div className="mt-4 flex flex-wrap gap-2 text-sm text-blue-100/90">
                                <Badge
                                    variant="secondary"
                                    className="bg-white/10 text-white hover:bg-white/20"
                                >
                                    {positionsForTable.length} active positions
                                </Badge>
                                <Badge
                                    variant="secondary"
                                    className="bg-white/10 text-white hover:bg-white/20"
                                >
                                    {portfolioHoldings.length} holdings
                                </Badge>
                                <Badge
                                    variant="secondary"
                                    className="bg-white/10 text-white hover:bg-white/20"
                                >
                                    {watchlistItems.length} watchlist
                                </Badge>
                                <Badge
                                    variant="secondary"
                                    className="bg-white/10 text-white hover:bg-white/20"
                                >
                                    Diversification {diversificationScore}/10
                                </Badge>
                            </div>
                        </div>

                        <div className="grid w-full grid-cols-2 gap-4 sm:grid-cols-2 lg:w-auto lg:grid-cols-4">
                            <div className="rounded-2xl bg-white/10 p-5 shadow-inner ring-1 ring-white/15 transition-all hover:bg-white/15">
                                <div className="flex items-center justify-between">
                                    <p className="text-xs font-medium tracking-wide text-blue-100/80 uppercase">
                                        Total value
                                    </p>
                                    <span className="relative inline-flex h-2 w-2">
                                        <span className="absolute inline-flex h-2 w-2 animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                                        <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
                                    </span>
                                </div>
                                <p className="mt-2 text-xl font-bold">
                                    {formatCurrency(
                                        portfolioSummary.total_value,
                                    )}
                                </p>
                                <p className="mt-1 text-xs text-blue-100/70">
                                    Cost:{' '}
                                    {formatCurrency(
                                        portfolioSummary.total_cost,
                                    )}
                                </p>
                            </div>
                            <div className="rounded-2xl bg-white/10 p-5 shadow-inner ring-1 ring-white/15 transition-all hover:bg-white/15">
                                <p className="text-xs font-medium tracking-wide text-blue-100/80 uppercase">
                                    Total P/L
                                </p>
                                <p
                                    className={cn(
                                        'mt-2 flex items-center gap-1 text-xl font-bold',
                                        portfolioSummary.total_pl >= 0
                                            ? 'text-emerald-200'
                                            : 'text-rose-200',
                                    )}
                                >
                                    {portfolioSummary.total_pl >= 0 ? (
                                        <TrendingUpIcon className="h-4 w-4" />
                                    ) : (
                                        <TrendingDownIcon className="h-4 w-4" />
                                    )}
                                    {portfolioSummary.total_pl >= 0 ? '+' : ''}
                                    {formatCurrency(portfolioSummary.total_pl)}
                                </p>
                                <p className="mt-1 text-xs text-blue-100/70">
                                    {portfolioSummary.total_pl >= 0 ? '+' : ''}
                                    {formatPercentage(
                                        portfolioSummary.total_pl_percent,
                                    )}
                                </p>
                            </div>
                            <div className="rounded-2xl bg-white/10 p-5 shadow-inner ring-1 ring-white/15 transition-all hover:bg-white/15">
                                <p className="text-xs font-medium tracking-wide text-blue-100/80 uppercase">
                                    Best performer
                                </p>
                                <p className="mt-2 text-xl font-bold">
                                    {portfolioSummary.best_performer?.symbol ??
                                        '—'}
                                </p>
                                {portfolioSummary.best_performer && (
                                    <p className="mt-1 text-xs font-medium text-emerald-200">
                                        +
                                        {portfolioSummary.best_performer.pl_percent.toFixed(
                                            2,
                                        )}
                                        %
                                    </p>
                                )}
                            </div>
                            <div className="rounded-2xl bg-white/10 p-5 shadow-inner ring-1 ring-white/15 transition-all hover:bg-white/15">
                                <p className="text-xs font-medium tracking-wide text-blue-100/80 uppercase">
                                    Worst performer
                                </p>
                                <p className="mt-2 text-xl font-bold">
                                    {portfolioSummary.worst_performer?.symbol ??
                                        '—'}
                                </p>
                                {portfolioSummary.worst_performer && (
                                    <p className="mt-1 text-xs font-medium text-rose-200">
                                        {portfolioSummary.worst_performer.pl_percent.toFixed(
                                            2,
                                        )}
                                        %
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Portfolio Summary Dashboard */}
                <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                    {/* Total Portfolio Value */}
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>Total Value</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {formatCurrency(portfolioSummary.total_value)}
                            </div>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                Cost:{' '}
                                {formatCurrency(portfolioSummary.total_cost)}
                            </p>
                        </CardContent>
                    </Card>

                    {/* Total P/L */}
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>Total P/L</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div
                                className={cn(
                                    'flex items-center text-2xl font-bold',
                                    portfolioSummary.total_pl >= 0
                                        ? 'text-green-600'
                                        : 'text-red-600',
                                )}
                            >
                                {portfolioSummary.total_pl >= 0 ? (
                                    <TrendingUpIcon className="mr-2 h-5 w-5" />
                                ) : (
                                    <TrendingDownIcon className="mr-2 h-5 w-5" />
                                )}
                                {formatCurrency(
                                    Math.abs(portfolioSummary.total_pl),
                                )}
                            </div>
                            <p
                                className={cn(
                                    'text-xs font-medium',
                                    portfolioSummary.total_pl_percent >= 0
                                        ? 'text-green-600'
                                        : 'text-red-600',
                                )}
                            >
                                {formatPercentage(
                                    portfolioSummary.total_pl_percent,
                                )}
                            </p>
                        </CardContent>
                    </Card>

                    {/* Best Performer */}
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>Best Performer</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {portfolioSummary.best_performer ? (
                                <>
                                    <div className="text-2xl font-bold">
                                        {portfolioSummary.best_performer.symbol}
                                    </div>
                                    <p className="text-xs font-medium text-green-600">
                                        +
                                        {portfolioSummary.best_performer.pl_percent.toFixed(
                                            2,
                                        )}
                                        %
                                    </p>
                                </>
                            ) : (
                                <div className="text-sm text-gray-500">N/A</div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Worst Performer */}
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>Worst Performer</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {portfolioSummary.worst_performer ? (
                                <>
                                    <div className="text-2xl font-bold">
                                        {
                                            portfolioSummary.worst_performer
                                                .symbol
                                        }
                                    </div>
                                    <p className="text-xs font-medium text-red-600">
                                        {portfolioSummary.worst_performer.pl_percent.toFixed(
                                            2,
                                        )}
                                        %
                                    </p>
                                </>
                            ) : (
                                <div className="text-sm text-gray-500">N/A</div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Sector Breakdown */}
                {sectorBreakdown.length > 0 && (
                    <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
                        {/* Pie Chart */}
                        <Card>
                            <CardHeader>
                                <div className="flex items-center justify-between">
                                    <div>
                                        <CardTitle className="flex items-center">
                                            <PieChartIcon className="mr-2 h-5 w-5" />
                                            Sector Allocation
                                        </CardTitle>
                                        <CardDescription>
                                            Portfolio diversification by sector
                                        </CardDescription>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xs text-gray-500">
                                            Diversification
                                        </p>
                                        <p className="text-2xl font-bold text-blue-600">
                                            {diversificationScore}/10
                                        </p>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <ResponsiveContainer width="100%" height={300}>
                                    <PieChart>
                                        <Pie
                                            data={sectorBreakdown as any}
                                            dataKey="percentage"
                                            nameKey="sector"
                                            cx="50%"
                                            cy="50%"
                                            outerRadius={80}
                                            label={(entry: any) =>
                                                `${entry.sector}: ${entry.percentage.toFixed(1)}%`
                                            }
                                        >
                                            {sectorBreakdown.map((_, index) => (
                                                <Cell
                                                    key={`cell-${index}`}
                                                    fill={
                                                        [
                                                            '#0088FE',
                                                            '#00C49F',
                                                            '#FFBB28',
                                                            '#FF8042',
                                                            '#8884D8',
                                                            '#82ca9d',
                                                            '#ffc658',
                                                            '#ff7c7c',
                                                        ][index % 8]
                                                    }
                                                />
                                            ))}
                                        </Pie>
                                        <Tooltip
                                            formatter={(value: number) =>
                                                `${value.toFixed(2)}%`
                                            }
                                        />
                                        <Legend />
                                    </PieChart>
                                </ResponsiveContainer>
                            </CardContent>
                        </Card>

                        {/* Sector Details Table */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Sector Details</CardTitle>
                                <CardDescription>
                                    Holdings breakdown by sector
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-4">
                                    {sectorBreakdown.map((sector, index) => (
                                        <div
                                            key={sector.sector}
                                            className="border-b pb-3 last:border-0"
                                        >
                                            <div className="mb-2 flex items-center justify-between">
                                                <div className="flex items-center">
                                                    <div
                                                        className="mr-2 h-3 w-3 rounded-full"
                                                        style={{
                                                            backgroundColor: [
                                                                '#0088FE',
                                                                '#00C49F',
                                                                '#FFBB28',
                                                                '#FF8042',
                                                                '#8884D8',
                                                                '#82ca9d',
                                                                '#ffc658',
                                                                '#ff7c7c',
                                                            ][index % 8],
                                                        }}
                                                    />
                                                    <span className="font-semibold">
                                                        {sector.sector}
                                                    </span>
                                                </div>
                                                <span className="text-sm font-bold text-blue-600">
                                                    {sector.percentage.toFixed(
                                                        1,
                                                    )}
                                                    %
                                                </span>
                                            </div>
                                            <div className="ml-5 grid grid-cols-2 gap-2 text-sm text-gray-600 dark:text-gray-400">
                                                <div>
                                                    <span className="text-xs text-gray-500">
                                                        Value:
                                                    </span>{' '}
                                                    {formatCurrency(
                                                        sector.value,
                                                    )}
                                                </div>
                                                <div>
                                                    <span className="text-xs text-gray-500">
                                                        Stocks:
                                                    </span>{' '}
                                                    {sector.count} (
                                                    {sector.stocks.join(', ')})
                                                </div>
                                            </div>
                                            <div className="mt-2 ml-5">
                                                <div className="h-2 w-full rounded-full bg-gray-200 dark:bg-gray-700">
                                                    <div
                                                        className="h-2 rounded-full transition-all"
                                                        style={{
                                                            width: `${sector.percentage}%`,
                                                            backgroundColor: [
                                                                '#0088FE',
                                                                '#00C49F',
                                                                '#FFBB28',
                                                                '#FF8042',
                                                                '#8884D8',
                                                                '#82ca9d',
                                                                '#ffc658',
                                                                '#ff7c7c',
                                                            ][index % 8],
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {/* Diversification Tips */}
                                <div className="mt-4 rounded-lg bg-blue-50 p-3 dark:bg-blue-900/20">
                                    <p className="text-sm font-semibold text-blue-900 dark:text-blue-100">
                                        💡 Diversification Score:{' '}
                                        {diversificationScore}/10
                                    </p>
                                    <p className="mt-1 text-xs text-blue-700 dark:text-blue-300">
                                        {diversificationScore >= 7
                                            ? '✅ Excellent! Your portfolio is well diversified across sectors.'
                                            : diversificationScore >= 5
                                              ? '⚠️ Good diversification, but consider spreading across more sectors.'
                                              : '❌ High concentration risk. Consider diversifying into other sectors.'}
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                )}

                {/* Active Positions Table */}
                {positions.length > 0 && (
                    <Card className="mb-6">
                        <CardHeader className="space-y-4">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <CardTitle>
                                        Active Positions (
                                        {positionsForTable.length}/
                                        {positions.length})
                                    </CardTitle>
                                    <CardDescription>
                                        Real-time ledger with live prices, P&L,
                                        and filters
                                    </CardDescription>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    <Badge
                                        variant="outline"
                                        className="border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-900/40 dark:text-blue-100"
                                    >
                                        <EyeIcon className="mr-1 h-4 w-4" />
                                        Live feed
                                    </Badge>
                                    <Badge
                                        variant="outline"
                                        className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-100"
                                    >
                                        {formatPercentage(
                                            portfolioSummary.total_pl_percent,
                                        )}{' '}
                                        today
                                    </Badge>
                                </div>
                            </div>

                            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                                <div className="flex flex-wrap gap-2">
                                    <Button
                                        type="button"
                                        variant={
                                            positionTypeFilter === 'all'
                                                ? 'default'
                                                : 'outline'
                                        }
                                        size="sm"
                                        onClick={() =>
                                            setPositionTypeFilter('all')
                                        }
                                    >
                                        All
                                    </Button>
                                    <Button
                                        type="button"
                                        variant={
                                            positionTypeFilter === 'long'
                                                ? 'default'
                                                : 'outline'
                                        }
                                        size="sm"
                                        onClick={() =>
                                            setPositionTypeFilter('long')
                                        }
                                    >
                                        Long
                                    </Button>
                                    <Button
                                        type="button"
                                        variant={
                                            positionTypeFilter === 'short'
                                                ? 'default'
                                                : 'outline'
                                        }
                                        size="sm"
                                        onClick={() =>
                                            setPositionTypeFilter('short')
                                        }
                                    >
                                        Short
                                    </Button>
                                </div>

                                <div className="relative w-full lg:w-80">
                                    <SearchIcon className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
                                    <Input
                                        className="pl-9"
                                        placeholder="Search by symbol or name"
                                        value={positionSearch}
                                        onChange={(e) =>
                                            setPositionSearch(e.target.value)
                                        }
                                    />
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="overflow-hidden rounded-2xl border border-slate-200/60 bg-white/60 backdrop-blur dark:border-slate-800 dark:bg-slate-900/60">
                            <div className="overflow-x-auto">
                                <table className="w-full table-fixed border-collapse text-sm">
                                    <thead className="bg-slate-50/80 text-xs tracking-wide text-slate-500 uppercase dark:bg-slate-900/70 dark:text-slate-400">
                                        <tr className="border-b border-slate-200 dark:border-slate-800">
                                            {positionColumns.map((col) => (
                                                <th
                                                    key={col.key}
                                                    className={cn(
                                                        'py-3 font-semibold',
                                                        col.align === 'right'
                                                            ? 'text-right'
                                                            : 'text-left',
                                                    )}
                                                >
                                                    {col.label}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {positionsForTable.map((position) => {
                                            const entryPrice =
                                                position.entry_price || 0;
                                            const currentPrice =
                                                position.current_price || 0;
                                            const totalCost =
                                                entryPrice * position.quantity;
                                            const currentValue =
                                                currentPrice *
                                                position.quantity;
                                            const priceDiff =
                                                currentPrice - entryPrice;

                                            return (
                                                <tr
                                                    key={position.id}
                                                    className="border-b border-slate-200/70 transition-colors last:border-0 hover:bg-slate-50 dark:border-slate-800/70 dark:hover:bg-slate-800/60"
                                                >
                                                    <td className="py-3 pr-3">
                                                        <div className="font-semibold text-gray-900 dark:text-white">
                                                            {position.symbol}
                                                        </div>
                                                        <div className="text-xs text-gray-500 dark:text-gray-400">
                                                            {position.name}
                                                        </div>
                                                    </td>
                                                    <td className="py-3 pr-3">
                                                        <Badge
                                                            variant={
                                                                position.type ===
                                                                'long'
                                                                    ? 'default'
                                                                    : 'secondary'
                                                            }
                                                        >
                                                            {position.type.toUpperCase()}
                                                        </Badge>
                                                    </td>
                                                    <td className="py-3 text-right font-medium tabular-nums">
                                                        {position.quantity}
                                                    </td>
                                                    <td className="py-3 text-right text-slate-600 tabular-nums dark:text-slate-300">
                                                        Rs.{' '}
                                                        {entryPrice.toFixed(2)}
                                                    </td>
                                                    <td className="py-3 text-right font-semibold text-blue-700 tabular-nums dark:text-blue-300">
                                                        Rs.{' '}
                                                        {currentPrice.toFixed(
                                                            2,
                                                        )}
                                                    </td>
                                                    <td
                                                        className={cn(
                                                            'py-3 text-right font-medium tabular-nums',
                                                            priceDiff >= 0
                                                                ? 'text-green-600 dark:text-green-400'
                                                                : 'text-red-600 dark:text-red-400',
                                                        )}
                                                    >
                                                        {priceDiff >= 0
                                                            ? '+'
                                                            : ''}
                                                        {priceDiff.toFixed(2)}
                                                    </td>
                                                    <td className="py-3 text-right text-slate-600 tabular-nums dark:text-slate-300">
                                                        {formatCurrency(
                                                            totalCost,
                                                        )}
                                                    </td>
                                                    <td className="py-3 text-right font-semibold text-slate-900 tabular-nums dark:text-white">
                                                        {formatCurrency(
                                                            currentValue,
                                                        )}
                                                    </td>
                                                    <td
                                                        className={cn(
                                                            'py-3 text-right font-bold tabular-nums',
                                                            position.pl >= 0
                                                                ? 'text-green-600 dark:text-green-400'
                                                                : 'text-red-600 dark:text-red-400',
                                                        )}
                                                    >
                                                        {position.pl >= 0
                                                            ? '+'
                                                            : ''}
                                                        {formatCurrency(
                                                            position.pl,
                                                        )}
                                                    </td>
                                                    <td
                                                        className={cn(
                                                            'py-3 text-right font-bold tabular-nums',
                                                            position.pl_percent >=
                                                                0
                                                                ? 'text-green-600 dark:text-green-400'
                                                                : 'text-red-600 dark:text-red-400',
                                                        )}
                                                    >
                                                        {position.pl_percent >=
                                                        0 ? (
                                                            <TrendingUpIcon className="mr-1 inline h-4 w-4 align-middle" />
                                                        ) : (
                                                            <TrendingDownIcon className="mr-1 inline h-4 w-4 align-middle" />
                                                        )}
                                                        {formatPercentage(
                                                            position.pl_percent,
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}

                                        {positionsForTable.length === 0 && (
                                            <tr>
                                                <td
                                                    colSpan={10}
                                                    className="py-6 text-center text-sm text-gray-500 dark:text-gray-400"
                                                >
                                                    No positions match the
                                                    current filters.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                    <tfoot className="border-t border-slate-200 bg-slate-50/80 font-semibold dark:border-slate-800 dark:bg-slate-900/70">
                                        <tr>
                                            <td
                                                colSpan={6}
                                                className="py-3 text-right font-bold text-slate-900 dark:text-white"
                                            >
                                                TOTAL PORTFOLIO:
                                            </td>
                                            <td className="py-3 text-right font-bold text-slate-900 tabular-nums dark:text-white">
                                                {formatCurrency(
                                                    positionsTotalCost,
                                                )}
                                            </td>
                                            <td className="py-3 text-right font-bold text-blue-700 tabular-nums dark:text-blue-300">
                                                {formatCurrency(
                                                    positionsTotalValue,
                                                )}
                                            </td>
                                            <td
                                                className={cn(
                                                    'py-3 text-right text-lg font-bold tabular-nums',
                                                    positionsTotalPl >= 0
                                                        ? 'text-green-600 dark:text-green-400'
                                                        : 'text-red-600 dark:text-red-400',
                                                )}
                                            >
                                                {positionsTotalPl >= 0
                                                    ? '+'
                                                    : ''}
                                                {formatCurrency(
                                                    positionsTotalPl,
                                                )}
                                            </td>
                                            <td
                                                className={cn(
                                                    'py-3 text-right text-lg font-bold tabular-nums',
                                                    positionsTotalPlPercent >= 0
                                                        ? 'text-green-600 dark:text-green-400'
                                                        : 'text-red-600 dark:text-red-400',
                                                )}
                                            >
                                                {formatPercentage(
                                                    positionsTotalPlPercent,
                                                )}
                                            </td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>
                        </CardContent>
                    </Card>
                )}

                {/* Watchlist & Targets */}
                <Card className="mb-8">
                    <CardHeader className="flex flex-col gap-3 pb-4 md:flex-row md:items-center md:justify-between">
                        <div>
                            <CardTitle className="text-xl">
                                Watchlist & Targets ({watchlistItems.length})
                            </CardTitle>
                            <CardDescription className="mt-1">
                                Buy/Sell levels with live LTP pulled from cache
                            </CardDescription>
                        </div>
                        <Button
                            variant="outline"
                            size="default"
                            onClick={() => setAddStockOpen(true)}
                            disabled={portfolios.length === 0}
                            title={
                                portfolios.length === 0
                                    ? 'Create a portfolio first'
                                    : 'Add stock to watchlist'
                            }
                        >
                            <PlusIcon className="mr-2 h-4 w-4" />
                            Add symbol
                        </Button>
                    </CardHeader>
                    {watchlistItems.length > 0 ? (
                        <CardContent className="overflow-hidden rounded-2xl border border-slate-200/60 bg-white/60 p-0 backdrop-blur dark:border-slate-800 dark:bg-slate-900/60">
                            <div className="overflow-x-auto">
                                <table className="w-full table-auto border-collapse text-sm">
                                    <thead className="bg-slate-50/80 text-xs tracking-wide text-slate-500 uppercase dark:bg-slate-900/70 dark:text-slate-400">
                                        <tr className="border-b border-slate-200 dark:border-slate-800">
                                            {watchlistColumns.map((col) => (
                                                <th
                                                    key={col.key}
                                                    className={cn(
                                                        'px-4 py-4 font-semibold',
                                                        col.align === 'right'
                                                            ? 'text-right'
                                                            : 'text-left',
                                                        col.width,
                                                    )}
                                                >
                                                    {col.label}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {watchlistItems.map((stock) => {
                                            const watch = stock.pivot ?? {
                                                watch_for_buy: false,
                                                watch_for_sell: false,
                                                target_buy_price: undefined,
                                                target_sell_price: undefined,
                                                created_at: '',
                                            };
                                            const ltp =
                                                stock.latest_market_data?.price;
                                            const change =
                                                stock.latest_market_data
                                                    ?.change_percent;

                                            return (
                                                <tr
                                                    key={stock.id}
                                                    className="border-b border-slate-200/70 transition-colors last:border-0 hover:bg-slate-50 dark:border-slate-800/70 dark:hover:bg-slate-800/60"
                                                >
                                                    <td className="px-4 py-4">
                                                        <div className="font-semibold text-gray-900 dark:text-white">
                                                            {stock.symbol}
                                                        </div>
                                                        <p className="text-xs text-gray-500 dark:text-gray-400">
                                                            {stock.name}
                                                        </p>
                                                    </td>
                                                    <td className="px-4 py-4 text-right font-semibold tabular-nums">
                                                        {ltp !== undefined &&
                                                        ltp !== null
                                                            ? `Rs. ${ltp.toFixed(2)}`
                                                            : '—'}
                                                        {change !== undefined &&
                                                            change !== null && (
                                                                <span
                                                                    className={cn(
                                                                        'ml-2 text-xs',
                                                                        change >=
                                                                            0
                                                                            ? 'text-green-600'
                                                                            : 'text-red-600',
                                                                    )}
                                                                >
                                                                    {change >= 0
                                                                        ? '+'
                                                                        : ''}
                                                                    {change.toFixed(
                                                                        2,
                                                                    )}
                                                                    %
                                                                </span>
                                                            )}
                                                    </td>
                                                    <td className="px-4 py-4 text-right text-sm text-slate-600 tabular-nums dark:text-slate-300">
                                                        {watch.target_buy_price
                                                            ? `Rs. ${Number(watch.target_buy_price).toFixed(2)}`
                                                            : '—'}
                                                    </td>
                                                    <td className="px-4 py-4 text-right text-sm text-slate-600 tabular-nums dark:text-slate-300">
                                                        {watch.target_sell_price
                                                            ? `Rs. ${Number(watch.target_sell_price).toFixed(2)}`
                                                            : '—'}
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        <div className="flex flex-wrap gap-2">
                                                            {watch.watch_for_buy && (
                                                                <Badge
                                                                    variant="outline"
                                                                    className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-100"
                                                                >
                                                                    Watch for
                                                                    BUY
                                                                </Badge>
                                                            )}
                                                            {watch.watch_for_sell && (
                                                                <Badge
                                                                    variant="outline"
                                                                    className="border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-900/30 dark:text-amber-100"
                                                                >
                                                                    Watch for
                                                                    SELL
                                                                </Badge>
                                                            )}
                                                            {!watch.watch_for_buy &&
                                                                !watch.watch_for_sell && (
                                                                    <span className="text-xs text-gray-500">
                                                                        No
                                                                        alerts
                                                                        set
                                                                    </span>
                                                                )}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-4 text-right text-xs text-gray-500 tabular-nums dark:text-gray-400">
                                                        {stock
                                                            .latest_market_data
                                                            ?.market_date
                                                            ? new Date(
                                                                  stock.latest_market_data.market_date,
                                                              ).toLocaleDateString()
                                                            : '—'}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </CardContent>
                    ) : (
                        <CardContent className="py-12 text-center">
                            <PieChartIcon className="mx-auto h-12 w-12 text-gray-400" />
                            <p className="mt-4 text-gray-500">
                                No stocks in watchlist yet
                            </p>
                            <p className="text-sm text-gray-400">
                                {portfolios.length === 0
                                    ? 'Create a portfolio first using the "Create Portfolio" button above'
                                    : 'Click "Add symbol" above to start tracking stocks'}
                            </p>
                        </CardContent>
                    )}
                </Card>

                {/* Holdings Table - Manual Investments */}
                <Card className="mb-8">
                    <CardHeader className="flex flex-col gap-3 pb-4 md:flex-row md:items-center md:justify-between">
                        <div>
                            <CardTitle className="text-xl">
                                Holdings ({portfolioHoldings.length})
                            </CardTitle>
                            <CardDescription className="mt-1">
                                Your owned shares with P&L tracking
                            </CardDescription>
                        </div>
                        <Dialog
                            open={addHoldingOpen}
                            onOpenChange={setAddHoldingOpen}
                        >
                            <DialogTrigger asChild>
                                <Button
                                    disabled={portfolios.length === 0}
                                    title={
                                        portfolios.length === 0
                                            ? 'Create a portfolio first'
                                            : 'Add holding to portfolio'
                                    }
                                >
                                    <PlusIcon className="mr-2 h-4 w-4" />
                                    Add Holding
                                </Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Add Stock Holding</DialogTitle>
                                    <DialogDescription>
                                        Add a stock you own to track its P&L
                                        performance
                                    </DialogDescription>
                                </DialogHeader>
                                <form
                                    onSubmit={handleAddHolding}
                                    className="space-y-4"
                                >
                                    {portfolios.length > 1 && (
                                        <div>
                                            <Label htmlFor="holding-portfolio-select">
                                                Select Portfolio
                                            </Label>
                                            <Select
                                                value={
                                                    addHoldingForm.data
                                                        .portfolio_id
                                                }
                                                onValueChange={(value) =>
                                                    addHoldingForm.setData(
                                                        'portfolio_id',
                                                        value,
                                                    )
                                                }
                                            >
                                                <SelectTrigger id="holding-portfolio-select">
                                                    <SelectValue placeholder="Choose portfolio" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {portfolios.map(
                                                        (portfolio) => (
                                                            <SelectItem
                                                                key={
                                                                    portfolio.id
                                                                }
                                                                value={portfolio.id.toString()}
                                                            >
                                                                {portfolio.name}
                                                                {portfolio.is_default &&
                                                                    ' (Default)'}
                                                            </SelectItem>
                                                        ),
                                                    )}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    )}
                                    <div className="relative">
                                        <Label htmlFor="holding-symbol">
                                            Stock Symbol
                                        </Label>
                                        <Input
                                            id="holding-symbol"
                                            value={addHoldingForm.data.symbol}
                                            onChange={(e) => {
                                                const value =
                                                    e.target.value.toUpperCase();
                                                addHoldingForm.setData(
                                                    'symbol',
                                                    value,
                                                );
                                                fetchStockSuggestions(value);
                                            }}
                                            placeholder="NABIL"
                                            required
                                        />
                                        {showSuggestions &&
                                            stockSuggestions.length > 0 && (
                                                <div className="absolute z-10 mt-1 w-full rounded-md border border-gray-300 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-800">
                                                    {stockSuggestions.map(
                                                        (symbol) => (
                                                            <div
                                                                key={symbol}
                                                                className="cursor-pointer px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700"
                                                                onClick={() => {
                                                                    addHoldingForm.setData(
                                                                        'symbol',
                                                                        symbol,
                                                                    );
                                                                    setShowSuggestions(
                                                                        false,
                                                                    );
                                                                }}
                                                            >
                                                                {symbol}
                                                            </div>
                                                        ),
                                                    )}
                                                </div>
                                            )}
                                        {addHoldingForm.errors.symbol && (
                                            <p className="mt-1 text-sm text-red-600">
                                                {addHoldingForm.errors.symbol}
                                            </p>
                                        )}
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <Label htmlFor="quantity">
                                                Quantity
                                            </Label>
                                            <Input
                                                id="quantity"
                                                type="number"
                                                step="0.0001"
                                                value={
                                                    addHoldingForm.data.quantity
                                                }
                                                onChange={(e) =>
                                                    addHoldingForm.setData(
                                                        'quantity',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="100"
                                                required
                                            />
                                            {addHoldingForm.errors.quantity && (
                                                <p className="mt-1 text-sm text-red-600">
                                                    {
                                                        addHoldingForm.errors
                                                            .quantity
                                                    }
                                                </p>
                                            )}
                                        </div>
                                        <div>
                                            <Label htmlFor="entry-price">
                                                Entry Price
                                            </Label>
                                            <Input
                                                id="entry-price"
                                                type="number"
                                                step="0.01"
                                                value={
                                                    addHoldingForm.data
                                                        .entry_price
                                                }
                                                onChange={(e) =>
                                                    addHoldingForm.setData(
                                                        'entry_price',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="1250.00"
                                                required
                                            />
                                            {addHoldingForm.errors
                                                .entry_price && (
                                                <p className="mt-1 text-sm text-red-600">
                                                    {
                                                        addHoldingForm.errors
                                                            .entry_price
                                                    }
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                    <div>
                                        <Label htmlFor="purchased-at">
                                            Purchase Date (Optional)
                                        </Label>
                                        <Input
                                            id="purchased-at"
                                            type="date"
                                            value={
                                                addHoldingForm.data.purchased_at
                                            }
                                            onChange={(e) =>
                                                addHoldingForm.setData(
                                                    'purchased_at',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="notes">
                                            Notes (Optional)
                                        </Label>
                                        <Textarea
                                            id="notes"
                                            value={addHoldingForm.data.notes}
                                            onChange={(
                                                e: React.ChangeEvent<HTMLTextAreaElement>,
                                            ) =>
                                                addHoldingForm.setData(
                                                    'notes',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="Investment strategy or notes..."
                                        />
                                    </div>
                                    <div className="flex justify-end space-x-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => {
                                                setAddHoldingOpen(false);
                                                addHoldingForm.reset();
                                            }}
                                            disabled={addHoldingForm.processing}
                                        >
                                            Cancel
                                        </Button>
                                        <Button
                                            type="submit"
                                            disabled={
                                                addHoldingForm.processing ||
                                                !addHoldingForm.data.symbol ||
                                                !addHoldingForm.data.quantity ||
                                                !addHoldingForm.data.entry_price
                                            }
                                        >
                                            {addHoldingForm.processing
                                                ? 'Adding...'
                                                : 'Add Holding'}
                                        </Button>
                                    </div>
                                </form>
                            </DialogContent>
                        </Dialog>
                    </CardHeader>
                    <CardContent className="overflow-hidden rounded-2xl border border-slate-200/60 bg-white/60 p-0 backdrop-blur dark:border-slate-800 dark:bg-slate-900/60">
                        {portfolioHoldings.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-12 text-center">
                                <p className="text-slate-500 dark:text-slate-400">
                                    No holdings yet. Click "Add Holding" to
                                    start tracking your investments.
                                </p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full table-auto border-collapse text-sm">
                                    <thead className="bg-slate-50/80 text-xs tracking-wide text-slate-500 uppercase dark:bg-slate-900/70 dark:text-slate-400">
                                        <tr className="border-b border-slate-200 dark:border-slate-800">
                                            <th className="px-4 py-4 text-left font-semibold">
                                                Symbol
                                            </th>
                                            <th className="px-4 py-4 text-right font-semibold">
                                                Qty
                                            </th>
                                            <th className="px-4 py-4 text-right font-semibold">
                                                Entry
                                            </th>
                                            <th className="px-4 py-4 text-right font-semibold">
                                                LTP
                                            </th>
                                            <th className="px-4 py-4 text-right font-semibold">
                                                Cost
                                            </th>
                                            <th className="px-4 py-4 text-right font-semibold">
                                                Value
                                            </th>
                                            <th className="px-4 py-4 text-right font-semibold">
                                                P/L
                                            </th>
                                            <th className="px-4 py-4 text-right font-semibold">
                                                P/L %
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {portfolioHoldings.map((holding) => (
                                            <tr
                                                key={holding.id}
                                                className="border-b border-slate-200/70 transition-colors last:border-0 hover:bg-slate-50 dark:border-slate-800/70 dark:hover:bg-slate-800/60"
                                            >
                                                <td className="px-4 py-4">
                                                    <div className="font-semibold text-gray-900 dark:text-white">
                                                        {holding.symbol}
                                                    </div>
                                                    <p className="text-xs text-gray-500 dark:text-gray-400">
                                                        {holding.name}
                                                    </p>
                                                </td>
                                                <td className="px-4 py-4 text-right font-medium tabular-nums">
                                                    {holding.quantity}
                                                </td>
                                                <td className="px-4 py-4 text-right text-slate-600 tabular-nums dark:text-slate-300">
                                                    Rs.{' '}
                                                    {holding.entry_price.toFixed(
                                                        2,
                                                    )}
                                                </td>
                                                <td className="px-4 py-4 text-right font-semibold text-blue-700 tabular-nums dark:text-blue-300">
                                                    {holding.current_price !==
                                                    null
                                                        ? `Rs. ${holding.current_price.toFixed(2)}`
                                                        : '—'}
                                                </td>
                                                <td className="px-4 py-4 text-right text-slate-600 tabular-nums dark:text-slate-300">
                                                    {formatCurrency(
                                                        holding.cost_basis,
                                                    )}
                                                </td>
                                                <td className="px-4 py-4 text-right font-semibold text-slate-900 tabular-nums dark:text-white">
                                                    {formatCurrency(
                                                        holding.current_value,
                                                    )}
                                                </td>
                                                <td
                                                    className={cn(
                                                        'px-4 py-4 text-right font-bold tabular-nums',
                                                        holding.pl >= 0
                                                            ? 'text-green-600 dark:text-green-400'
                                                            : 'text-red-600 dark:text-red-400',
                                                    )}
                                                >
                                                    {holding.pl >= 0 ? '+' : ''}
                                                    {formatCurrency(holding.pl)}
                                                </td>
                                                <td
                                                    className={cn(
                                                        'px-4 py-4 text-right font-bold tabular-nums',
                                                        holding.pl_percent >= 0
                                                            ? 'text-green-600 dark:text-green-400'
                                                            : 'text-red-600 dark:text-red-400',
                                                    )}
                                                >
                                                    {holding.pl_percent >= 0 ? (
                                                        <TrendingUpIcon className="mr-1 inline h-4 w-4 align-middle" />
                                                    ) : (
                                                        <TrendingDownIcon className="mr-1 inline h-4 w-4 align-middle" />
                                                    )}
                                                    {formatPercentage(
                                                        holding.pl_percent,
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    <tfoot className="border-t border-slate-200 bg-slate-50/80 font-semibold dark:border-slate-800 dark:bg-slate-900/70">
                                        <tr>
                                            <td
                                                colSpan={4}
                                                className="px-4 py-4 text-right font-bold text-slate-900 dark:text-white"
                                            >
                                                TOTAL HOLDINGS:
                                            </td>
                                            <td className="px-4 py-4 text-right font-bold text-slate-900 tabular-nums dark:text-white">
                                                {formatCurrency(
                                                    portfolioHoldings.reduce(
                                                        (sum, h) =>
                                                            sum + h.cost_basis,
                                                        0,
                                                    ),
                                                )}
                                            </td>
                                            <td className="px-4 py-4 text-right font-bold text-blue-700 tabular-nums dark:text-blue-300">
                                                {formatCurrency(
                                                    portfolioHoldings.reduce(
                                                        (sum, h) =>
                                                            sum +
                                                            h.current_value,
                                                        0,
                                                    ),
                                                )}
                                            </td>
                                            <td
                                                className={cn(
                                                    'px-4 py-4 text-right text-lg font-bold tabular-nums',
                                                    portfolioHoldings.reduce(
                                                        (sum, h) => sum + h.pl,
                                                        0,
                                                    ) >= 0
                                                        ? 'text-green-600 dark:text-green-400'
                                                        : 'text-red-600 dark:text-red-400',
                                                )}
                                            >
                                                {portfolioHoldings.reduce(
                                                    (sum, h) => sum + h.pl,
                                                    0,
                                                ) >= 0
                                                    ? '+'
                                                    : ''}
                                                {formatCurrency(
                                                    portfolioHoldings.reduce(
                                                        (sum, h) => sum + h.pl,
                                                        0,
                                                    ),
                                                )}
                                            </td>
                                            <td
                                                className={cn(
                                                    'px-4 py-4 text-right text-lg font-bold tabular-nums',
                                                    portfolioHoldings.reduce(
                                                        (sum, h) => sum + h.pl,
                                                        0,
                                                    ) >= 0
                                                        ? 'text-green-600 dark:text-green-400'
                                                        : 'text-red-600 dark:text-red-400',
                                                )}
                                            >
                                                {formatPercentage(
                                                    portfolioHoldings.reduce(
                                                        (sum, h) =>
                                                            sum + h.cost_basis,
                                                        0,
                                                    ) > 0
                                                        ? (portfolioHoldings.reduce(
                                                              (sum, h) =>
                                                                  sum + h.pl,
                                                              0,
                                                          ) /
                                                              portfolioHoldings.reduce(
                                                                  (sum, h) =>
                                                                      sum +
                                                                      h.cost_basis,
                                                                  0,
                                                              )) *
                                                              100
                                                        : 0,
                                                )}
                                            </td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Add Stock Dialog for Watchlist */}
                <Dialog open={addStockOpen} onOpenChange={setAddStockOpen}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Add Stock to Watchlist</DialogTitle>
                            <DialogDescription>
                                Add a stock symbol with optional buy/sell target
                                prices
                            </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleAddStock} className="space-y-4">
                            {portfolios.length > 1 && (
                                <div>
                                    <Label htmlFor="portfolio-select">
                                        Select Portfolio
                                    </Label>
                                    <Select
                                        value={addStockForm.data.portfolio_id}
                                        onValueChange={(value) =>
                                            addStockForm.setData(
                                                'portfolio_id',
                                                value,
                                            )
                                        }
                                    >
                                        <SelectTrigger id="portfolio-select">
                                            <SelectValue placeholder="Choose portfolio" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {portfolios.map((portfolio) => (
                                                <SelectItem
                                                    key={portfolio.id}
                                                    value={portfolio.id.toString()}
                                                >
                                                    {portfolio.name}
                                                    {portfolio.is_default &&
                                                        ' (Default)'}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}
                            <div className="relative">
                                <Label htmlFor="add-symbol">Stock Symbol</Label>
                                <Input
                                    id="add-symbol"
                                    value={addStockForm.data.symbol}
                                    onChange={(e) => {
                                        const value =
                                            e.target.value.toUpperCase();
                                        addStockForm.setData('symbol', value);
                                        fetchStockSuggestions(value);
                                    }}
                                    placeholder="NABIL"
                                    required
                                />
                                {showSuggestions &&
                                    stockSuggestions.length > 0 && (
                                        <div className="absolute z-10 mt-1 w-full rounded-md border border-gray-300 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-800">
                                            {stockSuggestions.map((symbol) => (
                                                <div
                                                    key={symbol}
                                                    className="cursor-pointer px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700"
                                                    onClick={() =>
                                                        handleSymbolSelect(
                                                            symbol,
                                                        )
                                                    }
                                                >
                                                    {symbol}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                {selectedStockLTP !== null && (
                                    <p className="mt-1 text-sm text-blue-600">
                                        Current LTP: Rs. {selectedStockLTP}
                                    </p>
                                )}
                                {addStockForm.errors.symbol && (
                                    <p className="mt-1 text-sm text-red-600">
                                        {addStockForm.errors.symbol}
                                    </p>
                                )}
                            </div>
                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="watch-buy"
                                    checked={addStockForm.data.watch_for_buy}
                                    onCheckedChange={(checked) =>
                                        addStockForm.setData(
                                            'watch_for_buy',
                                            !!checked,
                                        )
                                    }
                                />
                                <Label htmlFor="watch-buy">
                                    Watch for Buy Signal
                                </Label>
                            </div>
                            {addStockForm.data.watch_for_buy && (
                                <div>
                                    <Label htmlFor="target-buy">
                                        Target Buy Price
                                    </Label>
                                    <Input
                                        id="target-buy"
                                        type="number"
                                        step="0.01"
                                        value={
                                            addStockForm.data.target_buy_price
                                        }
                                        onChange={(e) =>
                                            addStockForm.setData(
                                                'target_buy_price',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="1250.00"
                                    />
                                    {addStockForm.errors.target_buy_price && (
                                        <p className="mt-1 text-sm text-red-600">
                                            {
                                                addStockForm.errors
                                                    .target_buy_price
                                            }
                                        </p>
                                    )}
                                </div>
                            )}
                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="watch-sell"
                                    checked={addStockForm.data.watch_for_sell}
                                    onCheckedChange={(checked) =>
                                        addStockForm.setData(
                                            'watch_for_sell',
                                            !!checked,
                                        )
                                    }
                                />
                                <Label htmlFor="watch-sell">
                                    Watch for Sell Signal
                                </Label>
                            </div>
                            {addStockForm.data.watch_for_sell && (
                                <div>
                                    <Label htmlFor="target-sell">
                                        Target Sell Price
                                    </Label>
                                    <Input
                                        id="target-sell"
                                        type="number"
                                        step="0.01"
                                        value={
                                            addStockForm.data.target_sell_price
                                        }
                                        onChange={(e) =>
                                            addStockForm.setData(
                                                'target_sell_price',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="1450.00"
                                    />
                                    {addStockForm.errors.target_sell_price && (
                                        <p className="mt-1 text-sm text-red-600">
                                            {
                                                addStockForm.errors
                                                    .target_sell_price
                                            }
                                        </p>
                                    )}
                                </div>
                            )}
                            <div className="flex justify-end space-x-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => {
                                        setAddStockOpen(false);
                                        addStockForm.reset();
                                        setSelectedStockLTP(null);
                                        setStockSuggestions([]);
                                        setShowSuggestions(false);
                                    }}
                                    disabled={addStockForm.processing}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={
                                        addStockForm.processing ||
                                        !addStockForm.data.symbol
                                    }
                                >
                                    {addStockForm.processing
                                        ? 'Adding...'
                                        : 'Add to Watchlist'}
                                </Button>
                            </div>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>
        </TradingLayout>
    );
}
