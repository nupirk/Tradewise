<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StockIndicator extends Model
{
    protected $fillable = [
        'symbol',
        'date',
        'rsi_14',
        'macd',
        'macd_signal',
        'macd_histogram',
        'sma_20',
        'sma_50',
        'sma_200',
        'ema_12',
        'ema_26',
        'bb_upper',
        'bb_middle',
        'bb_lower',
        'obv',
        'pe_ratio',
        'pb_ratio',
        'eps',
        'dividend_yield',
        'calculated_at',
    ];

    protected $casts = [
        'date' => 'date',
        'rsi_14' => 'decimal:4',
        'macd' => 'decimal:6',
        'macd_signal' => 'decimal:6',
        'macd_histogram' => 'decimal:6',
        'sma_20' => 'decimal:2',
        'sma_50' => 'decimal:2',
        'sma_200' => 'decimal:2',
        'ema_12' => 'decimal:2',
        'ema_26' => 'decimal:2',
        'bb_upper' => 'decimal:2',
        'bb_middle' => 'decimal:2',
        'bb_lower' => 'decimal:2',
        'obv' => 'decimal:2',
        'pe_ratio' => 'decimal:2',
        'pb_ratio' => 'decimal:2',
        'eps' => 'decimal:2',
        'dividend_yield' => 'decimal:4',
        'calculated_at' => 'datetime',
    ];

    /**
     * Get the stock this indicator belongs to
     */
    public function stock(): BelongsTo
    {
        return $this->belongsTo(Stock::class, 'symbol', 'symbol');
    }

    /**
     * Get historical price for this indicator
     */
    public function historicalPrice()
    {
        return $this->hasOne(HistoricalPrice::class, 'symbol', 'symbol')
            ->where('date', $this->date);
    }

    /**
     * Scope to get indicators for a specific symbol
     */
    public function scopeForSymbol($query, string $symbol)
    {
        return $query->where('symbol', $symbol);
    }

    /**
     * Scope to get latest indicators
     */
    public function scopeLatestDate($query)
    {
        return $query->orderBy('date', 'desc');
    }

    /**
     * Check if RSI indicates oversold condition (< 30)
     */
    public function isOversold(): bool
    {
        return $this->rsi_14 !== null && $this->rsi_14 < 30;
    }

    /**
     * Check if RSI indicates overbought condition (> 70)
     */
    public function isOverbought(): bool
    {
        return $this->rsi_14 !== null && $this->rsi_14 > 70;
    }

    /**
     * Check if MACD shows bullish signal (MACD > Signal)
     */
    public function isMACDBullish(): bool
    {
        return $this->macd !== null &&
            $this->macd_signal !== null &&
            $this->macd > $this->macd_signal;
    }
}
