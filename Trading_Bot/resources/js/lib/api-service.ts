import { router } from '@inertiajs/react';
import axios, { AxiosError, AxiosResponse } from 'axios';

// Configure axios defaults for Laravel session authentication
axios.defaults.withCredentials = true;
axios.defaults.headers.common['Accept'] = 'application/json';
axios.defaults.headers.common['Content-Type'] = 'application/json';
axios.defaults.headers.common['X-Requested-With'] = 'XMLHttpRequest';

// Get CSRF token if available
const csrfToken = document
    .querySelector('meta[name="csrf-token"]')
    ?.getAttribute('content');
if (csrfToken) {
    axios.defaults.headers.common['X-CSRF-TOKEN'] = csrfToken;
}

// Types for our API responses
interface ApiResponse<T = any> {
    success: boolean;
    data?: T;
    message?: string;
    errors?: Record<string, string[]>;
}

interface UseApiOptions {
    showSuccess?: boolean;
    showError?: boolean;
    successMessage?: string;
    errorMessage?: string;
    onSuccess?: (data: any) => void;
    onError?: (error: any) => void;
}

// Function to show notifications - this will be passed in from components
type NotificationFunction = {
    showSuccess: (title: string, message?: string) => void;
    showError: (title: string, message?: string, persistent?: boolean) => void;
    showWarning: (title: string, message?: string) => void;
    showInfo: (title: string, message?: string) => void;
};

export class ApiService {
    private notifications: NotificationFunction | null = null;

    setNotifications(notifications: NotificationFunction) {
        this.notifications = notifications;
    }

    private handleApiError(error: AxiosError, customMessage?: string) {
        console.error('API Error:', error);

        if (!this.notifications) {
            console.warn('Notifications not available for error handling');
            return;
        }

        let title = 'Request Failed';
        let message = customMessage || 'An unexpected error occurred';
        let persistent = false;

        if (error.response) {
            const status = error.response.status;
            const data = error.response.data as any;

            switch (status) {
                case 400:
                    title = 'Bad Request';
                    message = data?.message || 'Invalid request data';
                    break;
                case 401:
                    title = 'Authentication Required';
                    message = 'Please log in to continue';
                    persistent = true;
                    // Redirect to login after a delay
                    setTimeout(() => {
                        router.visit('/login');
                    }, 2000);
                    break;
                case 403:
                    title = 'Access Denied';
                    message =
                        "You don't have permission to perform this action";
                    break;
                case 404:
                    title = 'Not Found';
                    message = 'The requested resource was not found';
                    break;
                case 422:
                    title = 'Validation Error';
                    if (data?.errors) {
                        const firstError = Object.values(
                            data.errors,
                        )[0] as string[];
                        message = firstError[0] || 'Please check your input';
                    } else {
                        message = data?.message || 'Please check your input';
                    }
                    break;
                case 429:
                    title = 'Too Many Requests';
                    message = 'Please wait a moment before trying again';
                    break;
                case 500:
                    title = 'Server Error';
                    message =
                        'Something went wrong on our end. Please try again later';
                    persistent = true;
                    break;
                case 503:
                    title = 'Service Unavailable';
                    message =
                        'The service is temporarily unavailable. Please try again later';
                    persistent = true;
                    break;
                default:
                    title = `Error ${status}`;
                    message = data?.message || 'An unexpected error occurred';
            }
        } else if (error.request) {
            title = 'Network Error';
            message = 'Please check your internet connection';
            persistent = true;
        }

        this.notifications.showError(title, message, persistent);
    }

    private handleApiSuccess(response: AxiosResponse, options: UseApiOptions) {
        if (options.showSuccess && this.notifications) {
            const message =
                options.successMessage ||
                (response.data as ApiResponse)?.message ||
                'Operation completed successfully';
            this.notifications.showSuccess('Success', message);
        }

        if (options.onSuccess) {
            options.onSuccess(response.data);
        }
    }

    async get<T = any>(
        url: string,
        options: UseApiOptions = {},
    ): Promise<T | null> {
        try {
            const response = await axios.get<ApiResponse<T>>(url);
            this.handleApiSuccess(response, options);
            return (response.data.data || response.data) as T;
        } catch (error) {
            this.handleApiError(error as AxiosError, options.errorMessage);
            if (options.onError) {
                options.onError(error);
            }
            return null;
        }
    }

    async post<T = any>(
        url: string,
        data?: any,
        options: UseApiOptions = {},
    ): Promise<T | null> {
        try {
            const response = await axios.post<ApiResponse<T>>(url, data);
            this.handleApiSuccess(response, options);
            return (response.data.data || response.data) as T;
        } catch (error) {
            this.handleApiError(error as AxiosError, options.errorMessage);
            if (options.onError) {
                options.onError(error);
            }
            return null;
        }
    }

    async put<T = any>(
        url: string,
        data?: any,
        options: UseApiOptions = {},
    ): Promise<T | null> {
        try {
            const response = await axios.put<ApiResponse<T>>(url, data);
            this.handleApiSuccess(response, options);
            return (response.data.data || response.data) as T;
        } catch (error) {
            this.handleApiError(error as AxiosError, options.errorMessage);
            if (options.onError) {
                options.onError(error);
            }
            return null;
        }
    }

    async delete<T = any>(
        url: string,
        options: UseApiOptions = {},
    ): Promise<T | null> {
        try {
            const response = await axios.delete<ApiResponse<T>>(url);
            this.handleApiSuccess(response, options);
            return (response.data.data || response.data) as T;
        } catch (error) {
            this.handleApiError(error as AxiosError, options.errorMessage);
            if (options.onError) {
                options.onError(error);
            }
            return null;
        }
    }
}

// Export a singleton instance
export const apiService = new ApiService();

// Hook to use the API service with notifications
export function useApi() {
    return apiService;
}
