import { cn } from '@/lib/utils';
import { useEffect, useState } from 'react';

export interface Toast {
    id: string;
    type: 'success' | 'error' | 'warning' | 'info';
    title: string;
    message?: string;
    duration?: number;
    persistent?: boolean;
}

interface ToastItemProps {
    toast: Toast;
    onDismiss: (id: string) => void;
}

export function ToastItem({ toast, onDismiss }: ToastItemProps) {
    const [isVisible, setIsVisible] = useState(false);
    const [isLeaving, setIsLeaving] = useState(false);

    useEffect(() => {
        // Trigger entrance animation
        const timer = setTimeout(() => setIsVisible(true), 10);
        return () => clearTimeout(timer);
    }, []);

    useEffect(() => {
        if (!toast.persistent && toast.duration !== 0) {
            const duration = toast.duration || 5000;
            const timer = setTimeout(() => {
                handleDismiss();
            }, duration);

            return () => clearTimeout(timer);
        }
    }, [toast.persistent, toast.duration]);

    const handleDismiss = () => {
        setIsLeaving(true);
        setTimeout(() => {
            onDismiss(toast.id);
        }, 300);
    };

    const getToastStyles = () => {
        switch (toast.type) {
            case 'success':
                return {
                    container:
                        'bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800',
                    icon: 'text-green-600 dark:text-green-400',
                    iconName: 'check_circle',
                    title: 'text-green-800 dark:text-green-300',
                    message: 'text-green-700 dark:text-green-400',
                    button: 'text-green-500 hover:text-green-600 dark:text-green-400 dark:hover:text-green-300',
                };
            case 'error':
                return {
                    container:
                        'bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800',
                    icon: 'text-red-600 dark:text-red-400',
                    iconName: 'error',
                    title: 'text-red-800 dark:text-red-300',
                    message: 'text-red-700 dark:text-red-400',
                    button: 'text-red-500 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300',
                };
            case 'warning':
                return {
                    container:
                        'bg-yellow-50 border-yellow-200 dark:bg-yellow-900/20 dark:border-yellow-800',
                    icon: 'text-yellow-600 dark:text-yellow-400',
                    iconName: 'warning',
                    title: 'text-yellow-800 dark:text-yellow-300',
                    message: 'text-yellow-700 dark:text-yellow-400',
                    button: 'text-yellow-500 hover:text-yellow-600 dark:text-yellow-400 dark:hover:text-yellow-300',
                };
            case 'info':
            default:
                return {
                    container:
                        'bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800',
                    icon: 'text-blue-600 dark:text-blue-400',
                    iconName: 'info',
                    title: 'text-blue-800 dark:text-blue-300',
                    message: 'text-blue-700 dark:text-blue-400',
                    button: 'text-blue-500 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300',
                };
        }
    };

    const styles = getToastStyles();

    return (
        <div
            className={cn(
                'transform transition-all duration-300 ease-in-out',
                'pointer-events-auto w-full max-w-sm rounded-lg shadow-lg',
                'border border-solid',
                styles.container,
                isVisible && !isLeaving
                    ? 'translate-x-0 opacity-100'
                    : 'translate-x-full opacity-0',
            )}
        >
            <div className="p-4">
                <div className="flex items-start">
                    <div className="flex-shrink-0">
                        <span
                            className={cn(
                                'material-symbols-outlined text-xl',
                                styles.icon,
                            )}
                        >
                            {styles.iconName}
                        </span>
                    </div>
                    <div className="ml-3 w-0 flex-1">
                        <p className={cn('text-sm font-medium', styles.title)}>
                            {toast.title}
                        </p>
                        {toast.message && (
                            <p className={cn('mt-1 text-sm', styles.message)}>
                                {toast.message}
                            </p>
                        )}
                    </div>
                    <div className="ml-4 flex flex-shrink-0">
                        <button
                            className={cn(
                                'inline-flex rounded-md focus:ring-2 focus:ring-offset-2 focus:outline-none',
                                styles.button,
                            )}
                            onClick={handleDismiss}
                        >
                            <span className="sr-only">Close</span>
                            <span className="material-symbols-outlined text-lg">
                                close
                            </span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

interface ToastContainerProps {
    toasts: Toast[];
    onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
    return (
        <div
            aria-live="assertive"
            className="pointer-events-none fixed inset-0 z-50 flex items-end px-4 py-6 sm:items-start sm:p-6"
        >
            <div className="flex w-full flex-col items-center space-y-4 sm:items-end">
                {toasts.map((toast) => (
                    <ToastItem
                        key={toast.id}
                        toast={toast}
                        onDismiss={onDismiss}
                    />
                ))}
            </div>
        </div>
    );
}
