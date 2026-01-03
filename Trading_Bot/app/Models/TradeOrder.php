<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TradeOrder extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'bot_session_id',
        'symbol',
        'action',
        'quantity',
        'price',
        'status',
        'order_type',
        'tms_response',
        'executed_at',
        'error_message',
    ];

    protected $casts = [
        'quantity' => 'integer',
        'price' => 'decimal:2',
        'tms_response' => 'array',
        'executed_at' => 'datetime',
    ];

    /**
     * Get the user that owns the trade order.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the bot session for this trade order.
     */
    public function botSession(): BelongsTo
    {
        return $this->belongsTo(BotSession::class);
    }

    /**
     * Mark order as executed.
     */
    public function markAsExecuted(array $tmsResponse = []): void
    {
        $this->update([
            'status' => 'executed',
            'executed_at' => now(),
            'tms_response' => $tmsResponse,
        ]);
    }

    /**
     * Mark order as failed.
     */
    public function markAsFailed(string $errorMessage): void
    {
        $this->update([
            'status' => 'failed',
            'error_message' => $errorMessage,
        ]);
    }

    /**
     * Mark order as cancelled.
     */
    public function markAsCancelled(): void
    {
        $this->update(['status' => 'cancelled']);
    }

    /**
     * Get the total value of the order.
     */
    public function getTotalValue(): float
    {
        return $this->quantity * ($this->price ?? 0);
    }

    /**
     * Check if order is pending.
     */
    public function isPending(): bool
    {
        return $this->status === 'pending';
    }

    /**
     * Check if order is executed.
     */
    public function isExecuted(): bool
    {
        return $this->status === 'executed';
    }

    /**
     * Check if order is buy order.
     */
    public function isBuyOrder(): bool
    {
        return $this->action === 'buy';
    }

    /**
     * Check if order is sell order.
     */
    public function isSellOrder(): bool
    {
        return $this->action === 'sell';
    }

    /**
     * Scope for orders by user.
     */
    public function scopeForUser($query, $userId)
    {
        return $query->where('user_id', $userId);
    }

    /**
     * Scope for orders by symbol.
     */
    public function scopeForSymbol($query, $symbol)
    {
        return $query->where('symbol', strtoupper($symbol));
    }

    /**
     * Scope for executed orders.
     */
    public function scopeExecuted($query)
    {
        return $query->where('status', 'executed');
    }

    /**
     * Scope for pending orders.
     */
    public function scopePending($query)
    {
        return $query->where('status', 'pending');
    }

    /**
     * Scope for buy orders.
     */
    public function scopeBuyOrders($query)
    {
        return $query->where('action', 'buy');
    }

    /**
     * Scope for sell orders.
     */
    public function scopeSellOrders($query)
    {
        return $query->where('action', 'sell');
    }
}
