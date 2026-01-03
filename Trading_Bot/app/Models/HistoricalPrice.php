<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class HistoricalPrice extends Model
{
    protected $fillable = [
        'symbol',
        'date',
        'open',
        'high',
        'low',
        'close',
        'volume',
        'turnover',
        'transactions',
        'market_cap',
        'prev_close',
        'change',
        'change_percent',
    ];

    protected $casts = [
        'date' => 'date',
        'open' => 'decimal:2',
        'high' => 'decimal:2',
        'low' => 'decimal:2',
        'close' => 'decimal:2',
        'turnover' => 'decimal:2',
        'market_cap' => 'decimal:2',
        'prev_close' => 'decimal:2',
        'change' => 'decimal:2',
        'change_percent' => 'decimal:4',
    ];

    /**
     * Get the stock this price belongs to
     */
    public function stock(): BelongsTo
    {
        return $this->belongsTo(Stock::class, 'symbol', 'symbol');
    }

    /**
     * Get indicators for this date
     */
    public function indicator()
    {
        return $this->hasOne(StockIndicator::class, 'symbol', 'symbol')
            ->where('date', $this->date);
    }

    /**
     * Scope to get prices for a specific symbol
     */
    public function scopeForSymbol($query, string $symbol)
    {
        return $query->where('symbol', $symbol);
    }

    /**
     * Scope to get prices between dates
     */
    public function scopeBetweenDates($query, $startDate, $endDate)
    {
        return $query->whereBetween('date', [$startDate, $endDate]);
    }

    /**
     * Scope to get latest prices
     */
    public function scopeLatest($query, int $days = 30)
    {
        return $query->where('date', '>=', now()->subDays($days));
    }
}
