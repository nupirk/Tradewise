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
import TradingLayout from '@/layouts/trading-layout';
import { cn } from '@/lib/utils';
import { Head, Link } from '@inertiajs/react';
import {
    BellIcon,
    PlusIcon,
    SearchIcon,
    TrendingDownIcon,
    TrendingUpIcon,
} from 'lucide-react';
import { useState } from 'react';

export default function Watchlist() {
    const [searchQuery, setSearchQuery] = useState('');

    // Mock data - replace with actual data from backend
    const watchlistItems = [
        {
            symbol: 'NABIL',
            name: 'Nabil Bank Limited',
            ltp: 499.0,
            change: 3.31,
            changePercent: 0.67,
            volume: 125000,
            targetBuy: 480.0,
            targetSell: 520.0,
            watchForBuy: true,
            watchForSell: true,
        },
        {
            symbol: 'NICA',
            name: 'NIC Asia Bank Limited',
            ltp: 820.0,
            change: -5.2,
            changePercent: -0.63,
            volume: 98000,
            targetBuy: 800.0,
            targetSell: null,
            watchForBuy: true,
            watchForSell: false,
        },
        {
            symbol: 'GBIME',
            name: 'Global IME Bank Limited',
            ltp: 226.0,
            change: -27.0,
            changePercent: -10.67,
            volume: 456000,
            targetBuy: null,
            targetSell: 250.0,
            watchForBuy: false,
            watchForSell: true,
        },
    ];

    const filteredItems = watchlistItems.filter(
        (item) =>
            item.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
            item.name.toLowerCase().includes(searchQuery.toLowerCase()),
    );

    const formatCurrency = (value: number | null) => {
        if (value === null) return '—';
        return `Rs. ${value.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;
    };

    return (
        <TradingLayout title="Watchlist">
            <Head title="Watchlist" />

            <div className="p-6">
                <div className="mb-6">
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                        Watchlist
                    </h1>
                    <p className="mt-2 text-gray-600 dark:text-gray-400">
                        Monitor your favorite stocks and set price alerts
                    </p>
                </div>

                <Card className="mb-6">
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <div>
                                <CardTitle>
                                    Tracked Symbols ({filteredItems.length})
                                </CardTitle>
                                <CardDescription>
                                    Stocks you're watching with live prices
                                </CardDescription>
                            </div>
                            <Link href="/trading/portfolio">
                                <Button>
                                    <PlusIcon className="mr-2 h-4 w-4" />
                                    Manage in Portfolio
                                </Button>
                            </Link>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="mb-4">
                            <div className="relative">
                                <SearchIcon className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
                                <Input
                                    type="text"
                                    placeholder="Search symbols..."
                                    value={searchQuery}
                                    onChange={(e) =>
                                        setSearchQuery(e.target.value)
                                    }
                                    className="pl-10"
                                />
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="border-b border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800">
                                    <tr>
                                        <th className="px-4 py-3 text-left text-xs font-medium tracking-wider text-gray-500 uppercase dark:text-gray-400">
                                            Symbol
                                        </th>
                                        <th className="px-4 py-3 text-right text-xs font-medium tracking-wider text-gray-500 uppercase dark:text-gray-400">
                                            LTP
                                        </th>
                                        <th className="px-4 py-3 text-right text-xs font-medium tracking-wider text-gray-500 uppercase dark:text-gray-400">
                                            Change
                                        </th>
                                        <th className="px-4 py-3 text-right text-xs font-medium tracking-wider text-gray-500 uppercase dark:text-gray-400">
                                            Volume
                                        </th>
                                        <th className="px-4 py-3 text-right text-xs font-medium tracking-wider text-gray-500 uppercase dark:text-gray-400">
                                            Target Buy
                                        </th>
                                        <th className="px-4 py-3 text-right text-xs font-medium tracking-wider text-gray-500 uppercase dark:text-gray-400">
                                            Target Sell
                                        </th>
                                        <th className="px-4 py-3 text-center text-xs font-medium tracking-wider text-gray-500 uppercase dark:text-gray-400">
                                            Alerts
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                    {filteredItems.map((item) => (
                                        <tr
                                            key={item.symbol}
                                            className="hover:bg-gray-50 dark:hover:bg-gray-800"
                                        >
                                            <td className="px-4 py-4">
                                                <div>
                                                    <div className="font-semibold text-gray-900 dark:text-white">
                                                        {item.symbol}
                                                    </div>
                                                    <div className="text-xs text-gray-500 dark:text-gray-400">
                                                        {item.name}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-4 text-right font-semibold text-gray-900 tabular-nums dark:text-white">
                                                {formatCurrency(item.ltp)}
                                            </td>
                                            <td className="px-4 py-4 text-right">
                                                <div
                                                    className={cn(
                                                        'flex items-center justify-end gap-1 font-semibold',
                                                        item.changePercent >= 0
                                                            ? 'text-green-600 dark:text-green-400'
                                                            : 'text-red-600 dark:text-red-400',
                                                    )}
                                                >
                                                    {item.changePercent >= 0 ? (
                                                        <TrendingUpIcon className="h-4 w-4" />
                                                    ) : (
                                                        <TrendingDownIcon className="h-4 w-4" />
                                                    )}
                                                    <span className="tabular-nums">
                                                        {item.changePercent >= 0
                                                            ? '+'
                                                            : ''}
                                                        {item.changePercent.toFixed(
                                                            2,
                                                        )}
                                                        %
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-4 text-right text-gray-600 tabular-nums dark:text-gray-400">
                                                {item.volume.toLocaleString()}
                                            </td>
                                            <td className="px-4 py-4 text-right">
                                                {item.watchForBuy ? (
                                                    <Badge
                                                        variant="outline"
                                                        className="border-green-600 text-green-600"
                                                    >
                                                        {formatCurrency(
                                                            item.targetBuy,
                                                        )}
                                                    </Badge>
                                                ) : (
                                                    <span className="text-gray-400">
                                                        —
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-4 py-4 text-right">
                                                {item.watchForSell ? (
                                                    <Badge
                                                        variant="outline"
                                                        className="border-red-600 text-red-600"
                                                    >
                                                        {formatCurrency(
                                                            item.targetSell,
                                                        )}
                                                    </Badge>
                                                ) : (
                                                    <span className="text-gray-400">
                                                        —
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-4 py-4 text-center">
                                                <div className="flex items-center justify-center gap-2">
                                                    {(item.watchForBuy ||
                                                        item.watchForSell) && (
                                                        <BellIcon className="h-4 w-4 text-blue-600" />
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {filteredItems.length === 0 && (
                            <div className="py-12 text-center">
                                <p className="text-gray-500 dark:text-gray-400">
                                    {searchQuery
                                        ? 'No symbols found matching your search.'
                                        : 'Your watchlist is empty. Add symbols from your portfolio.'}
                                </p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </TradingLayout>
    );
}
