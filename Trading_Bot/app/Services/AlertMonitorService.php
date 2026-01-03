<?php

namespace App\Services;

use App\Models\Alert;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Notification;
use App\Notifications\PriceAlertTriggered;

class AlertMonitorService
{
    private PriceCacheService $priceCacheService;

    public function __construct(PriceCacheService $priceCacheService)
    {
        $this->priceCacheService = $priceCacheService;
    }

    /**
     * Check all active alerts and trigger notifications.
     */
    public function checkAlerts(): void
    {
        $activeAlerts = Alert::where('active', true)
            ->with('user')
            ->get();

        if ($activeAlerts->isEmpty()) {
            return;
        }

        // Get current prices from cache using the new service
        $priceCache = $this->priceCacheService->getPriceCache();

        if (empty($priceCache)) {
            Log::warning('AlertMonitor: Price cache is empty, skipping alert check');
            return;
        }

        $triggeredCount = 0;

        foreach ($activeAlerts as $alert) {
            $symbol = strtoupper($alert->symbol);
            $priceData = $priceCache[$symbol] ?? null;

            if (!$priceData) {
                continue;
            }

            $currentPrice = (float) ($priceData['price'] ?? 0);
            $changePercent = isset($priceData['change_percent']) ? (float) $priceData['change_percent'] : null;
            $volume = isset($priceData['volume']) ? (int) $priceData['volume'] : null;

            if (!$currentPrice) {
                continue;
            }

            // Check if alert condition is met
            if ($alert->checkCondition($currentPrice, $changePercent, $volume)) {
                $this->triggerAlert($alert, $currentPrice, $changePercent);
                $triggeredCount++;
            }
        }

        if ($triggeredCount > 0) {
            Log::info("AlertMonitor: Triggered {$triggeredCount} alerts");
        }
    }

    /**
     * Get price cache from FastAPI service.
     */
    /**
     * Trigger an alert and send notification.
     */
    private function triggerAlert(Alert $alert, float $currentPrice, ?float $changePercent): void
    {
        $conditionMetAt = now();

        try {
            // Build notification message
            $message = $this->buildAlertMessage($alert, $currentPrice, $changePercent);

            // Mark alert as triggered
            $alert->trigger();

            // Send notification based on channel
            $notificationStartAt = now();
            $this->sendNotification($alert, $message, $currentPrice);
            $notificationSentAt = now();

            // Calculate and log alert latency (SLO metric)
            $latencyMs = $conditionMetAt->diffInMilliseconds($notificationSentAt);

            Log::info('Alert triggered', [
                'alert_id' => $alert->id,
                'symbol' => $alert->symbol,
                'condition' => $alert->condition_type,
                'current_price' => $currentPrice,
                'latency_ms' => $latencyMs,
                'slo_met' => $latencyMs < 5000, // SLO: <5s from condition to notification
            ]);
        } catch (\Exception $e) {
            Log::error('Error triggering alert', [
                'alert_id' => $alert->id,
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Build alert message based on condition type.
     */
    private function buildAlertMessage(Alert $alert, float $currentPrice, ?float $changePercent): string
    {
        $symbol = $alert->symbol;

        return match ($alert->condition_type) {
            'price_above' => "🔔 {$symbol} has risen above Rs. {$alert->target_price}! Current price: Rs. {$currentPrice}",
            'price_below' => "🔔 {$symbol} has fallen below Rs. {$alert->target_price}! Current price: Rs. {$currentPrice}",
            'percent_change_up' => "📈 {$symbol} is up {$changePercent}%! Target was +{$alert->percentage}%",
            'percent_change_down' => "📉 {$symbol} is down {$changePercent}%! Target was -{$alert->percentage}%",
            'volume_spike' => "🔥 {$symbol} volume spike detected! Unusual trading activity.",
            default => "{$symbol} alert triggered at Rs. {$currentPrice}",
        };
    }

    /**
     * Send notification through appropriate channel.
     */
    private function sendNotification(Alert $alert, string $message, float $currentPrice): void
    {
        // Browser notification via WebSocket
        if ($alert->notification_channel === 'browser' || $alert->notification_channel === 'all') {
            $this->sendWebSocketNotification($alert, $message, $currentPrice);
        }

        // Email notification
        if ($alert->notification_channel === 'email' || $alert->notification_channel === 'all') {
            try {
                $alert->user->notify(new PriceAlertTriggered($alert, $message, $currentPrice));
            } catch (\Exception $e) {
                Log::error('Failed to send email notification', [
                    'alert_id' => $alert->id,
                    'error' => $e->getMessage()
                ]);
            }
        }
    }

    /**
     * Send WebSocket notification to user.
     */
    private function sendWebSocketNotification(Alert $alert, string $message, float $currentPrice): void
    {
        try {
            $fastApiUrl = config('services.fastapi.url', 'http://127.0.0.1:8001');

            Http::timeout(5)->post("{$fastApiUrl}/notifications/send", [
                'user_id' => $alert->user_id,
                'type' => 'price_alert',
                'data' => [
                    'alert_id' => $alert->id,
                    'symbol' => $alert->symbol,
                    'condition' => $alert->condition_type,
                    'message' => $message,
                    'current_price' => $currentPrice,
                    'target_price' => $alert->target_price,
                    'timestamp' => now()->toIso8601String(),
                ]
            ]);
        } catch (\Exception $e) {
            Log::warning('Failed to send WebSocket notification', [
                'alert_id' => $alert->id,
                'error' => $e->getMessage()
            ]);
        }
    }
}
