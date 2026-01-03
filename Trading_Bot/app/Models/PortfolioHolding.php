<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PortfolioHolding extends Model
{
    use HasFactory;

    protected $fillable = [
        'portfolio_id',
        'stock_id',
        'quantity',
        'entry_price',
        'purchased_at',
        'notes',
    ];

    protected $casts = [
        'quantity' => 'decimal:4',
        'entry_price' => 'decimal:4',
        'purchased_at' => 'datetime',
    ];

    protected $appends = ['cost_basis'];

    public function portfolio(): BelongsTo
    {
        return $this->belongsTo(Portfolio::class);
    }

    public function stock(): BelongsTo
    {
        return $this->belongsTo(Stock::class);
    }

    public function getCostBasisAttribute(): float
    {
        return (float)$this->quantity * (float)$this->entry_price;
    }

    public function calculatePnL(?float $currentPrice): array
    {
        if ($currentPrice === null) {
            return [
                'current_value' => 0,
                'pl' => 0,
                'pl_percent' => 0,
            ];
        }

        $currentValue = (float)$this->quantity * $currentPrice;
        $pl = $currentValue - $this->cost_basis;
        $plPercent = $this->cost_basis > 0 ? ($pl / $this->cost_basis) * 100 : 0;

        return [
            'current_value' => $currentValue,
            'pl' => $pl,
            'pl_percent' => $plPercent,
        ];
    }
}
