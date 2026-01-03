<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use App\Models\TradeLog;

class Position extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'portfolio_id',
        'stock_id',
        'bot_session_id',
        'type',
        'quantity',
        'entry_price',
        'current_price',
        'exit_price',
        'stop_loss_price',
        'stop_loss_type',
        'stop_loss_percentage',
        'stop_loss_action',
        'trailing_stop_peak',
        'take_profit_price',
        'take_profit_action',
        'status',
        'exit_reason',
        'realized_pnl',
        'unrealized_pnl',
        'entry_order_id',
        'exit_order_id',
        'entry_time',
        'exit_time',
        'metadata',
    ];

    protected $casts = [
        'entry_price' => 'decimal:2',
        'current_price' => 'decimal:2',
        'exit_price' => 'decimal:2',
        'stop_loss_price' => 'decimal:2',
        'stop_loss_percentage' => 'decimal:2',
        'trailing_stop_peak' => 'decimal:2',
        'take_profit_price' => 'decimal:2',
        'realized_pnl' => 'decimal:2',
        'unrealized_pnl' => 'decimal:2',
        'entry_time' => 'datetime',
        'exit_time' => 'datetime',
        'metadata' => 'array',
    ];

    /**
     * Boot the model and register event listeners for automatic trade logging.
     */
    protected static function boot()
    {
        parent::boot();

        // Log trade when position is opened
        static::created(function ($position) {
            if ($position->entry_time) {
                TradeLog::create([
                    'user_id' => $position->user_id,
                    'position_id' => $position->id,
                    'bot_session_id' => $position->bot_session_id,
                    'symbol' => $position->stock->symbol ?? 'UNKNOWN',
                    'action' => $position->type === 'long' ? 'buy' : 'sell',
                    'type' => 'open', // Position opening trade
                    'quantity' => $position->quantity,
                    'price' => $position->entry_price,
                    'total_value' => $position->quantity * $position->entry_price,
                    'fees' => 0, // Can be calculated based on broker fees
                    'order_id' => $position->entry_order_id,
                    'status' => 'executed',
                    'execution_method' => $position->bot_session_id ? 'bot' : 'manual',
                    'executed_at' => $position->entry_time,
                    'notes' => $position->metadata['entry_notes'] ?? null,
                    'metadata' => [
                        'stop_loss_price' => $position->stop_loss_price,
                        'take_profit_price' => $position->take_profit_price,
                        'position_type' => $position->type,
                        'order_type' => $position->metadata['order_type'] ?? 'market', // Store order type in metadata
                    ],
                ]);
            }
        });

        // Log trade when position is closed
        static::updated(function ($position) {
            if ($position->isDirty('status') && $position->status === 'closed' && $position->exit_time) {
                $realizedPnl = $position->realized_pnl ?? 0;
                $totalInvestment = $position->quantity * $position->entry_price;
                $pnlPercent = $totalInvestment > 0 ? ($realizedPnl / $totalInvestment) * 100 : 0;

                TradeLog::create([
                    'user_id' => $position->user_id,
                    'position_id' => $position->id,
                    'bot_session_id' => $position->bot_session_id,
                    'symbol' => $position->stock->symbol ?? 'UNKNOWN',
                    'action' => $position->type === 'long' ? 'sell' : 'buy',
                    'type' => 'close', // Position closing trade
                    'quantity' => $position->quantity,
                    'price' => $position->exit_price,
                    'total_value' => $position->quantity * $position->exit_price,
                    'fees' => 0, // Can be calculated based on broker fees
                    'realized_pnl' => $realizedPnl,
                    'realized_pnl_percent' => $pnlPercent,
                    'order_id' => $position->exit_order_id,
                    'status' => 'executed',
                    'execution_method' => $position->bot_session_id ? 'bot' : 'manual',
                    'executed_at' => $position->exit_time,
                    'notes' => $position->metadata['exit_notes'] ?? ($position->exit_reason ? "Exit reason: {$position->exit_reason}" : null),
                    'tags' => $position->exit_reason ? [$position->exit_reason] : [],
                    'metadata' => [
                        'entry_price' => $position->entry_price,
                        'exit_price' => $position->exit_price,
                        'position_type' => $position->type,
                        'exit_reason' => $position->exit_reason,
                        'holding_period' => $position->entry_time->diffInDays($position->exit_time),
                    ],
                ]);
            }
        });
    }

    /**
     * Get the user that owns the position.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the portfolio this position belongs to.
     */
    public function portfolio(): BelongsTo
    {
        return $this->belongsTo(Portfolio::class);
    }

    /**
     * Get the stock for this position.
     */
    public function stock(): BelongsTo
    {
        return $this->belongsTo(Stock::class);
    }

    /**
     * Get the bot session that created this position.
     */
    public function botSession(): BelongsTo
    {
        return $this->belongsTo(BotSession::class);
    }

    /**
     * Scope for active positions.
     */
    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    /**
     * Scope for positions with stop loss.
     */
    public function scopeWithStopLoss($query)
    {
        return $query->whereNotNull('stop_loss_price');
    }

    /**
     * Scope for long positions.
     */
    public function scopeLong($query)
    {
        return $query->where('type', 'long');
    }

    /**
     * Scope for short positions.
     */
    public function scopeShort($query)
    {
        return $query->where('type', 'short');
    }

    /**
     * Calculate current market value.
     */
    public function getMarketValueAttribute(): float
    {
        return $this->quantity * ($this->current_price ?? $this->entry_price);
    }

    /**
     * Calculate position size as percentage of portfolio.
     */
    public function getPositionSizeAttribute(): float
    {
        if (!$this->portfolio) {
            return 0;
        }

        $portfolioValue = $this->portfolio->total_value;
        return $portfolioValue > 0 ? ($this->market_value / $portfolioValue) * 100 : 0;
    }

    /**
     * Check if stop loss should be triggered.
     */
    public function shouldTriggerStopLoss(float $currentPrice): bool
    {
        if (!$this->stop_loss_price) {
            return false;
        }

        if ($this->type === 'long') {
            return $currentPrice <= $this->stop_loss_price;
        } else {
            return $currentPrice >= $this->stop_loss_price;
        }
    }

    /**
     * Update trailing stop loss.
     */
    public function updateTrailingStopLoss(float $currentPrice): void
    {
        if ($this->stop_loss_type !== 'trailing' || !$this->stop_loss_percentage) {
            return;
        }

        if ($this->type === 'long') {
            // For long positions, update peak if current price is higher
            if ($currentPrice > ($this->trailing_stop_peak ?? $this->entry_price)) {
                $this->trailing_stop_peak = $currentPrice;
                $this->stop_loss_price = $currentPrice * (1 - $this->stop_loss_percentage / 100);
                $this->save();
            }
        } else {
            // For short positions, update peak if current price is lower
            if ($currentPrice < ($this->trailing_stop_peak ?? $this->entry_price)) {
                $this->trailing_stop_peak = $currentPrice;
                $this->stop_loss_price = $currentPrice * (1 + $this->stop_loss_percentage / 100);
                $this->save();
            }
        }
    }

    /**
     * Calculate unrealized P&L.
     */
    public function calculateUnrealizedPnl(): float
    {
        if (!$this->current_price || $this->status !== 'active') {
            return 0;
        }

        $priceDiff = $this->current_price - $this->entry_price;

        if ($this->type === 'short') {
            $priceDiff = -$priceDiff;
        }

        return $priceDiff * $this->quantity;
    }

    /**
     * Update position with current market data.
     */
    public function updateWithCurrentPrice(float $currentPrice): void
    {
        $this->current_price = $currentPrice;
        $this->unrealized_pnl = $this->calculateUnrealizedPnl();

        // Update trailing stop loss if applicable
        $this->updateTrailingStopLoss($currentPrice);

        $this->save();
    }
}
