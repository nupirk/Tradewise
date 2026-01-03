<?php

namespace App\Notifications;

use App\Models\Alert;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class PriceAlertTriggered extends Notification implements ShouldQueue
{
    use Queueable;

    /**
     * Create a new notification instance.
     */
    public function __construct(
        public Alert $alert,
        public string $message,
        public float $currentPrice
    ) {}

    /**
     * Get the notification's delivery channels.
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    /**
     * Get the mail representation of the notification.
     */
    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject("Price Alert: {$this->alert->symbol}")
            ->greeting("Hello {$notifiable->name}!")
            ->line($this->message)
            ->line("Symbol: {$this->alert->symbol}")
            ->line("Current Price: Rs. " . number_format($this->currentPrice, 2))
            ->action('View Dashboard', url('/trading/dashboard'))
            ->line('Thank you for using our trading bot!');
    }
}
