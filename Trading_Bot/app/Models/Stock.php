<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Stock extends Model
{
    use HasFactory;

    protected $fillable = [
        'symbol',
        'name',
        'sector',
        'exchange',
        'market_cap',
        'shares_outstanding',
        'is_active',
        'metadata',
        // Fundamental data
        'market_price',
        'week_52_high',
        'week_52_low',
        'eps',
        'eps_fy',
        'pe_ratio',
        'book_value',
        'pbv',
        'dividend_percent',
        'dividend_fy',
        'bonus_percent',
        'right_share',
        'day_120_average',
        'day_180_average',
        'day_30_avg_volume',
        'year_1_yield',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'metadata' => 'array',
        'market_cap' => 'decimal:2',
    ];

    /**
     * Get portfolios that include this stock.
     */
    public function portfolios(): BelongsToMany
    {
        return $this->belongsToMany(Portfolio::class, 'portfolio_stocks')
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
     * Get all positions for this stock.
     */
    public function positions(): HasMany
    {
        return $this->hasMany(Position::class);
    }

    /**
     * Get active positions for this stock.
     */
    public function activePositions(): HasMany
    {
        return $this->positions()->where('status', 'active');
    }

    /**
     * Get market data for this stock.
     */
    public function marketData(): HasMany
    {
        return $this->hasMany(MarketData::class, 'symbol', 'symbol');
    }

    /**
     * Get latest market data.
     */
    public function latestMarketData()
    {
        return $this->marketData()->latest('market_date')->first();
    }

    /**
     * Get current price from latest market data.
     */
    public function getCurrentPriceAttribute(): ?float
    {
        $latestData = $this->latestMarketData();
        return $latestData ? $latestData->price : null;
    }

    /**
     * Scope for active stocks only.
     */
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    /**
     * Scope for specific sector.
     */
    public function scopeSector($query, string $sector)
    {
        return $query->where('sector', $sector);
    }

    /**
     * Search stocks by symbol or name.
     */
    public function scopeSearch($query, string $search)
    {
        return $query->where(function ($q) use ($search) {
            $q->where('symbol', 'like', "%{$search}%")
                ->orWhere('name', 'like', "%{$search}%");
        });
    }

    /**
     * Get popular stocks (most tracked in portfolios).
     */
    public static function popular(int $limit = 10)
    {
        return self::withCount('portfolios')
            ->orderBy('portfolios_count', 'desc')
            ->limit($limit)
            ->get();
    }
}
