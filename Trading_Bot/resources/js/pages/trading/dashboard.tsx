import { Badge } from '@/components/ui/badge';
import TradingLayout from '@/layouts/trading-layout';
import { cn } from '@/lib/utils';
import {
    ActivityIcon,
    CheckCircleIcon,
    ClockIcon,
    TrendingDownIcon,
    TrendingUpIcon,
    XCircleIcon,
} from 'lucide-react';

interface DashboardData {
    portfolioValue: string;
    dailyChange: string;
    dailyChangePercent: string;
    totalInvested: string;
    activeSessions: number;
    totalSessions: number;
    totalOrders: number;
    executedOrders: number;
    pendingOrders: number;
    failedOrders: number;
    recentOrders: any[];
    positions: any[];
    topStocks: any[];
    sessions: any[];
    usageMetrics: Array<{
        label: string;
        value: string;
        change: number;
        trend: 'up' | 'down' | 'neutral';
        icon: string;
    }>;
    recentActivities: Array<{
        id: number;
        type: string;
        description: string;
        timestamp: string;
        amount?: string;
        icon: string;
    }>;
    watchlistCount: number;
    favoriteInstruments: Array<{
        symbol: string;
        name: string;
        price: string;
        change: string;
        trend: 'up' | 'down';
    }>;
}

interface TradingDashboardProps {
    data: DashboardData;
}

export default function TradingDashboard({ data }: TradingDashboardProps) {
    const isPositiveChange = data.dailyChange.includes('+');

    return (
        <TradingLayout title="Trading Dashboard - TradeWise">
            <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-8 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
                {/* Header Section */}
                <div className="mb-8">
                    <h1 className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-4xl font-bold text-transparent dark:from-blue-400 dark:to-indigo-400">
                        Trading Dashboard
                    </h1>
                    <p className="mt-2 text-gray-600 dark:text-gray-400">
                        Monitor your portfolio performance and trading activity
                    </p>
                </div>

                {/* Main KPI Cards */}
                <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
                    {/* Portfolio Value Card */}
                    <div className="group relative overflow-hidden rounded-2xl bg-white p-6 shadow-sm transition-all duration-300 hover:shadow-lg dark:bg-slate-800">
                        <div className="absolute inset-0 bg-gradient-to-br from-blue-50 to-transparent opacity-0 transition-opacity group-hover:opacity-100 dark:from-blue-900/20"></div>
                        <div className="relative">
                            <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                                Portfolio Value
                            </p>
                            <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">
                                {data.portfolioValue}
                            </p>
                            <p className="mt-2 text-xs text-gray-500 dark:text-gray-500">
                                Cost: {data.totalInvested}
                            </p>
                        </div>
                    </div>

                    {/* Daily Change Card */}
                    <div
                        className={cn(
                            'group relative overflow-hidden rounded-2xl p-6 shadow-sm transition-all duration-300 hover:shadow-lg',
                            isPositiveChange
                                ? 'bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20'
                                : 'bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-900/20 dark:to-rose-900/20',
                        )}
                    >
                        <div className="relative">
                            <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                                P/L (Today)
                            </p>
                            <div className="mt-2 flex items-center gap-2">
                                {isPositiveChange ? (
                                    <TrendingUpIcon className="h-5 w-5 text-green-600 dark:text-green-400" />
                                ) : (
                                    <TrendingDownIcon className="h-5 w-5 text-red-600 dark:text-red-400" />
                                )}
                                <p
                                    className={cn(
                                        'text-3xl font-bold',
                                        isPositiveChange
                                            ? 'text-green-600 dark:text-green-400'
                                            : 'text-red-600 dark:text-red-400',
                                    )}
                                >
                                    {data.dailyChange}
                                </p>
                            </div>
                            <p
                                className={cn(
                                    'mt-2 text-xs font-medium',
                                    isPositiveChange
                                        ? 'text-green-600 dark:text-green-400'
                                        : 'text-red-600 dark:text-red-400',
                                )}
                            >
                                {data.dailyChangePercent}
                            </p>
                        </div>
                    </div>

                    {/* Active Sessions Card */}
                    <div className="group relative overflow-hidden rounded-2xl bg-white p-6 shadow-sm transition-all duration-300 hover:shadow-lg dark:bg-slate-800">
                        <div className="absolute inset-0 bg-gradient-to-br from-purple-50 to-transparent opacity-0 transition-opacity group-hover:opacity-100 dark:from-purple-900/20"></div>
                        <div className="relative">
                            <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                                Active Sessions
                            </p>
                            <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">
                                {data.activeSessions}/{data.totalSessions}
                            </p>
                            <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                                <div
                                    className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 transition-all duration-300"
                                    style={{
                                        width: `${(data.activeSessions / data.totalSessions) * 100}%`,
                                    }}
                                ></div>
                            </div>
                        </div>
                    </div>

                    {/* Orders Summary Card */}
                    <div className="group relative overflow-hidden rounded-2xl bg-white p-6 shadow-sm transition-all duration-300 hover:shadow-lg dark:bg-slate-800">
                        <div className="absolute inset-0 bg-gradient-to-br from-amber-50 to-transparent opacity-0 transition-opacity group-hover:opacity-100 dark:from-amber-900/20"></div>
                        <div className="relative">
                            <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                                Orders
                            </p>
                            <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">
                                {data.totalOrders}
                            </p>
                            <div className="mt-3 flex gap-2">
                                <div className="flex items-center gap-1">
                                    <CheckCircleIcon className="h-4 w-4 text-green-600 dark:text-green-400" />
                                    <span className="text-xs text-gray-600 dark:text-gray-400">
                                        {data.executedOrders}
                                    </span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <ClockIcon className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                                    <span className="text-xs text-gray-600 dark:text-gray-400">
                                        {data.pendingOrders}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Statistics Grid */}
                <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
                    {[
                        {
                            title: 'Executed Orders',
                            value: data.executedOrders,
                            icon: CheckCircleIcon,
                            color: 'green',
                        },
                        {
                            title: 'Pending Orders',
                            value: data.pendingOrders,
                            icon: ClockIcon,
                            color: 'amber',
                        },
                        {
                            title: 'Failed Orders',
                            value: data.failedOrders,
                            icon: XCircleIcon,
                            color: 'red',
                        },
                        {
                            title: 'Activity',
                            value: data.recentActivities.length,
                            icon: ActivityIcon,
                            color: 'blue',
                        },
                    ].map((stat) => (
                        <div
                            key={stat.title}
                            className="rounded-2xl bg-white p-6 shadow-sm transition-all duration-300 hover:shadow-lg dark:bg-slate-800"
                        >
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                                        {stat.title}
                                    </p>
                                    <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                                        {stat.value}
                                    </p>
                                </div>
                                <div
                                    className={cn(
                                        'rounded-full p-3',
                                        stat.color === 'green'
                                            ? 'bg-green-100 dark:bg-green-900/30'
                                            : stat.color === 'amber'
                                              ? 'bg-amber-100 dark:bg-amber-900/30'
                                              : stat.color === 'red'
                                                ? 'bg-red-100 dark:bg-red-900/30'
                                                : 'bg-blue-100 dark:bg-blue-900/30',
                                    )}
                                >
                                    <stat.icon
                                        className={cn(
                                            'h-6 w-6',
                                            stat.color === 'green'
                                                ? 'text-green-600 dark:text-green-400'
                                                : stat.color === 'amber'
                                                  ? 'text-amber-600 dark:text-amber-400'
                                                  : stat.color === 'red'
                                                    ? 'text-red-600 dark:text-red-400'
                                                    : 'text-blue-600 dark:text-blue-400',
                                        )}
                                    />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Recent Orders Section */}
                {data.recentOrders && data.recentOrders.length > 0 && (
                    <div className="rounded-2xl bg-white shadow-sm dark:bg-slate-800">
                        <div className="border-b border-gray-200 px-6 py-4 dark:border-gray-700">
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                                Recent Orders
                            </h3>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b border-gray-100 bg-gray-50 dark:border-gray-700 dark:bg-gray-900/50">
                                        <th className="px-6 py-4 text-left text-xs font-semibold tracking-wider text-gray-600 dark:text-gray-400">
                                            Symbol
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold tracking-wider text-gray-600 dark:text-gray-400">
                                            Action
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold tracking-wider text-gray-600 dark:text-gray-400">
                                            Qty
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold tracking-wider text-gray-600 dark:text-gray-400">
                                            Price
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold tracking-wider text-gray-600 dark:text-gray-400">
                                            Status
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold tracking-wider text-gray-600 dark:text-gray-400">
                                            Date
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                                    {data.recentOrders.map((order: any) => (
                                        <tr
                                            key={order.id}
                                            className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/50"
                                        >
                                            <td className="px-6 py-4 font-semibold text-gray-900 dark:text-white">
                                                {order.symbol}
                                            </td>
                                            <td className="px-6 py-4">
                                                <Badge
                                                    className={cn(
                                                        'font-medium',
                                                        order.action === 'buy'
                                                            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                                                            : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
                                                    )}
                                                    variant="outline"
                                                >
                                                    {order.action?.toUpperCase()}
                                                </Badge>
                                            </td>
                                            <td className="px-6 py-4 text-gray-700 dark:text-gray-300">
                                                {order.quantity}
                                            </td>
                                            <td className="px-6 py-4 text-gray-700 dark:text-gray-300">
                                                {order.price
                                                    ? `Rs. ${Number(order.price).toFixed(2)}`
                                                    : 'N/A'}
                                            </td>
                                            <td className="px-6 py-4">
                                                <Badge
                                                    className={cn(
                                                        'font-medium',
                                                        order.status ===
                                                            'executed'
                                                            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                                                            : order.status ===
                                                                'pending'
                                                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'
                                                              : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
                                                    )}
                                                    variant="outline"
                                                >
                                                    {order.status?.toUpperCase()}
                                                </Badge>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                                                {new Date(
                                                    order.created_at,
                                                ).toLocaleDateString('en-US', {
                                                    month: 'short',
                                                    day: 'numeric',
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                })}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </TradingLayout>
    );
}
