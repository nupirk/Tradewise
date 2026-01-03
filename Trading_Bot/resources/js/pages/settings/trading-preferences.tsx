import TradingLayout from '@/layouts/trading-layout';
import { cn } from '@/lib/utils';
import { Head } from '@inertiajs/react';
import { useState } from 'react';

interface TradingPreferencesProps {
    preferences?: {
        defaultOrderType: 'market' | 'limit' | 'stop';
        riskTolerance: 'conservative' | 'moderate' | 'aggressive';
        autoInvest: boolean;
        notifications: {
            priceAlerts: boolean;
            orderFills: boolean;
            marketNews: boolean;
            aiInsights: boolean;
        };
        tradingLimits: {
            dailyLimit: string;
            monthlyLimit: string;
            enableLimits: boolean;
        };
    };
}

export default function TradingPreferences({
    preferences,
}: TradingPreferencesProps) {
    const [settings, setSettings] = useState(
        preferences || {
            defaultOrderType: 'market' as const,
            riskTolerance: 'moderate' as const,
            autoInvest: false,
            notifications: {
                priceAlerts: true,
                orderFills: true,
                marketNews: false,
                aiInsights: true,
            },
            tradingLimits: {
                dailyLimit: '10000',
                monthlyLimit: '50000',
                enableLimits: true,
            },
        },
    );

    const handleSave = () => {
        // Handle save logic here
        console.log('Saving trading preferences:', settings);
    };

    return (
        <TradingLayout title="Trading Preferences - TradeWise">
            <Head title="Trading Preferences" />
            <div className="p-8">
                <div className="space-y-8">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                            Trading Preferences
                        </h2>
                        <p className="mt-2 text-gray-600 dark:text-gray-400">
                            Configure your trading preferences and risk
                            management settings.
                        </p>
                    </div>

                    {/* Default Order Settings */}
                    <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                        <h3 className="mb-4 text-lg font-semibold text-gray-900 dark:text-white">
                            Default Order Settings
                        </h3>
                        <div className="space-y-4">
                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                    Default Order Type
                                </label>
                                <div className="grid grid-cols-3 gap-4">
                                    {(['market', 'limit', 'stop'] as const).map(
                                        (type) => (
                                            <button
                                                key={type}
                                                onClick={() =>
                                                    setSettings({
                                                        ...settings,
                                                        defaultOrderType: type,
                                                    })
                                                }
                                                className={cn(
                                                    'rounded-lg border p-3 text-center capitalize',
                                                    settings.defaultOrderType ===
                                                        type
                                                        ? 'border-blue-600 bg-blue-50 text-blue-600 dark:border-blue-400 dark:bg-blue-900/20 dark:text-blue-400'
                                                        : 'border-gray-200 hover:border-gray-300 dark:border-gray-700 dark:hover:border-gray-600',
                                                )}
                                            >
                                                {type}
                                            </button>
                                        ),
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Risk Management */}
                    <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                        <h3 className="mb-4 text-lg font-semibold text-gray-900 dark:text-white">
                            Risk Management
                        </h3>
                        <div className="space-y-6">
                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                    Risk Tolerance
                                </label>
                                <div className="grid grid-cols-3 gap-4">
                                    {(
                                        [
                                            'conservative',
                                            'moderate',
                                            'aggressive',
                                        ] as const
                                    ).map((risk) => (
                                        <button
                                            key={risk}
                                            onClick={() =>
                                                setSettings({
                                                    ...settings,
                                                    riskTolerance: risk,
                                                })
                                            }
                                            className={cn(
                                                'rounded-lg border p-4 text-center',
                                                settings.riskTolerance === risk
                                                    ? 'border-blue-600 bg-blue-50 text-blue-600 dark:border-blue-400 dark:bg-blue-900/20 dark:text-blue-400'
                                                    : 'border-gray-200 hover:border-gray-300 dark:border-gray-700 dark:hover:border-gray-600',
                                            )}
                                        >
                                            <div className="font-medium capitalize">
                                                {risk}
                                            </div>
                                            <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                                {risk === 'conservative' &&
                                                    'Low risk, stable returns'}
                                                {risk === 'moderate' &&
                                                    'Balanced risk and return'}
                                                {risk === 'aggressive' &&
                                                    'High risk, high return'}
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="flex items-center justify-between rounded-lg bg-gray-50 p-4 dark:bg-gray-800">
                                <div>
                                    <div className="font-medium text-gray-900 dark:text-white">
                                        Enable Trading Limits
                                    </div>
                                    <div className="text-sm text-gray-500 dark:text-gray-400">
                                        Set daily and monthly trading limits for
                                        risk management
                                    </div>
                                </div>
                                <button
                                    onClick={() =>
                                        setSettings({
                                            ...settings,
                                            tradingLimits: {
                                                ...settings.tradingLimits,
                                                enableLimits:
                                                    !settings.tradingLimits
                                                        .enableLimits,
                                            },
                                        })
                                    }
                                    className={cn(
                                        'relative inline-flex h-6 w-11 items-center rounded-full transition-colors',
                                        settings.tradingLimits.enableLimits
                                            ? 'bg-blue-600'
                                            : 'bg-gray-200 dark:bg-gray-700',
                                    )}
                                >
                                    <span
                                        className={cn(
                                            'inline-block h-4 w-4 transform rounded-full bg-white transition-transform',
                                            settings.tradingLimits.enableLimits
                                                ? 'translate-x-6'
                                                : 'translate-x-1',
                                        )}
                                    />
                                </button>
                            </div>

                            {settings.tradingLimits.enableLimits && (
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                            Daily Limit ($)
                                        </label>
                                        <input
                                            type="number"
                                            value={
                                                settings.tradingLimits
                                                    .dailyLimit
                                            }
                                            onChange={(e) =>
                                                setSettings({
                                                    ...settings,
                                                    tradingLimits: {
                                                        ...settings.tradingLimits,
                                                        dailyLimit:
                                                            e.target.value,
                                                    },
                                                })
                                            }
                                            className="w-full rounded-lg border border-gray-300 p-3 dark:border-gray-700 dark:bg-gray-800"
                                        />
                                    </div>
                                    <div>
                                        <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                            Monthly Limit ($)
                                        </label>
                                        <input
                                            type="number"
                                            value={
                                                settings.tradingLimits
                                                    .monthlyLimit
                                            }
                                            onChange={(e) =>
                                                setSettings({
                                                    ...settings,
                                                    tradingLimits: {
                                                        ...settings.tradingLimits,
                                                        monthlyLimit:
                                                            e.target.value,
                                                    },
                                                })
                                            }
                                            className="w-full rounded-lg border border-gray-300 p-3 dark:border-gray-700 dark:bg-gray-800"
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Notifications */}
                    <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                        <h3 className="mb-4 text-lg font-semibold text-gray-900 dark:text-white">
                            Notification Preferences
                        </h3>
                        <div className="space-y-4">
                            {Object.entries(settings.notifications).map(
                                ([key, value]) => (
                                    <div
                                        key={key}
                                        className="flex items-center justify-between"
                                    >
                                        <div>
                                            <div className="font-medium text-gray-900 capitalize dark:text-white">
                                                {key
                                                    .replace(/([A-Z])/g, ' $1')
                                                    .trim()}
                                            </div>
                                            <div className="text-sm text-gray-500 dark:text-gray-400">
                                                {key === 'priceAlerts' &&
                                                    'Get notified when your watched assets hit target prices'}
                                                {key === 'orderFills' &&
                                                    'Notifications when your orders are executed'}
                                                {key === 'marketNews' &&
                                                    'Breaking news and market updates'}
                                                {key === 'aiInsights' &&
                                                    'AI-generated trading insights and recommendations'}
                                            </div>
                                        </div>
                                        <button
                                            onClick={() =>
                                                setSettings({
                                                    ...settings,
                                                    notifications: {
                                                        ...settings.notifications,
                                                        [key]: !value,
                                                    },
                                                })
                                            }
                                            className={cn(
                                                'relative inline-flex h-6 w-11 items-center rounded-full transition-colors',
                                                value
                                                    ? 'bg-blue-600'
                                                    : 'bg-gray-200 dark:bg-gray-700',
                                            )}
                                        >
                                            <span
                                                className={cn(
                                                    'inline-block h-4 w-4 transform rounded-full bg-white transition-transform',
                                                    value
                                                        ? 'translate-x-6'
                                                        : 'translate-x-1',
                                                )}
                                            />
                                        </button>
                                    </div>
                                ),
                            )}
                        </div>
                    </div>

                    {/* Save Button */}
                    <div className="flex justify-end">
                        <button
                            onClick={handleSave}
                            className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700"
                        >
                            Save Preferences
                        </button>
                    </div>
                </div>
            </div>
        </TradingLayout>
    );
}
