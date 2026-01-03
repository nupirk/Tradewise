import { PlaceholderPattern } from '@/components/ui/placeholder-pattern';
import TradingLayout from '@/layouts/trading-layout';
import { SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';

interface DashboardStats {
    portfolio_value: number;
    total_trades: number;
    time_active: string;
    watchlist_count: number;
}

interface DashboardProps extends SharedData {
    stats: DashboardStats;
}

export default function Dashboard() {
    const { stats } = usePage<DashboardProps>().props;

    // Format currency for display
    const formatCurrency = (value: number): string => {
        return new Intl.NumberFormat('en-NP', {
            style: 'currency',
            currency: 'NPR',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
        }).format(value);
    };

    return (
        <TradingLayout title="Main Dashboard - TradeWise">
            <Head title="Dashboard" />
            <div className="flex h-full flex-1 flex-col gap-4 overflow-x-auto rounded-xl p-4">
                {/* Quick Access to Trading Platform */}
                <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2">
                    <Link
                        href="/trading"
                        className="group rounded-lg border border-gray-200 bg-gradient-to-br from-blue-50 to-blue-100 p-6 hover:shadow-md dark:border-gray-800 dark:from-blue-900/20 dark:to-blue-800/20"
                    >
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                                    Launch Trading Platform
                                </h3>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                    Access your portfolio and execute trades
                                </p>
                            </div>
                            <span className="material-symbols-outlined text-2xl text-blue-600 transition-transform group-hover:scale-110 dark:text-blue-400">
                                trending_up
                            </span>
                        </div>
                    </Link>

                    <Link
                        href="/settings"
                        className="group rounded-lg border border-gray-200 bg-gradient-to-br from-gray-50 to-gray-100 p-6 hover:shadow-md dark:border-gray-800 dark:from-gray-900/20 dark:to-gray-800/20"
                    >
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                                    Account Settings
                                </h3>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                    Manage your profile and preferences
                                </p>
                            </div>
                            <span className="material-symbols-outlined text-2xl text-gray-600 transition-transform group-hover:scale-110 dark:text-gray-400">
                                settings
                            </span>
                        </div>
                    </Link>
                </div>

                {/* Usage Overview */}
                <div className="mb-6">
                    <h3 className="mb-4 text-xl font-bold text-gray-900 dark:text-white">
                        Your Trading Activity
                    </h3>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                            <div className="flex items-center gap-3">
                                <div className="flex size-10 items-center justify-center rounded-full bg-green-50 dark:bg-green-900/20">
                                    <span className="material-symbols-outlined text-green-600 dark:text-green-400">
                                        account_balance_wallet
                                    </span>
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                                        Portfolio Value
                                    </p>
                                    <p className="text-xl font-bold text-gray-900 dark:text-white">
                                        {formatCurrency(stats.portfolio_value)}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                            <div className="flex items-center gap-3">
                                <div className="flex size-10 items-center justify-center rounded-full bg-blue-50 dark:bg-blue-900/20">
                                    <span className="material-symbols-outlined text-blue-600 dark:text-blue-400">
                                        trending_up
                                    </span>
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                                        Total Trades
                                    </p>
                                    <p className="text-xl font-bold text-gray-900 dark:text-white">
                                        {stats.total_trades}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                            <div className="flex items-center gap-3">
                                <div className="flex size-10 items-center justify-center rounded-full bg-purple-50 dark:bg-purple-900/20">
                                    <span className="material-symbols-outlined text-purple-600 dark:text-purple-400">
                                        timer
                                    </span>
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                                        Time Active
                                    </p>
                                    <p className="text-xl font-bold text-gray-900 dark:text-white">
                                        {stats.time_active}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                            <div className="flex items-center gap-3">
                                <div className="flex size-10 items-center justify-center rounded-full bg-yellow-50 dark:bg-yellow-900/20">
                                    <span className="material-symbols-outlined text-yellow-600 dark:text-yellow-400">
                                        star
                                    </span>
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                                        Watchlist
                                    </p>
                                    <p className="text-xl font-bold text-gray-900 dark:text-white">
                                        {stats.watchlist_count} items
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid auto-rows-min gap-4 md:grid-cols-3">
                    <div className="relative aspect-video overflow-hidden rounded-xl border border-sidebar-border/70 dark:border-sidebar-border">
                        <PlaceholderPattern className="absolute inset-0 size-full stroke-neutral-900/20 dark:stroke-neutral-100/20" />
                    </div>
                    <div className="relative aspect-video overflow-hidden rounded-xl border border-sidebar-border/70 dark:border-sidebar-border">
                        <PlaceholderPattern className="absolute inset-0 size-full stroke-neutral-900/20 dark:stroke-neutral-100/20" />
                    </div>
                    <div className="relative aspect-video overflow-hidden rounded-xl border border-sidebar-border/70 dark:border-sidebar-border">
                        <PlaceholderPattern className="absolute inset-0 size-full stroke-neutral-900/20 dark:stroke-neutral-100/20" />
                    </div>
                </div>
                <div className="relative min-h-[100vh] flex-1 overflow-hidden rounded-xl border border-sidebar-border/70 md:min-h-min dark:border-sidebar-border">
                    <PlaceholderPattern className="absolute inset-0 size-full stroke-neutral-900/20 dark:stroke-neutral-100/20" />
                </div>
            </div>
        </TradingLayout>
    );
}
