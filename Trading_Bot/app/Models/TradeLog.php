<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TradeLog extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'position_id',
        'bot_session_id',
        'symbol',
        'action',
        'type',
        'quantity',
        'price',
        'total_value',
        'fees',
        'realized_pnl',
        'realized_pnl_percent',
        'notes',
        'tags',
        'order_id',
        'status',
        'execution_method',
        'metadata',
        'executed_at',
    ];

    protected $casts = [
        'price' => 'decimal:2',
        'total_value' => 'decimal:2',
        'fees' => 'decimal:2',
        'realized_pnl' => 'decimal:2',
        'realized_pnl_percent' => 'decimal:2',
        'tags' => 'array',
        'metadata' => 'array',
        'executed_at' => 'datetime',
    ];

    /**
     * Get the user that owns the trade log.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the position associated with this trade.
     */
    public function position(): BelongsTo
    {
        return $this->belongsTo(Position::class);
    }

    /**
     * Get the bot session that executed this trade.
     */
    public function botSession(): BelongsTo
    {
        return $this->belongsTo(BotSession::class);
    }

    /**
     * Scope to filter by symbol.
     */
    public function scopeSymbol($query, string $symbol)
    {
        return $query->where('symbol', strtoupper($symbol));
    }

    /**
     * Scope to filter by date range.
     */
    public function scopeDateRange($query, $startDate, $endDate)
    {
        return $query->whereBetween('executed_at', [$startDate, $endDate]);
    }

    /**
     * Scope to filter by tags.
     */
    public function scopeWithTag($query, string $tag)
    {
        return $query->whereJsonContains('tags', $tag);
    }

    /**
     * Check if trade was profitable.
     */
    public function isProfitable(): bool
    {
        return $this->realized_pnl !== null && $this->realized_pnl > 0;
    }

    /**
     * Get formatted P/L with color.
     */
    public function getFormattedPnl(): array
    {
        if ($this->realized_pnl === null) {
            return ['value' => 'N/A', 'class' => 'text-gray-500'];
        }

        $sign = $this->realized_pnl >= 0 ? '+' : '';
        $class = $this->realized_pnl >= 0 ? 'text-green-600' : 'text-red-600';

        return [
            'value' => $sign . 'Rs. ' . number_format($this->realized_pnl, 2),
            'class' => $class,
        ];
    }
}
