import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import axios from 'axios';
import {
    ArrowDownIcon,
    ArrowUpIcon,
    DownloadIcon,
    FilterIcon,
    RefreshCwIcon,
} from 'lucide-react';
import { useState } from 'react';

interface ScreenerFilters {
    // Price & Volume
    price_range?: string;
    min_price?: number;
    max_price?: number;
    volume_range?: string;
    min_volume?: number;
    max_volume?: number;

    // Technical Indicators
    rsi_range?: string;
    min_rsi?: number;
    max_rsi?: number;
    macd_signal?: string;
    price_vs_sma_20?: string;
    price_vs_sma_50?: string;
    price_vs_sma_200?: string;
    sma_5_vs_20?: string;
    bollinger_position?: string;
    stochastic_range?: string;
    mfi_range?: string;
    beta_3m?: string;

    // Fundamental Filters
    pe_range?: string;
    pb_range?: string;
    peg_range?: string;
    dividend_yield_range?: string;
    graham_number?: string;
    paid_up_capital?: string;
    eps_range?: string;
    book_value_range?: string;
    yoy_profit_growth?: string;
    min_debt_equity?: number;
    max_debt_equity?: number;
    min_payout_ratio?: number;
    max_payout_ratio?: number;

    // Legacy filters
    min_market_cap?: number;
    max_market_cap?: number;
    sector?: string;
    has_bonus?: boolean;
    sort_by?: string;
    sort_order?: 'asc' | 'desc';
}

interface ScreenerResult {
    symbol: string;
    name: string;
    close: number;
    change_percent: number;
    volume: number;
    market_cap: number;
    rsi_14: number | null;
    macd: number | null;
    macd_signal: number | null;
    sma_20: number | null;
    sma_50: number | null;
    sma_200: number | null;
    sector: string;
    pe_ratio: number | null;
    pbv: number | null;
    eps: number | null;
    book_value: number | null;
    dividend_percent: number | null;
    bonus_percent: number | null;
}

interface StockScreenerProps {
    sectors?: string[];
}

export function StockScreener({ sectors = [] }: StockScreenerProps) {
    const [filters, setFilters] = useState<ScreenerFilters>({});
    const [results, setResults] = useState<ScreenerResult[]>([]);
    const [loading, setLoading] = useState(false);
    const [showFilters, setShowFilters] = useState(true);
    const [pagination, setPagination] = useState({
        page: 1,
        per_page: 50,
        total: 0,
        total_pages: 0,
    });

    const handleFilterChange = (key: keyof ScreenerFilters, value: any) => {
        setFilters((prev) => ({
            ...prev,
            [key]: value === 'any' ? undefined : value,
        }));
    };

    const runScreener = async (customPage?: number) => {
        setLoading(true);
        try {
            const currentPage =
                customPage !== undefined ? customPage : pagination.page;
            const response = await axios.post('/trading/research/screener', {
                ...filters,
                page: currentPage,
                per_page: pagination.per_page,
            });

            setResults(response.data.data);
            setPagination(response.data.pagination);
        } catch (error) {
            console.error('Screener error:', error);
            alert('Error running screener. Check console for details.');
        } finally {
            setLoading(false);
        }
    };

    const resetFilters = () => {
        setFilters({});
        setResults([]);
    };

    const exportToCSV = () => {
        if (results.length === 0) return;

        const headers = Object.keys(results[0]).join(',');
        const rows = results.map((row) => Object.values(row).join(','));
        const csv = [headers, ...rows].join('\n');

        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `screener-results-${new Date().toISOString()}.csv`;
        a.click();
    };

    const getRSIColor = (rsi: number | null) => {
        if (rsi === null) return 'text-gray-500';
        if (rsi < 30) return 'text-green-600 font-bold'; // Oversold
        if (rsi > 70) return 'text-red-600 font-bold'; // Overbought
        return 'text-gray-700';
    };

    const getMACDSignal = (macd: number | null, signal: number | null) => {
        if (macd === null || signal === null) return null;
        if (macd > signal)
            return <Badge className="bg-green-500">Bullish</Badge>;
        if (macd < signal) return <Badge className="bg-red-500">Bearish</Badge>;
        return <Badge variant="secondary">Neutral</Badge>;
    };

    return (
        <div className="space-y-6">
            {/* Clean Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">
                        Stock Screener
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        Filter stocks by technical and fundamental criteria
                    </p>
                </div>
                <div className="flex gap-2">
                    {results.length > 0 && (
                        <>
                            <Badge variant="secondary" className="px-3 py-1">
                                {pagination.total} results
                            </Badge>
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={exportToCSV}
                            >
                                <DownloadIcon className="mr-1.5 h-4 w-4" />
                                Export
                            </Button>
                        </>
                    )}
                    <Button
                        size="sm"
                        onClick={() => setShowFilters(!showFilters)}
                        variant={showFilters ? 'default' : 'outline'}
                    >
                        <FilterIcon className="mr-1.5 h-4 w-4" />
                        Filters
                    </Button>
                </div>
            </div>

            {/* Filters Panel */}
            {showFilters && (
                <Card>
                    <CardContent className="pt-6">
                        {/* Technical Filters Section */}
                        <div className="mb-6">
                            <h3 className="mb-3 text-sm font-medium text-gray-700 dark:text-gray-300">
                                Technical Filters
                            </h3>
                            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                                {/* LTP (Price) */}
                                <div className="space-y-2">
                                    <Label
                                        htmlFor="price_range"
                                        className="text-sm"
                                    >
                                        LTP (Price)
                                    </Label>
                                    <Select
                                        value={filters.price_range || 'any'}
                                        onValueChange={(value) =>
                                            handleFilterChange(
                                                'price_range',
                                                value === 'any'
                                                    ? undefined
                                                    : value,
                                            )
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Any" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="any">
                                                Any
                                            </SelectItem>
                                            <SelectItem value="below_200">
                                                Below 200
                                            </SelectItem>
                                            <SelectItem value="below_500">
                                                Below 500
                                            </SelectItem>
                                            <SelectItem value="above_500">
                                                Above 500
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                {/* RSI */}
                                <div className="space-y-2">
                                    <Label
                                        htmlFor="rsi_range"
                                        className="text-sm"
                                    >
                                        RSI
                                    </Label>
                                    <Select
                                        value={filters.rsi_range || 'any'}
                                        onValueChange={(value) =>
                                            handleFilterChange(
                                                'rsi_range',
                                                value === 'any'
                                                    ? undefined
                                                    : value,
                                            )
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Any" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="any">
                                                Any
                                            </SelectItem>
                                            <SelectItem value="overbought">
                                                70-100 (Overbought)
                                            </SelectItem>
                                            <SelectItem value="neutral">
                                                30-70 (Neutral)
                                            </SelectItem>
                                            <SelectItem value="oversold">
                                                0-30 (Oversold)
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                {/* MACD vs Signal */}
                                <div className="space-y-2">
                                    <Label
                                        htmlFor="macd_signal"
                                        className="text-sm"
                                    >
                                        MACD vs Signal
                                    </Label>
                                    <Select
                                        value={filters.macd_signal || 'any'}
                                        onValueChange={(value) =>
                                            handleFilterChange(
                                                'macd_signal',
                                                value === 'any'
                                                    ? undefined
                                                    : value,
                                            )
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Any" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="any">
                                                Any
                                            </SelectItem>
                                            <SelectItem value="up">
                                                Up (Bullish)
                                            </SelectItem>
                                            <SelectItem value="down">
                                                Down (Bearish)
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                {/* Price > 200 SMA */}
                                <div className="space-y-2">
                                    <Label
                                        htmlFor="price_vs_sma_200"
                                        className="text-sm"
                                    >
                                        Price vs 200 SMA
                                    </Label>
                                    <Select
                                        value={
                                            filters.price_vs_sma_200 || 'any'
                                        }
                                        onValueChange={(value) =>
                                            handleFilterChange(
                                                'price_vs_sma_200',
                                                value === 'any'
                                                    ? undefined
                                                    : value,
                                            )
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Any" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="any">
                                                Any
                                            </SelectItem>
                                            <SelectItem value="above">
                                                Above
                                            </SelectItem>
                                            <SelectItem value="below">
                                                Below
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                {/* Price > 20 SMA */}
                                <div className="space-y-2">
                                    <Label
                                        htmlFor="price_vs_sma_20"
                                        className="text-sm"
                                    >
                                        Price vs 20 SMA
                                    </Label>
                                    <Select
                                        value={filters.price_vs_sma_20 || 'any'}
                                        onValueChange={(value) =>
                                            handleFilterChange(
                                                'price_vs_sma_20',
                                                value === 'any'
                                                    ? undefined
                                                    : value,
                                            )
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Any" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="any">
                                                Any
                                            </SelectItem>
                                            <SelectItem value="above">
                                                Above
                                            </SelectItem>
                                            <SelectItem value="below">
                                                Below
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                {/* Price > 50 SMA */}
                                <div className="space-y-2">
                                    <Label
                                        htmlFor="price_vs_sma_50"
                                        className="text-sm"
                                    >
                                        Price vs 50 SMA
                                    </Label>
                                    <Select
                                        value={filters.price_vs_sma_50 || 'any'}
                                        onValueChange={(value) =>
                                            handleFilterChange(
                                                'price_vs_sma_50',
                                                value === 'any'
                                                    ? undefined
                                                    : value,
                                            )
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Any" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="any">
                                                Any
                                            </SelectItem>
                                            <SelectItem value="bullish">
                                                Bullish
                                            </SelectItem>
                                            <SelectItem value="bearish">
                                                Bearish
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                {/* Bollinger Band */}
                                <div className="space-y-2">
                                    <Label
                                        htmlFor="bollinger_position"
                                        className="text-sm"
                                    >
                                        Bollinger Band (20)
                                    </Label>
                                    <Select
                                        value={
                                            filters.bollinger_position || 'any'
                                        }
                                        onValueChange={(value) =>
                                            handleFilterChange(
                                                'bollinger_position',
                                                value === 'any'
                                                    ? undefined
                                                    : value,
                                            )
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Any" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="any">
                                                Any
                                            </SelectItem>
                                            <SelectItem value="above_upper">
                                                Above Upper Band
                                            </SelectItem>
                                            <SelectItem value="inside">
                                                Inside Bollinger Band
                                            </SelectItem>
                                            <SelectItem value="below_lower">
                                                Below Lower Band
                                            </SelectItem>
                                            <SelectItem value="upper_middle">
                                                Between Upper & Middle
                                            </SelectItem>
                                            <SelectItem value="middle_lower">
                                                Between Middle & Lower
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                {/* Sector Filter */}
                                <div className="space-y-2">
                                    <Label htmlFor="sector" className="text-sm">
                                        Sector
                                    </Label>
                                    <Select
                                        value={filters.sector || 'any'}
                                        onValueChange={(value) =>
                                            handleFilterChange(
                                                'sector',
                                                value === 'any'
                                                    ? undefined
                                                    : value,
                                            )
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="All Sectors" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="any">
                                                All Sectors
                                            </SelectItem>
                                            {sectors.map((sector) => (
                                                <SelectItem
                                                    key={sector}
                                                    value={sector}
                                                >
                                                    {sector}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </div>

                        {/* Fundamental Filters Section */}
                        <div className="mb-6">
                            <h3 className="mb-3 text-sm font-medium text-gray-700 dark:text-gray-300">
                                Fundamental Filters
                            </h3>
                            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                                {/* PE Ratio */}
                                <div className="space-y-2">
                                    <Label
                                        htmlFor="pe_range"
                                        className="text-sm"
                                    >
                                        PE Ratio
                                    </Label>
                                    <Select
                                        value={filters.pe_range || 'any'}
                                        onValueChange={(value) =>
                                            handleFilterChange(
                                                'pe_range',
                                                value === 'any'
                                                    ? undefined
                                                    : value,
                                            )
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Any" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="any">
                                                Any
                                            </SelectItem>
                                            <SelectItem value="below_10">
                                                Below 10
                                            </SelectItem>
                                            <SelectItem value="below_20">
                                                Below 20
                                            </SelectItem>
                                            <SelectItem value="below_30">
                                                Below 30
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                {/* PB Ratio */}
                                <div className="space-y-2">
                                    <Label
                                        htmlFor="pb_range"
                                        className="text-sm"
                                    >
                                        PB Ratio
                                    </Label>
                                    <Select
                                        value={filters.pb_range || 'any'}
                                        onValueChange={(value) =>
                                            handleFilterChange(
                                                'pb_range',
                                                value === 'any'
                                                    ? undefined
                                                    : value,
                                            )
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Any" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="any">
                                                Any
                                            </SelectItem>
                                            <SelectItem value="below_1">
                                                Below 1
                                            </SelectItem>
                                            <SelectItem value="below_2">
                                                Below 2
                                            </SelectItem>
                                            <SelectItem value="below_3">
                                                Below 3
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                {/* Dividend Yield */}
                                <div className="space-y-2">
                                    <Label
                                        htmlFor="dividend_yield_range"
                                        className="text-sm"
                                    >
                                        Dividend Yield
                                    </Label>
                                    <Select
                                        value={
                                            filters.dividend_yield_range ||
                                            'any'
                                        }
                                        onValueChange={(value) =>
                                            handleFilterChange(
                                                'dividend_yield_range',
                                                value === 'any'
                                                    ? undefined
                                                    : value,
                                            )
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Any" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="any">
                                                Any
                                            </SelectItem>
                                            <SelectItem value="above_2_5">
                                                Above 2.5%
                                            </SelectItem>
                                            <SelectItem value="above_5">
                                                Above 5%
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                {/* EPS */}
                                <div className="space-y-2">
                                    <Label
                                        htmlFor="eps_range"
                                        className="text-sm"
                                    >
                                        EPS
                                    </Label>
                                    <Select
                                        value={filters.eps_range || 'any'}
                                        onValueChange={(value) =>
                                            handleFilterChange(
                                                'eps_range',
                                                value === 'any'
                                                    ? undefined
                                                    : value,
                                            )
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Any" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="any">
                                                Any
                                            </SelectItem>
                                            <SelectItem value="below_10">
                                                Below 10
                                            </SelectItem>
                                            <SelectItem value="below_20">
                                                Below 20
                                            </SelectItem>
                                            <SelectItem value="below_30">
                                                Below 30
                                            </SelectItem>
                                            <SelectItem value="above_30">
                                                Above 30
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                {/* Book Value */}
                                <div className="space-y-2">
                                    <Label
                                        htmlFor="book_value_range"
                                        className="text-sm"
                                    >
                                        Book Value
                                    </Label>
                                    <Select
                                        value={
                                            filters.book_value_range || 'any'
                                        }
                                        onValueChange={(value) =>
                                            handleFilterChange(
                                                'book_value_range',
                                                value === 'any'
                                                    ? undefined
                                                    : value,
                                            )
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Any" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="any">
                                                Any
                                            </SelectItem>
                                            <SelectItem value="below_100">
                                                Below 100
                                            </SelectItem>
                                            <SelectItem value="below_200">
                                                Below 200
                                            </SelectItem>
                                            <SelectItem value="below_300">
                                                Below 300
                                            </SelectItem>
                                            <SelectItem value="above_300">
                                                Above 300
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                {/* Graham Number */}
                                <div className="space-y-2">
                                    <Label
                                        htmlFor="graham_number"
                                        className="text-sm"
                                    >
                                        Graham Number
                                    </Label>
                                    <Select
                                        value={filters.graham_number || 'any'}
                                        onValueChange={(value) =>
                                            handleFilterChange(
                                                'graham_number',
                                                value === 'any'
                                                    ? undefined
                                                    : value,
                                            )
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Any" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="any">
                                                Any
                                            </SelectItem>
                                            <SelectItem value="overvalued">
                                                Overvalued
                                            </SelectItem>
                                            <SelectItem value="undervalued">
                                                Undervalued
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="mt-6 flex gap-2 border-t pt-4">
                            <Button
                                onClick={() => runScreener()}
                                disabled={loading}
                            >
                                {loading ? (
                                    <RefreshCwIcon className="mr-2 h-5 w-5 animate-spin" />
                                ) : (
                                    <FilterIcon className="mr-2 h-5 w-5" />
                                )}
                                {loading ? 'Scanning...' : 'Run Screener'}
                            </Button>
                            <Button variant="outline" onClick={resetFilters}>
                                Reset
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Quick Screening Strategies */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-sm font-medium">
                        ⚡ Quick Screening Strategies
                    </CardTitle>
                    <CardDescription className="text-xs">
                        Apply popular preset filters with one click
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                        <Button
                            variant="outline"
                            size="sm"
                            className="justify-start text-xs"
                            onClick={() => {
                                setFilters({
                                    rsi_range: '0-30',
                                });
                                runScreener();
                            }}
                        >
                            <span className="mr-1.5">📉</span> Oversold
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            className="justify-start text-xs"
                            onClick={() => {
                                setFilters({
                                    rsi_range: '70-100',
                                });
                                runScreener();
                            }}
                        >
                            <span className="mr-1.5">📈</span> Overbought
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            className="justify-start text-xs"
                            onClick={() => {
                                setFilters({
                                    macd_signal: 'up',
                                });
                                runScreener();
                            }}
                        >
                            <span className="mr-1.5">🟢</span> MACD Bullish
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            className="justify-start text-xs"
                            onClick={() => {
                                setFilters({
                                    price_vs_sma_200: 'above',
                                });
                                runScreener();
                            }}
                        >
                            <span className="mr-1.5">📊</span> Strong Trend
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* Results Table */}
            {results.length > 0 && (
                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <div>
                                <CardTitle className="text-lg">
                                    Results ({pagination.total})
                                </CardTitle>
                                <CardDescription className="text-xs">
                                    Page {pagination.page} of{' '}
                                    {pagination.total_pages}
                                </CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="text-xs font-medium">
                                            Symbol
                                        </TableHead>
                                        <TableHead className="text-xs">
                                            Name
                                        </TableHead>
                                        <TableHead className="text-xs">
                                            Price
                                        </TableHead>
                                        <TableHead className="text-xs">
                                            Change %
                                        </TableHead>
                                        <TableHead className="text-xs">
                                            Volume
                                        </TableHead>
                                        <TableHead className="text-xs">
                                            RSI
                                        </TableHead>
                                        <TableHead className="text-xs">
                                            MACD
                                        </TableHead>
                                        <TableHead className="text-xs">
                                            PE Ratio
                                        </TableHead>
                                        <TableHead className="text-xs">
                                            Sector
                                        </TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {results.map((stock) => (
                                        <TableRow
                                            key={stock.symbol}
                                            className="hover:bg-muted/50"
                                        >
                                            <TableCell className="text-sm font-semibold">
                                                {stock.symbol}
                                            </TableCell>
                                            <TableCell className="text-sm">
                                                {stock.name || '-'}
                                            </TableCell>
                                            <TableCell className="text-sm font-medium">
                                                Rs. {stock.close.toFixed(2)}
                                            </TableCell>
                                            <TableCell className="text-sm">
                                                <span
                                                    className={`inline-flex items-center ${stock.change_percent >= 0 ? 'text-green-600' : 'text-red-600'}`}
                                                >
                                                    {stock.change_percent >=
                                                    0 ? (
                                                        <ArrowUpIcon className="mr-1 h-3 w-3" />
                                                    ) : (
                                                        <ArrowDownIcon className="mr-1 h-3 w-3" />
                                                    )}
                                                    {stock.change_percent?.toFixed(
                                                        2,
                                                    )}
                                                    %
                                                </span>
                                            </TableCell>
                                            <TableCell className="text-sm">
                                                {(stock.volume / 1000).toFixed(
                                                    1,
                                                )}
                                                K
                                            </TableCell>
                                            <TableCell
                                                className={`text-sm ${getRSIColor(stock.rsi_14)}`}
                                            >
                                                {stock.rsi_14?.toFixed(1) ||
                                                    '-'}
                                            </TableCell>
                                            <TableCell className="text-sm">
                                                {getMACDSignal(
                                                    stock.macd,
                                                    stock.macd_signal,
                                                ) || '-'}
                                            </TableCell>
                                            <TableCell className="text-sm">
                                                {stock.pe_ratio?.toFixed(2) ||
                                                    '-'}
                                            </TableCell>
                                            <TableCell className="text-sm">
                                                <Badge
                                                    variant="outline"
                                                    className="text-xs"
                                                >
                                                    {stock.sector || '-'}
                                                </Badge>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>

                        {/* Pagination */}
                        <div className="flex items-center justify-between border-t-2 border-gray-200 bg-gray-50 p-6 dark:border-gray-700 dark:bg-gray-800/30">
                            <Button
                                variant="outline"
                                size="lg"
                                onClick={() => {
                                    const newPage = pagination.page - 1;
                                    setPagination((prev) => ({
                                        ...prev,
                                        page: newPage,
                                    }));
                                    runScreener(newPage);
                                }}
                                disabled={pagination.page === 1 || loading}
                                className="border-2"
                            >
                                ← Previous
                            </Button>
                            <div className="flex items-center gap-2">
                                <span className="rounded-lg border-2 border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
                                    Page {pagination.page} of{' '}
                                    {pagination.total_pages}
                                </span>
                            </div>
                            <Button
                                variant="outline"
                                size="lg"
                                onClick={() => {
                                    const newPage = pagination.page + 1;
                                    setPagination((prev) => ({
                                        ...prev,
                                        page: newPage,
                                    }));
                                    runScreener(newPage);
                                }}
                                disabled={
                                    pagination.page ===
                                        pagination.total_pages || loading
                                }
                                className="border-2"
                            >
                                Next →
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
