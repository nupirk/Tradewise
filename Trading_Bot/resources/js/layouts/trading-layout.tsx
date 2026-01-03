import {
    NotificationsDropdown,
    SettingsDropdown,
} from '@/components/trading/header-dropdowns';
import { ToastContainer } from '@/components/ui/toast';
import {
    NotificationProvider,
    useNotifications,
} from '@/contexts/notification-context';
import { cn } from '@/lib/utils';
import { type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { ReactNode, useState } from 'react';

interface TradingLayoutProps {
    children: ReactNode;
    title?: string;
}

interface NavItem {
    name: string;
    href: string;
    icon: string;
}

const defaultNavigation: NavItem[] = [
    { name: 'Dashboard', href: '/trading', icon: 'dashboard' },
    { name: 'Portfolio', href: '/trading/portfolio', icon: 'work' },
    { name: 'Trade', href: '/trading/trade', icon: 'trending_up' },
    {
        name: 'Bot Management',
        href: '/trading/bot-management',
        icon: 'smart_toy',
    },
    { name: 'Watchlist', href: '/trading/watchlist', icon: 'star' },
    { name: 'Journal', href: '/trading/journal', icon: 'book' },
    { name: 'Research', href: '/trading/research', icon: 'search' },
    { name: 'Backtesting', href: '/trading/backtest', icon: 'science' },
    { name: 'Chat', href: '/trading/chat', icon: 'chat' },
];

function TradingLayoutContent({
    children,
    title = 'TradeWise',
}: TradingLayoutProps) {
    const [chatInput, setChatInput] = useState('');
    const { url, props } = usePage<SharedData>();
    const { auth, navigation = defaultNavigation, marketStatus } = props;
    const { toasts, removeToast } = useNotifications();

    const isActiveRoute = (href: string) => {
        if (href === '/trading') {
            return url === '/trading' || url === '/trading/';
        }
        return url.startsWith(href);
    };

    // Debug: Log current URL and active states
    console.log('Current URL:', url);
    navigation.forEach((item) => {
        console.log(`${item.name}: ${isActiveRoute(item.href)}`);
    });

    const handleChatSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (chatInput.trim()) {
            // TODO: Implement chat functionality
            console.log('Chat message:', chatInput);
            setChatInput('');
        }
    };

    return (
        <div className="bg-background-light dark:bg-background-dark flex h-screen overflow-hidden">
            <Head title={title} />

            {/* Sidebar */}
            <aside className="bg-background-light dark:bg-background-dark flex w-64 shrink-0 flex-col overflow-y-auto border-r border-gray-200 dark:border-gray-800">
                {/* Logo */}
                <div className="p-6">
                    <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                        TradeWise
                    </h1>
                </div>

                {/* Navigation */}
                <nav className="flex-1 space-y-2 px-4">
                    {navigation.map((item) => (
                        <Link
                            key={item.name}
                            href={item.href}
                            className={cn(
                                'flex items-center gap-3 rounded-lg px-4 py-2 font-medium transition-colors',
                                isActiveRoute(item.href)
                                    ? 'border border-blue-700 bg-blue-600 text-white shadow-sm'
                                    : 'text-gray-700 hover:bg-blue-50 hover:text-blue-600 dark:text-gray-300 dark:hover:bg-blue-900/20 dark:hover:text-blue-400',
                            )}
                        >
                            <span className="material-symbols-outlined">
                                {item.icon}
                            </span>
                            <span>{item.name}</span>
                        </Link>
                    ))}
                </nav>

                {/* User Profile & Settings */}
                <div className="border-t border-gray-200 p-4 dark:border-gray-800">
                    <div className="mb-4">
                        <div className="flex items-center gap-3 rounded-lg bg-gray-50 p-3 dark:bg-gray-800">
                            <div className="flex size-10 items-center justify-center rounded-full bg-blue-600">
                                <span className="material-symbols-outlined text-white">
                                    person
                                </span>
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-gray-900 dark:text-white">
                                    {auth.user?.name || 'User'}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                    {auth.user?.email || 'Premium Account'}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Link
                            href="/settings/profile"
                            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-gray-700 transition-colors hover:bg-blue-50 hover:text-blue-600 dark:text-gray-300 dark:hover:bg-blue-900/20 dark:hover:text-blue-400"
                        >
                            <span className="material-symbols-outlined text-sm">
                                person
                            </span>
                            <span>Profile</span>
                        </Link>
                        <Link
                            href="/settings/password"
                            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-gray-700 transition-colors hover:bg-blue-50 hover:text-blue-600 dark:text-gray-300 dark:hover:bg-blue-900/20 dark:hover:text-blue-400"
                        >
                            <span className="material-symbols-outlined text-sm">
                                lock
                            </span>
                            <span>Security</span>
                        </Link>
                        <Link
                            href="/settings/appearance"
                            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-gray-700 transition-colors hover:bg-blue-50 hover:text-blue-600 dark:text-gray-300 dark:hover:bg-blue-900/20 dark:hover:text-blue-400"
                        >
                            <span className="material-symbols-outlined text-sm">
                                palette
                            </span>
                            <span>Appearance</span>
                        </Link>
                        <Link
                            href="/logout"
                            method="post"
                            as="button"
                            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                        >
                            <span className="material-symbols-outlined text-sm">
                                logout
                            </span>
                            <span>Logout</span>
                        </Link>
                    </div>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex flex-1 flex-col overflow-y-auto">
                {/* Header Bar */}
                <header className="sticky top-0 z-10 border-b border-gray-200 bg-white/80 p-4 backdrop-blur-sm dark:border-gray-800 dark:bg-gray-900/80">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className="text-sm text-gray-500 dark:text-gray-400">
                                {new Date().toLocaleDateString('en-US', {
                                    weekday: 'long',
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric',
                                })}
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            {/* Market Status */}
                            {marketStatus && (
                                <div className="flex items-center gap-2 text-sm">
                                    <div
                                        className={cn(
                                            'size-2 rounded-full',
                                            marketStatus.is_open
                                                ? 'bg-green-500'
                                                : 'bg-gray-400',
                                        )}
                                    ></div>
                                    <span className="text-gray-600 dark:text-gray-400">
                                        {marketStatus.status}
                                    </span>
                                </div>
                            )}

                            {/* Notifications */}
                            <NotificationsDropdown />

                            {/* Settings Quick Access */}
                            <SettingsDropdown />
                        </div>
                    </div>
                </header>

                {/* Page Content */}
                <div className="flex-1">{children}</div>

                {/* AI Chat Bar */}
                <div className="bg-background-light/80 dark:bg-background-dark/80 sticky bottom-0 mt-auto border-t border-gray-200 p-4 backdrop-blur-sm dark:border-gray-800">
                    <div className="mx-auto max-w-4xl">
                        <form
                            onSubmit={handleChatSubmit}
                            className="flex items-center gap-4"
                        >
                            <div className="flex aspect-square size-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-blue-600 bg-cover bg-center bg-no-repeat">
                                <span className="material-symbols-outlined text-lg text-white">
                                    smart_toy
                                </span>
                            </div>
                            <input
                                type="text"
                                value={chatInput}
                                onChange={(e) => setChatInput(e.target.value)}
                                className="form-input w-full rounded-lg border-gray-300 bg-gray-100 placeholder-gray-400 focus:border-primary focus:ring-primary dark:border-gray-700 dark:bg-gray-900/50 dark:placeholder-gray-500"
                                placeholder="Ask AI for insights..."
                            />
                            <button
                                type="submit"
                                className="shrink-0 rounded-lg bg-primary p-2 text-white transition-colors hover:bg-primary/90"
                            >
                                <span className="material-symbols-outlined">
                                    send
                                </span>
                            </button>
                        </form>
                    </div>
                </div>
            </main>

            {/* Toast Notifications */}
            <ToastContainer toasts={toasts} onDismiss={removeToast} />
        </div>
    );
}

// Main wrapper component with notification provider
export default function TradingLayout(props: TradingLayoutProps) {
    return (
        <NotificationProvider>
            <TradingLayoutContent {...props} />
        </NotificationProvider>
    );
}
