<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Alert extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'symbol',
        'condition_type',
        'target_price',
        'percentage',
        'active',
        'triggered_at',
        'notification_channel',
        'message',
    ];

    protected $casts = [
        'target_price' => 'decimal:2',
        'percentage' => 'decimal:2',
        'active' => 'boolean',
        'triggered_at' => 'datetime',
    ];

    /**
     * Get the user that owns the alert.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Check if alert condition is met.
     */
    public function checkCondition(float $currentPrice, ?float $priceChangePercent = null, ?int $volume = null): bool
    {
        if (!$this->active) {
            return false;
        }

        return match ($this->condition_type) {
            'price_above' => $currentPrice >= $this->target_price,
            'price_below' => $currentPrice <= $this->target_price,
            'percent_change_up' => $priceChangePercent !== null && $priceChangePercent >= $this->percentage,
            'percent_change_down' => $priceChangePercent !== null && $priceChangePercent <= -$this->percentage,
            'volume_spike' => $volume !== null && $volume >= ($this->target_price ?? 0), // Using target_price as volume threshold
            default => false,
        };
    }

    /**
     * Trigger the alert.
     */
    public function trigger(): void
    {
        $this->update([
            'triggered_at' => now(),
            'active' => false, // Deactivate after triggering
        ]);
    }
}
