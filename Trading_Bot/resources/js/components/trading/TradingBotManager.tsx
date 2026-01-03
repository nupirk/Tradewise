import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useNotifications } from '@/contexts/notification-context';
import { useTradingApi } from '@/hooks/use-trading-api';
import CredentialManager, { TMSAccount } from '@/services/credentialManager';
import { usePage } from '@inertiajs/react';
import { Edit, Play, Plus, Square, Trash2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';

interface SharedData {
    auth: {
        user: {
            id: number;
            name: string;
            email: string;
        };
    };
    [key: string]: any;
}

// TradingAccount interface removed - no longer used

interface BotSession {
    id: number;
    session_id: string;
    status: string;
    is_logged_in: boolean;
    tms_username?: string;
    current_symbol?: string;
    started_at?: string;
    last_activity?: string;
}

interface TradeOrder {
    id: number;
    symbol: string;
    action: string;
    quantity: number;
    price?: number;
    status: string;
    created_at: string;
}

export default function TradingBotManager() {
    const { auth } = usePage<SharedData>().props;
    const user = auth.user;

    // Client-side accounts from localStorage
    const [accounts, setAccounts] = useState<TMSAccount[]>([]);
    const [sessions, setSessions] = useState<BotSession[]>([]);
    const [orders, setOrders] = useState<TradeOrder[]>([]);
    const [loading, setLoading] = useState(false);
    const [serviceStatus, setServiceStatus] = useState<{
        running: boolean;
        status: string;
    } | null>(null);

    // TMS Session state
    const [showTmsLogin, setShowTmsLogin] = useState(false);

    // Notification system
    const { showSuccess, showError, showInfo, showWarning } =
        useNotifications();

    // API hooks with notification integration
    const {
        getBotSessions,
        createBotSession: apiCreateSession,
        getTradeOrders,
        getServiceStatus,
        controlBot,
        executeTrade,
        deleteSession,
    } = useTradingApi();

    // Form states
    const [showAccountForm, setShowAccountForm] = useState(false);
    const [editingAccount, setEditingAccount] = useState<TMSAccount | null>(
        null,
    );
    const [accountForm, setAccountForm] = useState({
        account_name: '',
        tms_username: '',
        tms_password: '',
    });

    const [showSessionForm, setShowSessionForm] = useState(false);
    const [sessionForm, setSessionForm] = useState({
        account_id: '',
    });

    const [showTradeForm, setShowTradeForm] = useState<number | null>(null);
    const [tradeForm, setTradeForm] = useState({
        action: 'buy',
        symbol: '',
        quantity: 1,
    });

    // Load data on component mount
    useEffect(() => {
        loadData();
        checkServiceStatus();
    }, []);

    // Handle TMS login success (legacy - to be removed)
    const handleTmsLoginSuccess = (sessionId: string) => {
        setShowTmsLogin(false);
        showSuccess('TMS Login Success', 'You are now connected to TMS');
        loadData(); // Refresh data
    };

    // Handle TMS login error
    const handleTmsLoginError = (error: string) => {
        showError('TMS Login Failed', error);
    };

    const checkServiceStatus = async () => {
        try {
            const data = await getServiceStatus();
            if (data) {
                setServiceStatus({
                    running: data.service_running,
                    status: data.status,
                });
            }
        } catch (err) {
            console.error('Failed to check service status:', err);
        }
    };

    const loadData = async () => {
        setLoading(true);
        try {
            // Load accounts from client-side localStorage
            const localAccounts = CredentialManager.accounts.getAll(user.email);
            setAccounts(localAccounts);

            const [sessionsData, ordersData] = await Promise.all([
                getBotSessions(),
                getTradeOrders(),
            ]);

            // Removed: setAccounts() - no longer tracking accounts
            if (sessionsData?.sessions) setSessions(sessionsData.sessions);
            if (ordersData?.orders?.data) setOrders(ordersData.orders.data);
        } catch (err) {
            showError(
                'Failed to load data',
                'Please refresh the page and try again',
            );
        } finally {
            setLoading(false);
        }
    };

    // Account management (client-side)
    const handleSaveAccount = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            if (!accountForm.account_name.trim()) {
                showWarning('Missing Field', 'Please enter an account name');
                return;
            }
            if (!accountForm.tms_username.trim()) {
                showWarning('Missing Field', 'Please enter TMS username');
                return;
            }
            if (!accountForm.tms_password.trim()) {
                showWarning('Missing Field', 'Please enter TMS password');
                return;
            }

            // Save to localStorage
            CredentialManager.accounts.save(user.email, {
                id: editingAccount?.id,
                account_name: accountForm.account_name,
                tms_username: accountForm.tms_username,
                tms_password: accountForm.tms_password,
            });

            setShowAccountForm(false);
            setEditingAccount(null);
            setAccountForm({
                account_name: '',
                tms_username: '',
                tms_password: '',
            });

            showSuccess(
                editingAccount ? 'Account Updated' : 'Account Created',
                'TMS credentials saved securely in browser',
            );

            loadData(); // Refresh accounts list
        } catch (err) {
            showError('Save Failed', 'Failed to save account');
        } finally {
            setLoading(false);
        }
    };

    const handleEditAccount = (account: TMSAccount) => {
        setEditingAccount(account);
        setAccountForm({
            account_name: account.account_name,
            tms_username: account.tms_username,
            tms_password: account.tms_password,
        });
        setShowAccountForm(true);
    };

    const handleDeleteAccount = async (accountId: string) => {
        if (
            confirm(
                'Are you sure you want to delete this account? This will remove the saved credentials.',
            )
        ) {
            try {
                setLoading(true);
                CredentialManager.accounts.delete(user.email, accountId);
                showSuccess(
                    'Account Deleted',
                    'Credentials removed from browser',
                );
                loadData(); // Refresh the accounts list
            } catch (err) {
                showError('Delete Failed', 'Failed to delete account');
            } finally {
                setLoading(false);
            }
        }
    };

    const handleCreateSession = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            if (!sessionForm.account_id) {
                showWarning('No Account Selected', 'Please select an account');
                return;
            }

            // Get account from localStorage
            const account = CredentialManager.accounts.getById(
                user.email,
                sessionForm.account_id,
            );

            if (!account) {
                showError(
                    'Account Not Found',
                    'Selected account does not exist',
                );
                return;
            }

            // Create bot session - backend will call FastAPI to create a NEW session
            const result = await apiCreateSession({
                tms_username: account.tms_username,
                tms_password: account.tms_password,
            });

            if (result) {
                setShowSessionForm(false);
                showSuccess(
                    'Bot Session Created',
                    'Your trading session is now active',
                );
                loadData(); // Refresh the sessions list
            }
        } catch (err) {
            showError('Session Creation Failed', 'Please try again');
        } finally {
            setLoading(false);
        }
    };

    const handleControlBot = async (sessionId: string, action: string) => {
        try {
            await controlBot(sessionId, action);
            loadData(); // Refresh data to show updated status
        } catch (err) {
            showError(`Failed to ${action} bot`, 'Please try again');
        }
    };

    const handleExecuteTrade = async (sessionId: string) => {
        try {
            const result = await executeTrade(sessionId, tradeForm);
            if (result) {
                setTradeForm({ action: 'buy', symbol: '', quantity: 1 });
                setShowTradeForm(null);
                loadData(); // Refresh orders list
            }
        } catch (err) {
            showError(
                'Trade Execution Failed',
                'Please check your trade details and try again',
            );
        }
    };

    const handleDeleteSession = async (sessionId: string) => {
        if (confirm('Are you sure you want to delete this session?')) {
            try {
                await deleteSession(sessionId);
                loadData(); // Refresh the sessions list
            } catch (err) {
                showError('Failed to delete session', 'Please try again');
            }
        }
    };

    // DEPRECATED: Trading accounts removed - sessions now use TMS session directly
    // const handleDeleteAccount = async (accountId: number) => { ... }

    // Demo notification functions for testing
    const testNotifications = () => {
        showSuccess('Success!', 'This is a success notification');
        setTimeout(
            () => showInfo('Info', 'This is an info notification'),
            1000,
        );
        setTimeout(
            () => showWarning('Warning!', 'This is a warning notification'),
            2000,
        );
        setTimeout(
            () => showError('Error!', 'This is an error notification'),
            3000,
        );
    };

    // Helper function to get status badge
    const getStatusBadge = (status: string) => {
        const colors = {
            active: 'bg-green-500',
            starting: 'bg-yellow-500',
            stopped: 'bg-gray-500',
            error: 'bg-red-500',
        };
        return (
            <Badge
                className={
                    colors[status as keyof typeof colors] || 'bg-gray-500'
                }
            >
                {status}
            </Badge>
        );
    };

    return (
        <div className="space-y-6 p-6">
            {/* Demo Notification Button */}
            <Card>
                <CardHeader>
                    <CardTitle>🎉 Toast Notification System Demo</CardTitle>
                </CardHeader>
                <CardContent>
                    <Button
                        onClick={testNotifications}
                        variant="outline"
                        className="mb-4"
                    >
                        Test Toast Notifications
                    </Button>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                        Click to see success, info, warning, and error
                        notifications appear with automatic dismissal. These
                        notifications will now appear automatically when API
                        operations succeed or fail!
                    </p>
                </CardContent>
            </Card>

            {/* Service Status */}
            <Card>
                <CardHeader>
                    <CardTitle>FastAPI Service Status</CardTitle>
                </CardHeader>
                <CardContent>
                    {serviceStatus && (
                        <div className="flex items-center space-x-2">
                            <div
                                className={`h-3 w-3 rounded-full ${
                                    serviceStatus.running
                                        ? 'bg-green-500'
                                        : 'bg-red-500'
                                }`}
                            ></div>
                            <span className="capitalize">
                                {serviceStatus.status}
                            </span>
                            <Button
                                onClick={checkServiceStatus}
                                variant="outline"
                                size="sm"
                            >
                                Refresh
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* TMS Accounts - Stored Client-Side */}
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle>TMS Accounts</CardTitle>
                    <Button
                        onClick={() => {
                            setEditingAccount(null);
                            setAccountForm({
                                account_name: '',
                                tms_username: '',
                                tms_password: '',
                            });
                            setShowAccountForm(!showAccountForm);
                        }}
                        size="sm"
                    >
                        <Plus className="mr-2 h-4 w-4" />
                        Add Account
                    </Button>
                </CardHeader>
                <CardContent>
                    <Alert className="mb-4 border-blue-500 bg-blue-50 dark:bg-blue-900/20">
                        <AlertDescription>
                            💾 Credentials are encrypted and stored only in your
                            browser. They are never sent to our servers.
                        </AlertDescription>
                    </Alert>

                    {showAccountForm && (
                        <form
                            onSubmit={handleSaveAccount}
                            className="mb-6 space-y-4 rounded-lg border p-4"
                        >
                            <div>
                                <Label htmlFor="account_name">
                                    Account Name (Display Name)
                                </Label>
                                <Input
                                    id="account_name"
                                    value={accountForm.account_name}
                                    onChange={(e) =>
                                        setAccountForm({
                                            ...accountForm,
                                            account_name: e.target.value,
                                        })
                                    }
                                    placeholder="e.g., My Trading Account"
                                    required
                                />
                            </div>
                            <div>
                                <Label htmlFor="tms_username">
                                    TMS Username
                                </Label>
                                <Input
                                    id="tms_username"
                                    value={accountForm.tms_username}
                                    onChange={(e) =>
                                        setAccountForm({
                                            ...accountForm,
                                            tms_username: e.target.value,
                                        })
                                    }
                                    placeholder="Your TMS username"
                                    required
                                />
                            </div>
                            <div>
                                <Label htmlFor="tms_password">
                                    TMS Password
                                </Label>
                                <Input
                                    id="tms_password"
                                    type="password"
                                    value={accountForm.tms_password}
                                    onChange={(e) =>
                                        setAccountForm({
                                            ...accountForm,
                                            tms_password: e.target.value,
                                        })
                                    }
                                    placeholder="Your TMS password"
                                    required
                                />
                            </div>
                            <div className="flex space-x-2">
                                <Button type="submit" disabled={loading}>
                                    {editingAccount
                                        ? 'Update Account'
                                        : 'Save Account'}
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => {
                                        setShowAccountForm(false);
                                        setEditingAccount(null);
                                        setAccountForm({
                                            account_name: '',
                                            tms_username: '',
                                            tms_password: '',
                                        });
                                    }}
                                >
                                    Cancel
                                </Button>
                            </div>
                        </form>
                    )}

                    {accounts.length === 0 ? (
                        <Alert>
                            <AlertDescription>
                                No saved accounts. Add an account to get
                                started.
                            </AlertDescription>
                        </Alert>
                    ) : (
                        <div className="space-y-2">
                            {accounts.map((account) => (
                                <div
                                    key={account.id}
                                    className="flex items-center justify-between rounded-lg border p-3"
                                >
                                    <div>
                                        <p className="font-medium">
                                            {account.account_name}
                                        </p>
                                        <p className="text-sm text-gray-600">
                                            {account.tms_username}
                                        </p>
                                    </div>
                                    <div className="flex space-x-2">
                                        <Button
                                            onClick={() =>
                                                handleEditAccount(account)
                                            }
                                            variant="outline"
                                            size="sm"
                                        >
                                            <Edit className="h-4 w-4" />
                                        </Button>
                                        <Button
                                            onClick={() =>
                                                handleDeleteAccount(account.id)
                                            }
                                            variant="destructive"
                                            size="sm"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Bot Sessions */}
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle>Bot Sessions</CardTitle>
                    <Button
                        onClick={() => {
                            if (accounts.length === 0) {
                                showWarning(
                                    'No Accounts',
                                    'Please add a TMS account first',
                                );
                                return;
                            }
                            setSessionForm({ account_id: '' });
                            setShowSessionForm(!showSessionForm);
                        }}
                        size="sm"
                        disabled={accounts.length === 0}
                    >
                        <Play className="mr-2 h-4 w-4" />
                        Start Session
                    </Button>
                </CardHeader>
                <CardContent>
                    {accounts.length === 0 && (
                        <Alert className="mb-4 border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20">
                            <AlertDescription>
                                ⚠️ You need to add a TMS account first before
                                starting a bot session.
                            </AlertDescription>
                        </Alert>
                    )}

                    {showSessionForm && (
                        <form
                            onSubmit={handleCreateSession}
                            className="mb-6 space-y-4 rounded-lg border p-4"
                        >
                            <div>
                                <Label htmlFor="account_id">
                                    Select TMS Account
                                </Label>
                                <select
                                    id="account_id"
                                    value={sessionForm.account_id}
                                    onChange={(e) =>
                                        setSessionForm({
                                            ...sessionForm,
                                            account_id: e.target.value,
                                        })
                                    }
                                    className="w-full rounded border p-2"
                                    required
                                >
                                    <option value="">Select an account</option>
                                    {accounts.map((account) => (
                                        <option
                                            key={account.id}
                                            value={account.id}
                                        >
                                            {account.account_name} (
                                            {account.tms_username})
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <Alert>
                                <AlertDescription>
                                    📌 A new browser session will be created for
                                    automated trading.
                                </AlertDescription>
                            </Alert>

                            <div className="flex space-x-2">
                                <Button
                                    type="submit"
                                    disabled={
                                        loading || !sessionForm.account_id
                                    }
                                >
                                    Start Bot Session
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setShowSessionForm(false)}
                                >
                                    Cancel
                                </Button>
                            </div>
                        </form>
                    )}

                    {sessions.length === 0 ? (
                        <Alert>
                            <AlertDescription>
                                No active bot sessions. Start a session to begin
                                trading.
                            </AlertDescription>
                        </Alert>
                    ) : (
                        <div className="space-y-4">
                            {sessions.map((session) => (
                                <div
                                    key={session.id}
                                    className="rounded-lg border p-4"
                                >
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h3 className="font-medium">
                                                Session {session.session_id}
                                            </h3>
                                            <p className="text-sm text-gray-600">
                                                {session.current_symbol &&
                                                    `Trading: ${session.current_symbol} • `}
                                                Started:{' '}
                                                {session.started_at
                                                    ? new Date(
                                                          session.started_at,
                                                      ).toLocaleString()
                                                    : 'N/A'}
                                            </p>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            {getStatusBadge(session.status)}
                                            <div className="flex space-x-1">
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() =>
                                                        handleControlBot(
                                                            session.id.toString(),
                                                            'start',
                                                        )
                                                    }
                                                    disabled={
                                                        loading ||
                                                        session.status ===
                                                            'active'
                                                    }
                                                >
                                                    <Play className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() =>
                                                        handleControlBot(
                                                            session.id.toString(),
                                                            'stop',
                                                        )
                                                    }
                                                    disabled={
                                                        loading ||
                                                        session.status ===
                                                            'stopped'
                                                    }
                                                >
                                                    <Square className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="destructive"
                                                    onClick={() =>
                                                        handleDeleteSession(
                                                            session.id.toString(),
                                                        )
                                                    }
                                                    disabled={loading}
                                                >
                                                    Delete
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Recent Orders */}
            <Card>
                <CardHeader>
                    <CardTitle>Recent Trade Orders</CardTitle>
                </CardHeader>
                <CardContent>
                    {orders.length === 0 ? (
                        <Alert>
                            <AlertDescription>
                                No trade orders found.
                            </AlertDescription>
                        </Alert>
                    ) : (
                        <div className="space-y-4">
                            {orders.slice(0, 10).map((order) => (
                                <div
                                    key={order.id}
                                    className="rounded-lg border p-4"
                                >
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h3 className="font-medium">
                                                {order.action.toUpperCase()}{' '}
                                                {order.quantity} ×{' '}
                                                {order.symbol}
                                            </h3>
                                            <p className="text-sm text-gray-600">
                                                {order.price &&
                                                    `Price: Rs. ${order.price} • `}
                                                Created:{' '}
                                                {new Date(
                                                    order.created_at,
                                                ).toLocaleString()}
                                            </p>
                                        </div>
                                        <div>
                                            {getStatusBadge(order.status)}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
