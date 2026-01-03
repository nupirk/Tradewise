<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Portfolio extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'name',
        'description',
        'is_default',
        'settings',
    ];

    protected $casts = [
        'is_default' => 'boolean',
        'settings' => 'array',
    ];

    /**
     * Get the user that owns the portfolio.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the stocks in this portfolio.
     */
    public function stocks(): BelongsToMany
    {
        return $this->belongsToMany(Stock::class, 'portfolio_stocks')
            ->withPivot([
                'target_buy_price',
                'target_sell_price',
                'watch_for_buy',
                'watch_for_sell',
                'notes',
                'alerts_enabled',
                'alert_settings'
            ])
            ->withTimestamps();
    }

    /**
     * Get active positions from this portfolio.
     */
    public function positions(): HasMany
    {
        return $this->hasMany(Position::class);
    }

    /**
     * Get active positions only.
     */
    public function activePositions(): HasMany
    {
        return $this->positions()->where('status', 'active');
    }

    /**
     * Get holdings in this portfolio.
     */
    public function holdings(): HasMany
    {
        return $this->hasMany(PortfolioHolding::class);
    }

    /**
     * Calculate total portfolio value.
     */
    public function getTotalValueAttribute(): float
    {
        return $this->activePositions->sum(function ($position) {
            return $position->quantity * ($position->current_price ?? $position->entry_price);
        });
    }

    /**
     * Calculate total unrealized P&L.
     */
    public function getTotalPnlAttribute(): float
    {
        return $this->activePositions->sum('unrealized_pnl');
    }

    /**
     * Get portfolio performance percentage.
     */
    public function getPerformancePercentageAttribute(): float
    {
        $totalInvested = $this->activePositions->sum(function ($position) {
            return $position->quantity * $position->entry_price;
        });

        if ($totalInvested == 0) {
            return 0;
        }

        return (($this->total_value - $totalInvested) / $totalInvested) * 100;
    }

    /**
     * Scope for default portfolio.
     */
    public function scopeDefault($query)
    {
        return $query->where('is_default', true);
    }

    /**
     * Add stock to portfolio.
     */
    public function addStock(Stock $stock, array $options = []): void
    {
        $this->stocks()->syncWithoutDetaching([
            $stock->id => [
                'target_price' => $options['target_price'] ?? null,
                'stop_loss_price' => $options['stop_loss_price'] ?? null,
                'notes' => $options['notes'] ?? null,
                'alerts_enabled' => $options['alerts_enabled'] ?? true,
                'alert_settings' => $options['alert_settings'] ?? null,
            ]
        ]);
    }

    /**
     * Remove stock from portfolio.
     */
    public function removeStock(Stock $stock): void
    {
        $this->stocks()->detach($stock->id);
    }
}
