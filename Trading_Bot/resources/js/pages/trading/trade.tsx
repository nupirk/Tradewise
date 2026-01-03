import { router } from '@inertiajs/react';
import { useEffect } from 'react';

export default function Trade() {
    useEffect(() => {
        // Redirect to the new comprehensive trading interface
        router.visit('/trading/trade');
    }, []);

    return (
        <div className="flex min-h-screen items-center justify-center">
            <div className="text-center">
                <div className="mx-auto h-12 w-12 animate-spin rounded-full border-b-2 border-blue-600"></div>
                <p className="mt-4 text-gray-600">
                    Redirecting to trading interface...
                </p>
            </div>
        </div>
    );
}
