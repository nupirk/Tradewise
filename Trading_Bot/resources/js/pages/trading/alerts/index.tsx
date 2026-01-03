import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import TradingLayout from '@/layouts/trading-layout';
import { Head } from '@inertiajs/react';
import { Bell, BellOff, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';

interface PriceAlert {
    id: number;
    symbol: string;
    condition_type: string;
    target_price: number | null;
    percentage: number | null;
    active: boolean;
    triggered_at: string | null;
    notification_channel: string;
    message: string | null;
    created_at: string;
}

export default function Alerts() {
    const [alerts, setAlerts] = useState<PriceAlert[]>([]);
    const [loading, setLoading] = useState(true);
    const [showCreateDialog, setShowCreateDialog] = useState(false);
    const [message, setMessage] = useState<{
        type: 'success' | 'error';
        text: string;
    } | null>(null);

    // Form state
    const [formData, setFormData] = useState({
        symbol: '',
        condition_type: 'price_above',
        target_price: '',
        percentage: '',
        notification_channel: 'browser',
    });

    useEffect(() => {
        fetchAlerts();
    }, []);

    const fetchAlerts = async () => {
        try {
            const response = await fetch('/api/trading/alerts');
            const data = await response.json();
            if (data.success) {
                setAlerts(data.alerts);
            }
        } catch (error) {
            console.error('Error fetching alerts:', error);
        } finally {
            setLoading(false);
        }
    };

    const createAlert = async () => {
        try {
            const payload: any = {
                symbol: formData.symbol.toUpperCase(),
                condition_type: formData.condition_type,
                notification_channel: formData.notification_channel,
            };

            if (formData.condition_type.includes('price')) {
                payload.target_price = parseFloat(formData.target_price);
            } else if (formData.condition_type.includes('percent')) {
                payload.percentage = parseFloat(formData.percentage);
            }

            const response = await fetch('/api/trading/alerts', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN':
                        document
                            .querySelector('meta[name="csrf-token"]')
                            ?.getAttribute('content') || '',
                },
                body: JSON.stringify(payload),
            });

            const data = await response.json();

            if (data.success) {
                setMessage({ type: 'success', text: data.message });
                setShowCreateDialog(false);
                setFormData({
                    symbol: '',
                    condition_type: 'price_above',
                    target_price: '',
                    percentage: '',
                    notification_channel: 'browser',
                });
                fetchAlerts();
            } else {
                setMessage({ type: 'error', text: data.message });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'Failed to create alert' });
        }
    };

    const deleteAlert = async (id: number) => {
        if (!confirm('Delete this alert?')) return;

        try {
            const response = await fetch(`/api/trading/alerts/${id}`, {
                method: 'DELETE',
                headers: {
                    'X-CSRF-TOKEN':
                        document
                            .querySelector('meta[name="csrf-token"]')
                            ?.getAttribute('content') || '',
                },
            });

            const data = await response.json();

            if (data.success) {
                setMessage({ type: 'success', text: data.message });
                fetchAlerts();
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'Failed to delete alert' });
        }
    };

    const toggleAlert = async (id: number) => {
        try {
            const response = await fetch(`/api/trading/alerts/${id}/toggle`, {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN':
                        document
                            .querySelector('meta[name="csrf-token"]')
                            ?.getAttribute('content') || '',
                },
            });

            const data = await response.json();

            if (data.success) {
                setMessage({ type: 'success', text: data.message });
                fetchAlerts();
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'Failed to toggle alert' });
        }
    };

    const getConditionLabel = (alert: PriceAlert) => {
        switch (alert.condition_type) {
            case 'price_above':
                return `Price rises above Rs. ${alert.target_price}`;
            case 'price_below':
                return `Price falls below Rs. ${alert.target_price}`;
            case 'percent_change_up':
                return `Price increases by ${alert.percentage}%`;
            case 'percent_change_down':
                return `Price decreases by ${alert.percentage}%`;
            case 'volume_spike':
                return 'Volume spike detected';
            default:
                return alert.condition_type;
        }
    };

    const activeAlerts = alerts.filter((a) => a.active && !a.triggered_at);
    const triggeredAlerts = alerts.filter((a) => a.triggered_at);

    return (
        <TradingLayout>
            <Head title="Price Alerts" />

            <div className="space-y-6 p-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                            Price Alerts
                        </h1>
                        <p className="mt-2 text-gray-600 dark:text-gray-400">
                            Get notified when stocks hit your target prices
                        </p>
                    </div>

                    <Dialog
                        open={showCreateDialog}
                        onOpenChange={setShowCreateDialog}
                    >
                        <DialogTrigger asChild>
                            <Button>
                                <Plus className="mr-2 h-4 w-4" />
                                Create Alert
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[500px]">
                            <DialogHeader>
                                <DialogTitle>Create Price Alert</DialogTitle>
                                <DialogDescription>
                                    Set up a price alert to get notified when
                                    conditions are met
                                </DialogDescription>
                            </DialogHeader>

                            <div className="grid gap-4 py-4">
                                <div className="grid gap-2">
                                    <Label htmlFor="symbol">Stock Symbol</Label>
                                    <Input
                                        id="symbol"
                                        placeholder="e.g., NABIL"
                                        value={formData.symbol}
                                        onChange={(e) =>
                                            setFormData({
                                                ...formData,
                                                symbol: e.target.value.toUpperCase(),
                                            })
                                        }
                                    />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="condition">
                                        Condition Type
                                    </Label>
                                    <Select
                                        value={formData.condition_type}
                                        onValueChange={(value) =>
                                            setFormData({
                                                ...formData,
                                                condition_type: value,
                                            })
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="price_above">
                                                Price rises above
                                            </SelectItem>
                                            <SelectItem value="price_below">
                                                Price falls below
                                            </SelectItem>
                                            <SelectItem value="percent_change_up">
                                                Price increases by %
                                            </SelectItem>
                                            <SelectItem value="percent_change_down">
                                                Price decreases by %
                                            </SelectItem>
                                            <SelectItem value="volume_spike">
                                                Volume spike
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                {formData.condition_type.includes('price') && (
                                    <div className="grid gap-2">
                                        <Label htmlFor="target_price">
                                            Target Price (Rs.)
                                        </Label>
                                        <Input
                                            id="target_price"
                                            type="number"
                                            step="0.01"
                                            placeholder="e.g., 1000"
                                            value={formData.target_price}
                                            onChange={(e) =>
                                                setFormData({
                                                    ...formData,
                                                    target_price:
                                                        e.target.value,
                                                })
                                            }
                                        />
                                    </div>
                                )}

                                {formData.condition_type.includes(
                                    'percent',
                                ) && (
                                    <div className="grid gap-2">
                                        <Label htmlFor="percentage">
                                            Percentage (%)
                                        </Label>
                                        <Input
                                            id="percentage"
                                            type="number"
                                            step="0.1"
                                            placeholder="e.g., 5"
                                            value={formData.percentage}
                                            onChange={(e) =>
                                                setFormData({
                                                    ...formData,
                                                    percentage: e.target.value,
                                                })
                                            }
                                        />
                                    </div>
                                )}

                                <div className="grid gap-2">
                                    <Label htmlFor="channel">
                                        Notification Method
                                    </Label>
                                    <Select
                                        value={formData.notification_channel}
                                        onValueChange={(value) =>
                                            setFormData({
                                                ...formData,
                                                notification_channel: value,
                                            })
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="browser">
                                                Browser Notification
                                            </SelectItem>
                                            <SelectItem value="email">
                                                Email
                                            </SelectItem>
                                            <SelectItem value="all">
                                                Both
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <DialogFooter>
                                <Button
                                    variant="outline"
                                    onClick={() => setShowCreateDialog(false)}
                                >
                                    Cancel
                                </Button>
                                <Button onClick={createAlert}>
                                    Create Alert
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </div>

                {message && (
                    <Alert
                        variant={
                            message.type === 'error' ? 'destructive' : 'default'
                        }
                    >
                        <AlertDescription>{message.text}</AlertDescription>
                    </Alert>
                )}

                {/* Active Alerts */}
                <Card>
                    <CardHeader>
                        <CardTitle>
                            Active Alerts ({activeAlerts.length})
                        </CardTitle>
                        <CardDescription>
                            Alerts that are currently monitoring for conditions
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {activeAlerts.length === 0 ? (
                            <div className="py-8 text-center text-gray-500">
                                <Bell className="mx-auto mb-2 h-12 w-12 text-gray-400" />
                                <p>No active alerts</p>
                                <p className="text-sm text-gray-400">
                                    Create an alert to get started
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {activeAlerts.map((alert) => (
                                    <div
                                        key={alert.id}
                                        className="flex items-center justify-between rounded-lg border p-4 hover:bg-gray-50 dark:hover:bg-gray-800"
                                    >
                                        <div className="flex-1">
                                            <div className="mb-1 flex items-center gap-2">
                                                <span className="text-lg font-semibold">
                                                    {alert.symbol}
                                                </span>
                                                <Badge variant="outline">
                                                    {alert.notification_channel}
                                                </Badge>
                                            </div>
                                            <p className="text-sm text-gray-600 dark:text-gray-400">
                                                {getConditionLabel(alert)}
                                            </p>
                                            <p className="mt-1 text-xs text-gray-400">
                                                Created{' '}
                                                {new Date(
                                                    alert.created_at,
                                                ).toLocaleDateString()}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() =>
                                                    toggleAlert(alert.id)
                                                }
                                                title={
                                                    alert.active
                                                        ? 'Disable alert'
                                                        : 'Enable alert'
                                                }
                                            >
                                                {alert.active ? (
                                                    <Bell className="h-4 w-4 text-green-500" />
                                                ) : (
                                                    <BellOff className="h-4 w-4 text-gray-400" />
                                                )}
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() =>
                                                    deleteAlert(alert.id)
                                                }
                                                title="Delete alert"
                                            >
                                                <Trash2 className="h-4 w-4 text-red-500" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Triggered Alerts History */}
                {triggeredAlerts.length > 0 && (
                    <Card>
                        <CardHeader>
                            <CardTitle>
                                Triggered Alerts ({triggeredAlerts.length})
                            </CardTitle>
                            <CardDescription>
                                Alerts that have been triggered and deactivated
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-3">
                                {triggeredAlerts.map((alert) => (
                                    <div
                                        key={alert.id}
                                        className="flex items-center justify-between rounded-lg border bg-gray-50 p-4 dark:bg-gray-800"
                                    >
                                        <div className="flex-1">
                                            <div className="mb-1 flex items-center gap-2">
                                                <span className="text-lg font-semibold">
                                                    {alert.symbol}
                                                </span>
                                                <Badge variant="secondary">
                                                    Triggered
                                                </Badge>
                                            </div>
                                            <p className="text-sm text-gray-600 dark:text-gray-400">
                                                {getConditionLabel(alert)}
                                            </p>
                                            <p className="mt-1 text-xs text-gray-400">
                                                Triggered{' '}
                                                {new Date(
                                                    alert.triggered_at!,
                                                ).toLocaleString()}
                                            </p>
                                        </div>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() =>
                                                deleteAlert(alert.id)
                                            }
                                            title="Delete alert"
                                        >
                                            <Trash2 className="h-4 w-4 text-red-500" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>
        </TradingLayout>
    );
}
