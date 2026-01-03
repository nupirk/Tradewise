<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class TargetPriceReached extends Notification implements ShouldQueue
{
    use Queueable;

    public string $symbol;
    public string $action;
    public float $targetPrice;
    public float $currentPrice;
    public string $portfolio;
    public string $status;

    /**
     * Create a new notification instance.
     */
    public function __construct(
        string $symbol,
        string $action,
        float $targetPrice,
        float $currentPrice,
        string $portfolio,
        string $status
    ) {
        $this->symbol = $symbol;
        $this->action = $action;
        $this->targetPrice = $targetPrice;
        $this->currentPrice = $currentPrice;
        $this->portfolio = $portfolio;
        $this->status = $status;
    }

    /**
     * Get the notification's delivery channels.
     *
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['database', 'mail'];
    }

    /**
     * Get the mail representation of the notification.
     */
    public function toMail(object $notifiable): MailMessage
    {
        $emoji = $this->action === 'buy' ? '📈' : '📉';
        $actionText = strtoupper($this->action);

        return (new MailMessage)
            ->subject("{$emoji} Target {$actionText} Price Reached: {$this->symbol}")
            ->greeting("Hello {$notifiable->name}!")
            ->line("Your target {$this->action} price for **{$this->symbol}** has been reached!")
            ->line("**Portfolio:** {$this->portfolio}")
            ->line("**Target Price:** Rs. " . number_format($this->targetPrice, 2))
            ->line("**Current Price:** Rs. " . number_format($this->currentPrice, 2))
            ->line("**Status:** {$this->status}")
            ->action('View Portfolio', url('/trading/portfolio'))
            ->line('This is an automated notification from your portfolio monitoring system.');
    }

    /**
     * Get the array representation of the notification.
     *
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return [
            'type' => 'target_price_reached',
            'symbol' => $this->symbol,
            'action' => $this->action,
            'target_price' => $this->targetPrice,
            'current_price' => $this->currentPrice,
            'portfolio' => $this->portfolio,
            'status' => $this->status,
            'timestamp' => now()->toIso8601String(),
        ];
    }
}
