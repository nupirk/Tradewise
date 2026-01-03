import TradingLayout from '@/layouts/trading-layout';
import { cn } from '@/lib/utils';
import { Head } from '@inertiajs/react';
import { useState } from 'react';

interface ApiKey {
    id: string;
    name: string;
    key: string;
    permissions: string[];
    createdAt: string;
    lastUsed?: string;
    status: 'active' | 'disabled';
}

interface ApiKeysProps {
    apiKeys?: ApiKey[];
}

export default function ApiKeys({ apiKeys }: ApiKeysProps) {
    const [keys, setKeys] = useState<ApiKey[]>(
        apiKeys || [
            {
                id: '1',
                name: 'Trading Bot API',
                key: 'tk_live_abcd1234...efgh5678',
                permissions: ['read', 'trade'],
                createdAt: '2024-01-15',
                lastUsed: '2 hours ago',
                status: 'active',
            },
            {
                id: '2',
                name: 'Portfolio Tracker',
                key: 'tk_live_wxyz9876...mnop5432',
                permissions: ['read'],
                createdAt: '2024-02-01',
                lastUsed: '1 day ago',
                status: 'active',
            },
        ],
    );

    const [showCreateForm, setShowCreateForm] = useState(false);
    const [newKeyName, setNewKeyName] = useState('');
    const [newKeyPermissions, setNewKeyPermissions] = useState<string[]>([
        'read',
    ]);

    const handleCreateKey = () => {
        const newKey: ApiKey = {
            id: Date.now().toString(),
            name: newKeyName,
            key: `tk_live_${Math.random().toString(36).substr(2, 20)}...`,
            permissions: newKeyPermissions,
            createdAt: new Date().toISOString().split('T')[0],
            status: 'active',
        };

        setKeys([...keys, newKey]);
        setShowCreateForm(false);
        setNewKeyName('');
        setNewKeyPermissions(['read']);
    };

    const handleToggleStatus = (keyId: string) => {
        setKeys(
            keys.map((key) =>
                key.id === keyId
                    ? {
                          ...key,
                          status:
                              key.status === 'active' ? 'disabled' : 'active',
                      }
                    : key,
            ),
        );
    };

    const handleDeleteKey = (keyId: string) => {
        setKeys(keys.filter((key) => key.id !== keyId));
    };

    const availablePermissions = [
        {
            id: 'read',
            label: 'Read Portfolio',
            description: 'View portfolio data and positions',
        },
        {
            id: 'trade',
            label: 'Execute Trades',
            description: 'Place and manage orders',
        },
        {
            id: 'withdraw',
            label: 'Withdraw Funds',
            description: 'Withdraw funds from account',
        },
    ];

    return (
        <TradingLayout title="API Keys - TradeWise">
            <Head title="API Keys" />
            <div className="p-8">
                <div className="space-y-8">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                                API Keys
                            </h2>
                            <p className="mt-2 text-gray-600 dark:text-gray-400">
                                Manage API keys for third-party applications and
                                trading bots.
                            </p>
                        </div>
                        <button
                            onClick={() => setShowCreateForm(true)}
                            className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700"
                        >
                            Create New Key
                        </button>
                    </div>

                    {/* Create Key Form */}
                    {showCreateForm && (
                        <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                            <h3 className="mb-4 text-lg font-semibold text-gray-900 dark:text-white">
                                Create New API Key
                            </h3>
                            <div className="space-y-4">
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                        Key Name
                                    </label>
                                    <input
                                        type="text"
                                        value={newKeyName}
                                        onChange={(e) =>
                                            setNewKeyName(e.target.value)
                                        }
                                        placeholder="e.g., Trading Bot, Portfolio Tracker"
                                        className="w-full rounded-lg border border-gray-300 p-3 dark:border-gray-700 dark:bg-gray-800"
                                    />
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                        Permissions
                                    </label>
                                    <div className="space-y-3">
                                        {availablePermissions.map(
                                            (permission) => (
                                                <label
                                                    key={permission.id}
                                                    className="flex items-start gap-3"
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={newKeyPermissions.includes(
                                                            permission.id,
                                                        )}
                                                        onChange={(e) => {
                                                            if (
                                                                e.target.checked
                                                            ) {
                                                                setNewKeyPermissions(
                                                                    [
                                                                        ...newKeyPermissions,
                                                                        permission.id,
                                                                    ],
                                                                );
                                                            } else {
                                                                setNewKeyPermissions(
                                                                    newKeyPermissions.filter(
                                                                        (p) =>
                                                                            p !==
                                                                            permission.id,
                                                                    ),
                                                                );
                                                            }
                                                        }}
                                                        className="mt-1 size-4 rounded border-gray-300 text-blue-600 focus:ring-blue-600"
                                                    />
                                                    <div>
                                                        <div className="font-medium text-gray-900 dark:text-white">
                                                            {permission.label}
                                                        </div>
                                                        <div className="text-sm text-gray-500 dark:text-gray-400">
                                                            {
                                                                permission.description
                                                            }
                                                        </div>
                                                    </div>
                                                </label>
                                            ),
                                        )}
                                    </div>
                                </div>

                                <div className="flex gap-3">
                                    <button
                                        onClick={handleCreateKey}
                                        disabled={
                                            !newKeyName.trim() ||
                                            newKeyPermissions.length === 0
                                        }
                                        className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:bg-gray-400"
                                    >
                                        Create Key
                                    </button>
                                    <button
                                        onClick={() => setShowCreateForm(false)}
                                        className="rounded-lg border border-gray-300 px-4 py-2 font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* API Keys List */}
                    <div className="space-y-4">
                        {keys.map((key) => (
                            <div
                                key={key.id}
                                className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900"
                            >
                                <div className="flex items-start justify-between">
                                    <div className="flex-1">
                                        <div className="mb-2 flex items-center gap-3">
                                            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                                                {key.name}
                                            </h3>
                                            <span
                                                className={cn(
                                                    'inline-flex items-center rounded-full px-2 py-1 text-xs font-medium',
                                                    key.status === 'active'
                                                        ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                                                        : 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
                                                )}
                                            >
                                                {key.status}
                                            </span>
                                        </div>

                                        <div className="mb-3 flex items-center gap-4">
                                            <div className="flex items-center gap-2 rounded bg-gray-100 px-3 py-1 font-mono text-sm dark:bg-gray-800">
                                                <span>{key.key}</span>
                                                <button className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300">
                                                    <span className="material-symbols-outlined text-sm">
                                                        content_copy
                                                    </span>
                                                </button>
                                            </div>
                                        </div>

                                        <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                                            <div>
                                                <strong>Permissions:</strong>{' '}
                                                {key.permissions.join(', ')}
                                            </div>
                                            <div>
                                                <strong>Created:</strong>{' '}
                                                {key.createdAt}
                                            </div>
                                            {key.lastUsed && (
                                                <div>
                                                    <strong>Last used:</strong>{' '}
                                                    {key.lastUsed}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex gap-2">
                                        <button
                                            onClick={() =>
                                                handleToggleStatus(key.id)
                                            }
                                            className={cn(
                                                'rounded-lg px-3 py-2 text-sm font-medium',
                                                key.status === 'active'
                                                    ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400'
                                                    : 'bg-green-100 text-green-800 hover:bg-green-200 dark:bg-green-900/20 dark:text-green-400',
                                            )}
                                        >
                                            {key.status === 'active'
                                                ? 'Disable'
                                                : 'Enable'}
                                        </button>
                                        <button
                                            onClick={() =>
                                                handleDeleteKey(key.id)
                                            }
                                            className="rounded-lg bg-red-100 px-3 py-2 text-sm font-medium text-red-800 hover:bg-red-200 dark:bg-red-900/20 dark:text-red-400"
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}

                        {keys.length === 0 && (
                            <div className="rounded-lg border border-gray-200 bg-white p-8 text-center shadow-sm dark:border-gray-800 dark:bg-gray-900">
                                <span className="material-symbols-outlined mb-4 text-4xl text-gray-400">
                                    key
                                </span>
                                <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">
                                    No API Keys
                                </h3>
                                <p className="mb-4 text-gray-600 dark:text-gray-400">
                                    Create your first API key to connect
                                    third-party applications.
                                </p>
                                <button
                                    onClick={() => setShowCreateForm(true)}
                                    className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700"
                                >
                                    Create API Key
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Security Notice */}
                    <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4 dark:border-yellow-800 dark:bg-yellow-900/20">
                        <div className="flex items-start gap-3">
                            <span className="material-symbols-outlined text-yellow-600 dark:text-yellow-400">
                                warning
                            </span>
                            <div>
                                <h4 className="font-medium text-yellow-800 dark:text-yellow-400">
                                    Security Notice
                                </h4>
                                <p className="mt-1 text-sm text-yellow-700 dark:text-yellow-400">
                                    Keep your API keys secure and never share
                                    them publicly. Only grant the minimum
                                    permissions necessary for your applications.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </TradingLayout>
    );
}
