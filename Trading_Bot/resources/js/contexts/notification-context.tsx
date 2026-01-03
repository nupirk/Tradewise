import { Toast } from '@/components/ui/toast';
import {
    createContext,
    ReactNode,
    useCallback,
    useContext,
    useState,
} from 'react';

interface NotificationContextType {
    toasts: Toast[];
    addToast: (toast: Omit<Toast, 'id'>) => void;
    removeToast: (id: string) => void;
    clearAllToasts: () => void;
    // Convenience methods
    showSuccess: (title: string, message?: string, duration?: number) => void;
    showError: (title: string, message?: string, persistent?: boolean) => void;
    showWarning: (title: string, message?: string, duration?: number) => void;
    showInfo: (title: string, message?: string, duration?: number) => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(
    undefined,
);

export function useNotifications() {
    const context = useContext(NotificationContext);
    if (context === undefined) {
        throw new Error(
            'useNotifications must be used within a NotificationProvider',
        );
    }
    return context;
}

interface NotificationProviderProps {
    children: ReactNode;
}

export function NotificationProvider({ children }: NotificationProviderProps) {
    const [toasts, setToasts] = useState<Toast[]>([]);

    const addToast = useCallback((toast: Omit<Toast, 'id'>) => {
        const id = Math.random().toString(36).substr(2, 9);
        const newToast: Toast = {
            id,
            duration: 5000, // Default duration
            ...toast,
        };

        setToasts((prev) => [...prev, newToast]);
    }, []);

    const removeToast = useCallback((id: string) => {
        setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, []);

    const clearAllToasts = useCallback(() => {
        setToasts([]);
    }, []);

    // Convenience methods for different toast types
    const showSuccess = useCallback(
        (title: string, message?: string, duration = 4000) => {
            addToast({ type: 'success', title, message, duration });
        },
        [addToast],
    );

    const showError = useCallback(
        (title: string, message?: string, persistent = false) => {
            addToast({
                type: 'error',
                title,
                message,
                persistent,
                duration: persistent ? 0 : 7000, // Longer duration for errors
            });
        },
        [addToast],
    );

    const showWarning = useCallback(
        (title: string, message?: string, duration = 6000) => {
            addToast({ type: 'warning', title, message, duration });
        },
        [addToast],
    );

    const showInfo = useCallback(
        (title: string, message?: string, duration = 5000) => {
            addToast({ type: 'info', title, message, duration });
        },
        [addToast],
    );

    const value: NotificationContextType = {
        toasts,
        addToast,
        removeToast,
        clearAllToasts,
        showSuccess,
        showError,
        showWarning,
        showInfo,
    };

    return (
        <NotificationContext.Provider value={value}>
            {children}
        </NotificationContext.Provider>
    );
}
