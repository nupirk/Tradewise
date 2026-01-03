import { cn } from '@/lib/utils';

interface UsageStatsProps {
    className?: string;
    metrics?: ActivityMetric[];
}

interface ActivityMetric {
    label: string;
    value: string;
    change: string;
    trend: 'up' | 'down' | 'neutral';
    icon: string;
}

// Icon mapping for Material Symbols
const iconMap: Record<string, string> = {
    Activity: 'analytics',
    Clock: 'schedule',
    TrendingUp: 'trending_up',
    Eye: 'visibility',
    ArrowDown: 'arrow_downward',
    ArrowUp: 'arrow_upward',
};

interface RecentActivity {
    id: string;
    type: 'trade' | 'research' | 'deposit' | 'withdrawal' | 'login';
    description: string;
    timestamp: string;
    amount?: string;
    icon: string;
}

export function UsageMetrics({ className, metrics }: UsageStatsProps) {
    // Use provided metrics or return empty state
    if (!metrics || metrics.length === 0) {
        return (
            <div
                className={cn(
                    'rounded-lg border border-gray-200 bg-white p-6 text-center dark:border-gray-800 dark:bg-gray-900',
                    className,
                )}
            >
                <p className="text-sm text-gray-500 dark:text-gray-400">
                    No usage metrics available
                </p>
            </div>
        );
    }

    return (
        <div
            className={cn(
                'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4',
                className,
            )}
        >
            {metrics.map((metric) => {
                const iconName = iconMap[metric.icon] || 'analytics';

                return (
                    <div
                        key={metric.label}
                        className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900"
                    >
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="flex size-10 items-center justify-center rounded-full bg-blue-50 dark:bg-blue-900/20">
                                    <span className="material-symbols-outlined text-blue-600 dark:text-blue-400">
                                        {iconName}
                                    </span>
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                                        {metric.label}
                                    </p>
                                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                                        {metric.value}
                                    </p>
                                </div>
                            </div>
                        </div>
                        <div className="mt-4 flex items-center gap-2">
                            <span
                                className={cn(
                                    'flex items-center gap-1 text-sm font-medium',
                                    metric.trend === 'up'
                                        ? 'text-green-600 dark:text-green-400'
                                        : metric.trend === 'down'
                                          ? 'text-red-600 dark:text-red-400'
                                          : 'text-gray-600 dark:text-gray-400',
                                )}
                            >
                                <span className="material-symbols-outlined text-sm">
                                    {metric.trend === 'up'
                                        ? 'trending_up'
                                        : metric.trend === 'down'
                                          ? 'trending_down'
                                          : 'trending_flat'}
                                </span>
                                {metric.change}
                            </span>
                            <span className="text-sm text-gray-500 dark:text-gray-400">
                                from last month
                            </span>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

interface ActivityFeedProps {
    className?: string;
    activities?: RecentActivity[];
}

export function ActivityFeed({ className, activities }: ActivityFeedProps) {
    if (!activities || activities.length === 0) {
        return (
            <div
                className={cn(
                    'rounded-lg border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900',
                    className,
                )}
            >
                <h3 className="mb-6 text-lg font-semibold text-gray-900 dark:text-white">
                    Recent Activity
                </h3>
                <div className="py-8 text-center">
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        No recent activity
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div
            className={cn(
                'rounded-lg border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900',
                className,
            )}
        >
            <div className="mb-6 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Recent Activity
                </h3>
                <button className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300">
                    View all
                </button>
            </div>
            <div className="space-y-4">
                {activities.map((activity) => {
                    const activityIconName =
                        iconMap[activity.icon] || 'analytics';

                    return (
                        <div
                            key={activity.id}
                            className="flex items-center gap-4"
                        >
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gray-50 dark:bg-gray-800">
                                <span className="material-symbols-outlined text-gray-600 dark:text-gray-400">
                                    {activityIconName}
                                </span>
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-sm font-medium text-gray-900 dark:text-white">
                                    {activity.description}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                    {activity.timestamp}
                                </p>
                            </div>
                            {activity.amount && (
                                <div className="text-sm font-medium text-gray-900 dark:text-white">
                                    {activity.amount}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

interface SessionStatsProps {
    className?: string;
    watchlistCount?: number;
}

export function SessionStats({
    className,
    watchlistCount = 0,
}: SessionStatsProps) {
    return (
        <div
            className={cn(
                'rounded-lg border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900',
                className,
            )}
        >
            <h3 className="mb-6 text-lg font-semibold text-gray-900 dark:text-white">
                Quick Stats
            </h3>

            <div className="space-y-6">
                {/* Watchlist Items */}
                <div>
                    <div className="mb-2 flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                            Watchlist Items
                        </span>
                        <span className="text-sm font-semibold text-gray-900 dark:text-white">
                            {watchlistCount}
                        </span>
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                        Stocks you're tracking
                    </div>
                </div>
            </div>
        </div>
    );
}

interface FavoriteInstrumentsProps {
    className?: string;
    stocks?: Array<{
        symbol: string;
        name: string;
        price: string;
        change: string;
        trend: 'up' | 'down';
    }>;
}

export function FavoriteInstruments({
    className,
    stocks,
}: FavoriteInstrumentsProps) {
    if (!stocks || stocks.length === 0) {
        return (
            <div
                className={cn(
                    'rounded-lg border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900',
                    className,
                )}
            >
                <h3 className="mb-6 text-lg font-semibold text-gray-900 dark:text-white">
                    Quick Access
                </h3>
                <div className="py-8 text-center">
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        No stocks in watchlist
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div
            className={cn(
                'rounded-lg border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900',
                className,
            )}
        >
            <div className="mb-6 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Quick Access
                </h3>
                <button className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300">
                    Manage
                </button>
            </div>
            <div className="space-y-3">
                {stocks.map((stock) => (
                    <div
                        key={stock.symbol}
                        className="flex cursor-pointer items-center justify-between rounded-lg p-3 hover:bg-gray-50 dark:hover:bg-gray-800"
                    >
                        <div className="flex items-center gap-3">
                            <div className="flex size-8 items-center justify-center rounded bg-gray-100 dark:bg-gray-700">
                                <span className="text-xs font-bold text-gray-600 dark:text-gray-300">
                                    {stock.symbol.charAt(0)}
                                </span>
                            </div>
                            <div>
                                <div className="text-sm font-medium text-gray-900 dark:text-white">
                                    {stock.symbol}
                                </div>
                                <div className="max-w-20 truncate text-xs text-gray-500 dark:text-gray-400">
                                    {stock.name}
                                </div>
                            </div>
                        </div>
                        <div className="text-right">
                            <div className="text-sm font-medium text-gray-900 dark:text-white">
                                {stock.price}
                            </div>
                            <div
                                className={cn(
                                    'text-xs font-medium',
                                    stock.trend === 'up'
                                        ? 'text-green-600 dark:text-green-400'
                                        : 'text-red-600 dark:text-red-400',
                                )}
                            >
                                {stock.change}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
