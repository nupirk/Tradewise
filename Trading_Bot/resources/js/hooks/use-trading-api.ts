import { useNotifications } from '@/contexts/notification-context';
import { apiService } from '@/lib/api-service';
import { useEffect } from 'react';

/**
 * Hook that provides API service with automatic notification integration
 */
export function useApiWithNotifications() {
    const notifications = useNotifications();

    useEffect(() => {
        // Set up the notifications for the API service
        apiService.setNotifications(notifications);
    }, [notifications]);

    return apiService;
}

/**
 * Hook for trading-specific API calls with built-in error handling
 */
export function useTradingApi() {
    const api = useApiWithNotifications();

    // NOTE: Credentials are now stored client-side in localStorage
    // These methods work with localStorage instead of backend database

    // Client-side credential management methods are handled by CredentialManager
    // No backend API calls needed for credential CRUD operations

    const getBotSessions = () => {
        return api.get('/api/trading/sessions', {
            errorMessage: 'Failed to load bot sessions',
        });
    };

    const createBotSession = (sessionData: any) => {
        return api.post('/api/trading/sessions', sessionData, {
            showSuccess: true,
            successMessage: 'Bot session started successfully',
            errorMessage: 'Failed to start bot session',
        });
    };

    const getTradeOrders = () => {
        return api.get('/api/trading/orders', {
            errorMessage: 'Failed to load trade orders',
        });
    };

    const getServiceStatus = () => {
        return api.get('/api/trading/status', {
            errorMessage: 'Failed to check service status',
        });
    };

    const controlBot = (sessionId: string, action: string) => {
        return api.post(
            `/api/trading/sessions/${sessionId}/control`,
            { action },
            {
                showSuccess: true,
                successMessage: `Bot ${action} successfully`,
                errorMessage: `Failed to ${action} bot`,
            },
        );
    };

    const executeTrade = (sessionId: string, tradeData: any) => {
        return api.post(`/api/trading/sessions/${sessionId}/trade`, tradeData, {
            showSuccess: true,
            successMessage: 'Trade executed successfully',
            errorMessage: 'Failed to execute trade',
        });
    };

    const deleteSession = (sessionId: string) => {
        return api.delete(`/api/trading/sessions/${sessionId}`, {
            showSuccess: true,
            successMessage: 'Session deleted successfully',
            errorMessage: 'Failed to delete session',
        });
    };

    return {
        api,
        // Deprecated: Trading accounts removed
        // getTradingAccounts,
        // createTradingAccount,
        // deleteTradingAccount,
        getBotSessions,
        createBotSession,
        getTradeOrders,
        getServiceStatus,
        controlBot,
        executeTrade,
        deleteSession,
    };
}
