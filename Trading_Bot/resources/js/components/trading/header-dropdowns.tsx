import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

interface SettingsDropdownProps {
    className?: string;
}

interface SettingsItem {
    name: string;
    href: string;
    icon: string;
    description?: string;
}

const settingsItems: SettingsItem[] = [
    {
        name: 'Profile',
        href: '/settings/profile',
        icon: 'person',
        description: 'Manage your account details',
    },
    {
        name: 'Security',
        href: '/settings/password',
        icon: 'lock',
        description: 'Password and 2FA settings',
    },
    {
        name: 'Trading Preferences',
        href: '/settings/trading-preferences',
        icon: 'tune',
        description: 'Configure trading defaults',
    },
    {
        name: 'API Keys',
        href: '/settings/api-keys',
        icon: 'key',
        description: 'Manage API access',
    },
    {
        name: 'Appearance',
        href: '/settings/appearance',
        icon: 'palette',
        description: 'Theme and display options',
    },
];

export function SettingsDropdown({ className }: SettingsDropdownProps) {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target as Node)
            ) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    return (
        <div ref={dropdownRef} className={cn('relative', className)}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex size-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-300"
            >
                <span className="material-symbols-outlined text-sm">
                    settings
                </span>
            </button>

            {isOpen && (
                <div className="absolute top-full right-0 z-50 mt-2 w-80 rounded-lg border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-800">
                    <div className="p-3">
                        <h3 className="mb-3 text-sm font-semibold text-gray-900 dark:text-white">
                            Settings
                        </h3>
                        <div className="space-y-1">
                            {settingsItems.map((item) => (
                                <Link
                                    key={item.name}
                                    href={item.href}
                                    onClick={() => setIsOpen(false)}
                                    className="flex items-start gap-3 rounded-lg p-3 hover:bg-gray-50 dark:hover:bg-gray-700"
                                >
                                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gray-100 dark:bg-gray-600">
                                        <span className="material-symbols-outlined text-sm text-gray-600 dark:text-gray-300">
                                            {item.icon}
                                        </span>
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                                            {item.name}
                                        </div>
                                        {item.description && (
                                            <div className="text-xs text-gray-500 dark:text-gray-400">
                                                {item.description}
                                            </div>
                                        )}
                                    </div>
                                </Link>
                            ))}
                        </div>

                        <div className="mt-3 border-t border-gray-200 pt-3 dark:border-gray-600">
                            <Link
                                href="/logout"
                                method="post"
                                as="button"
                                onClick={() => setIsOpen(false)}
                                className="flex w-full items-center gap-3 rounded-lg p-3 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                            >
                                <span className="material-symbols-outlined text-sm">
                                    logout
                                </span>
                                <span className="text-sm font-medium">
                                    Logout
                                </span>
                            </Link>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

interface NotificationsDropdownProps {
    className?: string;
}

interface Notification {
    id: string;
    type: 'trade' | 'price' | 'news' | 'system';
    title: string;
    message: string;
    timestamp: string;
    read: boolean;
}

export function NotificationsDropdown({
    className,
}: NotificationsDropdownProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const unreadCount = notifications.filter((n) => !n.read).length;

    // Fetch notifications from API
    useEffect(() => {
        fetchNotifications();
    }, []);

    const fetchNotifications = async () => {
        try {
            const response = await fetch('/api/trading/notifications');
            const data = await response.json();
            setNotifications(data.notifications || []);
        } catch (error) {
            console.error('Error fetching notifications:', error);
            setNotifications([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target as Node)
            ) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const markAsRead = async (id: string) => {
        try {
            await fetch(`/api/trading/notifications/${id}/read`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
            });
            setNotifications(
                notifications.map((n) =>
                    n.id === id ? { ...n, read: true } : n,
                ),
            );
        } catch (error) {
            console.error('Error marking notification as read:', error);
        }
    };

    const getNotificationIcon = (type: Notification['type']) => {
        switch (type) {
            case 'trade':
                return 'trending_up';
            case 'price':
                return 'notifications';
            case 'news':
                return 'newspaper';
            case 'system':
                return 'info';
            default:
                return 'notifications';
        }
    };

    return (
        <div ref={dropdownRef} className={cn('relative', className)}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="relative flex size-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-300"
            >
                <span className="material-symbols-outlined text-sm">
                    notifications
                </span>
                {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </button>

            {isOpen && (
                <div className="absolute top-full right-0 z-50 mt-2 w-96 rounded-lg border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-800">
                    <div className="p-3">
                        <div className="mb-3 flex items-center justify-between">
                            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                                Notifications
                            </h3>
                            {unreadCount > 0 && (
                                <span className="text-xs text-gray-500 dark:text-gray-400">
                                    {unreadCount} unread
                                </span>
                            )}
                        </div>

                        <div className="max-h-80 space-y-2 overflow-y-auto">
                            {loading ? (
                                <div className="py-8 text-center text-gray-500 dark:text-gray-400">
                                    <span className="material-symbols-outlined mb-2 animate-spin text-2xl">
                                        refresh
                                    </span>
                                    <div className="text-sm">Loading...</div>
                                </div>
                            ) : notifications.length > 0 ? (
                                notifications.map((notification) => (
                                    <div
                                        key={notification.id}
                                        onClick={() =>
                                            markAsRead(notification.id)
                                        }
                                        className={cn(
                                            'flex cursor-pointer items-start gap-3 rounded-lg p-3',
                                            notification.read
                                                ? 'hover:bg-gray-50 dark:hover:bg-gray-700'
                                                : 'bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/20 dark:hover:bg-blue-900/30',
                                        )}
                                    >
                                        <div
                                            className={cn(
                                                'flex size-8 shrink-0 items-center justify-center rounded-lg',
                                                notification.read
                                                    ? 'bg-gray-100 dark:bg-gray-600'
                                                    : 'bg-blue-100 dark:bg-blue-800',
                                            )}
                                        >
                                            <span
                                                className={cn(
                                                    'material-symbols-outlined text-sm',
                                                    notification.read
                                                        ? 'text-gray-600 dark:text-gray-300'
                                                        : 'text-blue-600 dark:text-blue-300',
                                                )}
                                            >
                                                {getNotificationIcon(
                                                    notification.type,
                                                )}
                                            </span>
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div
                                                className={cn(
                                                    'text-sm font-medium',
                                                    notification.read
                                                        ? 'text-gray-900 dark:text-white'
                                                        : 'text-gray-900 dark:text-white',
                                                )}
                                            >
                                                {notification.title}
                                            </div>
                                            <div className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                                                {notification.message}
                                            </div>
                                            <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                                {notification.timestamp}
                                            </div>
                                        </div>
                                        {!notification.read && (
                                            <div className="mt-2 size-2 rounded-full bg-blue-500"></div>
                                        )}
                                    </div>
                                ))
                            ) : (
                                <div className="py-8 text-center text-gray-500 dark:text-gray-400">
                                    <span className="material-symbols-outlined mb-2 text-2xl">
                                        notifications_off
                                    </span>
                                    <div className="text-sm">
                                        No notifications
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
