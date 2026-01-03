import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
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
import { Head } from '@inertiajs/react';
import axios from 'axios';
import { Download, Filter, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';

interface TradeLog {
    id: number;
    symbol: string;
    action: string;
    type: string;
    quantity: number;
    price: number;
    total_value: number;
    fees: number;
    realized_pnl: number | null;
    realized_pnl_percent: number | null;
    notes: string | null;
    tags: string[] | null;
    status: string;
    execution_method: string;
    executed_at: string;
}

export default function TradeJournal() {
    const [trades, setTrades] = useState<TradeLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
    const [availableTags, setAvailableTags] = useState<string[]>([]);

    // Filters
    const [symbolFilter, setSymbolFilter] = useState('');
    const [actionFilter, setActionFilter] = useState('');
    const [typeFilter, setTypeFilter] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    // New trade form
    const [newTrade, setNewTrade] = useState({
        symbol: '',
        action: 'buy',
        type: 'market',
        quantity: '',
        price: '',
        fees: '',
        executed_at: new Date().toISOString().slice(0, 16),
        notes: '',
        tags: '',
    });

    useEffect(() => {
        fetchTrades();
        fetchTags();
    }, [symbolFilter, actionFilter, typeFilter, startDate, endDate]);

    const fetchTrades = async () => {
        try {
            setLoading(true);
            setError(null);
            const params: any = {};
            if (symbolFilter) params.symbol = symbolFilter;
            if (actionFilter) params.action = actionFilter;
            if (typeFilter) params.type = typeFilter;
            if (startDate && endDate) {
                params.start_date = startDate;
                params.end_date = endDate;
            }

            const response = await axios.get('/api/trading/journal', {
                params,
            });
            if (response.data.success) {
                setTrades(response.data.trades.data);
            }
        } catch (err: any) {
            console.error('Error fetching trades:', err);
            setError(
                err.response?.data?.message || 'Failed to load trade journal',
            );
        } finally {
            setLoading(false);
        }
    };

    const fetchTags = async () => {
        try {
            const response = await axios.get('/api/trading/journal/tags');
            if (response.data.success) {
                setAvailableTags(response.data.tags);
            }
        } catch (err) {
            console.error('Error fetching tags:', err);
        }
    };

    const handleAddTrade = async () => {
        try {
            const data = {
                ...newTrade,
                quantity: parseInt(newTrade.quantity),
                price: parseFloat(newTrade.price),
                fees: newTrade.fees ? parseFloat(newTrade.fees) : 0,
                tags: newTrade.tags
                    ? newTrade.tags.split(',').map((t) => t.trim())
                    : [],
            };

            const response = await axios.post('/api/trading/journal', data);
            if (response.data.success) {
                setIsAddDialogOpen(false);
                setNewTrade({
                    symbol: '',
                    action: 'buy',
                    type: 'market',
                    quantity: '',
                    price: '',
                    fees: '',
                    executed_at: new Date().toISOString().slice(0, 16),
                    notes: '',
                    tags: '',
                });
                fetchTrades();
            }
        } catch (err: any) {
            console.error('Error adding trade:', err);
            alert(err.response?.data?.message || 'Failed to add trade');
        }
    };

    const handleDeleteTrade = async (tradeId: number) => {
        if (!confirm('Are you sure you want to delete this trade?')) return;

        try {
            const response = await axios.delete(
                `/api/trading/journal/${tradeId}`,
            );
            if (response.data.success) {
                fetchTrades();
            }
        } catch (err: any) {
            console.error('Error deleting trade:', err);
            alert(err.response?.data?.message || 'Failed to delete trade');
        }
    };

    const handleExport = () => {
        const params = new URLSearchParams();
        if (symbolFilter) params.append('symbol', symbolFilter);
        if (actionFilter) params.append('action', actionFilter);
        if (typeFilter) params.append('type', typeFilter);
        if (startDate && endDate) {
            params.append('start_date', startDate);
            params.append('end_date', endDate);
        }

        window.location.href = `/api/trading/journal/export?${params.toString()}`;
    };

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('en-NP', {
            style: 'currency',
            currency: 'NPR',
            minimumFractionDigits: 2,
        }).format(value);
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    return (
        <TradingLayout>
            <Head title="Trade Journal" />

            <div className="container mx-auto space-y-6 p-6">
                <div className="flex items-center justify-between">
                    <h1 className="text-3xl font-bold">Trade Journal</h1>
                    <div className="flex gap-2">
                        <Button onClick={handleExport} variant="outline">
                            <Download className="mr-2 h-4 w-4" />
                            Export CSV
                        </Button>
                        <Dialog
                            open={isAddDialogOpen}
                            onOpenChange={setIsAddDialogOpen}
                        >
                            <DialogTrigger asChild>
                                <Button>
                                    <Plus className="mr-2 h-4 w-4" />
                                    Add Manual Trade
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-md">
                                <DialogHeader>
                                    <DialogTitle>Add Manual Trade</DialogTitle>
                                    <DialogDescription>
                                        Record a trade executed outside the bot
                                    </DialogDescription>
                                </DialogHeader>
                                <div className="space-y-4">
                                    <div>
                                        <Label>Symbol</Label>
                                        <Input
                                            value={newTrade.symbol}
                                            onChange={(e) =>
                                                setNewTrade({
                                                    ...newTrade,
                                                    symbol: e.target.value.toUpperCase(),
                                                })
                                            }
                                            placeholder="NABIL"
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <Label>Action</Label>
                                            <Select
                                                value={newTrade.action}
                                                onValueChange={(v) =>
                                                    setNewTrade({
                                                        ...newTrade,
                                                        action: v,
                                                    })
                                                }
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
                                            <Label>Type</Label>
                                            <Select
                                                value={newTrade.type}
                                                onValueChange={(v) =>
                                                    setNewTrade({
                                                        ...newTrade,
                                                        type: v,
                                                    })
                                                }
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
                                                    <SelectItem value="stop">
                                                        Stop
                                                    </SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <Label>Quantity</Label>
                                            <Input
                                                type="number"
                                                value={newTrade.quantity}
                                                onChange={(e) =>
                                                    setNewTrade({
                                                        ...newTrade,
                                                        quantity:
                                                            e.target.value,
                                                    })
                                                }
                                            />
                                        </div>
                                        <div>
                                            <Label>Price</Label>
                                            <Input
                                                type="number"
                                                step="0.01"
                                                value={newTrade.price}
                                                onChange={(e) =>
                                                    setNewTrade({
                                                        ...newTrade,
                                                        price: e.target.value,
                                                    })
                                                }
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <Label>Fees (optional)</Label>
                                        <Input
                                            type="number"
                                            step="0.01"
                                            value={newTrade.fees}
                                            onChange={(e) =>
                                                setNewTrade({
                                                    ...newTrade,
                                                    fees: e.target.value,
                                                })
                                            }
                                        />
                                    </div>
                                    <div>
                                        <Label>Executed At</Label>
                                        <Input
                                            type="datetime-local"
                                            value={newTrade.executed_at}
                                            onChange={(e) =>
                                                setNewTrade({
                                                    ...newTrade,
                                                    executed_at: e.target.value,
                                                })
                                            }
                                        />
                                    </div>
                                    <div>
                                        <Label>Notes (optional)</Label>
                                        <Textarea
                                            value={newTrade.notes}
                                            onChange={(e) =>
                                                setNewTrade({
                                                    ...newTrade,
                                                    notes: e.target.value,
                                                })
                                            }
                                            placeholder="Why did you make this trade?"
                                        />
                                    </div>
                                    <div>
                                        <Label>
                                            Tags (comma-separated, optional)
                                        </Label>
                                        <Input
                                            value={newTrade.tags}
                                            onChange={(e) =>
                                                setNewTrade({
                                                    ...newTrade,
                                                    tags: e.target.value,
                                                })
                                            }
                                            placeholder="swing, momentum, breakout"
                                        />
                                    </div>
                                    <Button
                                        onClick={handleAddTrade}
                                        className="w-full"
                                    >
                                        Add Trade
                                    </Button>
                                </div>
                            </DialogContent>
                        </Dialog>
                    </div>
                </div>

                {/* Filters */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Filter className="h-5 w-5" />
                            Filters
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid gap-4 md:grid-cols-5">
                            <div>
                                <Label>Symbol</Label>
                                <Input
                                    value={symbolFilter}
                                    onChange={(e) =>
                                        setSymbolFilter(
                                            e.target.value.toUpperCase(),
                                        )
                                    }
                                    placeholder="NABIL"
                                />
                            </div>
                            <div>
                                <Label>Action</Label>
                                <Select
                                    value={actionFilter}
                                    onValueChange={setActionFilter}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="All" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="">All</SelectItem>
                                        <SelectItem value="buy">Buy</SelectItem>
                                        <SelectItem value="sell">
                                            Sell
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <Label>Type</Label>
                                <Select
                                    value={typeFilter}
                                    onValueChange={setTypeFilter}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="All" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="">All</SelectItem>
                                        <SelectItem value="market">
                                            Market
                                        </SelectItem>
                                        <SelectItem value="limit">
                                            Limit
                                        </SelectItem>
                                        <SelectItem value="stop">
                                            Stop
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <Label>Start Date</Label>
                                <Input
                                    type="date"
                                    value={startDate}
                                    onChange={(e) =>
                                        setStartDate(e.target.value)
                                    }
                                />
                            </div>
                            <div>
                                <Label>End Date</Label>
                                <Input
                                    type="date"
                                    value={endDate}
                                    onChange={(e) => setEndDate(e.target.value)}
                                />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Trade List */}
                <Card>
                    <CardHeader>
                        <CardTitle>Trade History</CardTitle>
                        <CardDescription>
                            {trades.length} trades found
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {loading ? (
                            <div className="py-12 text-center text-muted-foreground">
                                Loading trades...
                            </div>
                        ) : error ? (
                            <div className="py-12 text-center text-destructive">
                                {error}
                            </div>
                        ) : trades.length === 0 ? (
                            <div className="py-12 text-center text-muted-foreground">
                                No trades found
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="border-b">
                                            <th className="p-2 text-left">
                                                Date
                                            </th>
                                            <th className="p-2 text-left">
                                                Symbol
                                            </th>
                                            <th className="p-2 text-left">
                                                Action
                                            </th>
                                            <th className="p-2 text-left">
                                                Type
                                            </th>
                                            <th className="p-2 text-right">
                                                Qty
                                            </th>
                                            <th className="p-2 text-right">
                                                Price
                                            </th>
                                            <th className="p-2 text-right">
                                                Total
                                            </th>
                                            <th className="p-2 text-right">
                                                P/L
                                            </th>
                                            <th className="p-2 text-left">
                                                Notes
                                            </th>
                                            <th className="p-2 text-left">
                                                Tags
                                            </th>
                                            <th className="p-2 text-center">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {trades.map((trade) => (
                                            <tr
                                                key={trade.id}
                                                className="border-b hover:bg-muted/50"
                                            >
                                                <td className="p-2 text-sm">
                                                    {formatDate(
                                                        trade.executed_at,
                                                    )}
                                                </td>
                                                <td className="p-2 font-semibold">
                                                    {trade.symbol}
                                                </td>
                                                <td className="p-2">
                                                    <Badge
                                                        variant={
                                                            trade.action ===
                                                            'buy'
                                                                ? 'default'
                                                                : 'secondary'
                                                        }
                                                    >
                                                        {trade.action.toUpperCase()}
                                                    </Badge>
                                                </td>
                                                <td className="p-2 text-sm">
                                                    {trade.type}
                                                </td>
                                                <td className="p-2 text-right">
                                                    {trade.quantity}
                                                </td>
                                                <td className="p-2 text-right">
                                                    {formatCurrency(
                                                        trade.price,
                                                    )}
                                                </td>
                                                <td className="p-2 text-right">
                                                    {formatCurrency(
                                                        trade.total_value,
                                                    )}
                                                </td>
                                                <td className="p-2 text-right">
                                                    {trade.realized_pnl !==
                                                    null ? (
                                                        <span
                                                            className={
                                                                trade.realized_pnl >=
                                                                0
                                                                    ? 'text-green-600'
                                                                    : 'text-red-600'
                                                            }
                                                        >
                                                            {formatCurrency(
                                                                trade.realized_pnl,
                                                            )}
                                                            {trade.realized_pnl_percent &&
                                                                ` (${trade.realized_pnl_percent.toFixed(2)}%)`}
                                                        </span>
                                                    ) : (
                                                        <span className="text-muted-foreground">
                                                            -
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="max-w-xs truncate p-2 text-sm">
                                                    {trade.notes || '-'}
                                                </td>
                                                <td className="p-2">
                                                    {trade.tags &&
                                                    trade.tags.length > 0 ? (
                                                        <div className="flex flex-wrap gap-1">
                                                            {trade.tags.map(
                                                                (tag, idx) => (
                                                                    <Badge
                                                                        key={
                                                                            idx
                                                                        }
                                                                        variant="outline"
                                                                        className="text-xs"
                                                                    >
                                                                        {tag}
                                                                    </Badge>
                                                                ),
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <span className="text-sm text-muted-foreground">
                                                            -
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="p-2">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() =>
                                                            handleDeleteTrade(
                                                                trade.id,
                                                            )
                                                        }
                                                    >
                                                        <Trash2 className="h-4 w-4 text-destructive" />
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </TradingLayout>
    );
}
