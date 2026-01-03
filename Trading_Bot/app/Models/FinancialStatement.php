<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class FinancialStatement extends Model
{
    protected $fillable = [
        'symbol',
        'statement_type',
        'period_end_date',
        'fiscal_year',
        'quarter',
        // Balance Sheet
        'total_assets',
        'current_assets',
        'non_current_assets',
        'total_liabilities',
        'current_liabilities',
        'non_current_liabilities',
        'shareholders_equity',
        // Income Statement
        'revenue',
        'operating_income',
        'net_income',
        'ebitda',
        'eps',
        // Cash Flow
        'operating_cash_flow',
        'investing_cash_flow',
        'financing_cash_flow',
        'free_cash_flow',
        // Ratios
        'roe',
        'roa',
        'debt_to_equity',
        'current_ratio',
        'quick_ratio',
        'profit_margin',
        // Metadata
        'source',
        'notes',
    ];

    protected $casts = [
        'period_end_date' => 'date',
        'total_assets' => 'decimal:2',
        'current_assets' => 'decimal:2',
        'non_current_assets' => 'decimal:2',
        'total_liabilities' => 'decimal:2',
        'current_liabilities' => 'decimal:2',
        'non_current_liabilities' => 'decimal:2',
        'shareholders_equity' => 'decimal:2',
        'revenue' => 'decimal:2',
        'operating_income' => 'decimal:2',
        'net_income' => 'decimal:2',
        'ebitda' => 'decimal:2',
        'eps' => 'decimal:2',
        'operating_cash_flow' => 'decimal:2',
        'investing_cash_flow' => 'decimal:2',
        'financing_cash_flow' => 'decimal:2',
        'free_cash_flow' => 'decimal:2',
        'roe' => 'decimal:4',
        'roa' => 'decimal:4',
        'debt_to_equity' => 'decimal:4',
        'current_ratio' => 'decimal:4',
        'quick_ratio' => 'decimal:4',
        'profit_margin' => 'decimal:4',
    ];

    /**
     * Get the stock this statement belongs to
     */
    public function stock(): BelongsTo
    {
        return $this->belongsTo(Stock::class, 'symbol', 'symbol');
    }

    /**
     * Scope quarterly statements
     */
    public function scopeQuarterly($query)
    {
        return $query->where('statement_type', 'quarterly');
    }

    /**
     * Scope annual statements
     */
    public function scopeAnnual($query)
    {
        return $query->where('statement_type', 'annual');
    }

    /**
     * Scope for specific fiscal year
     */
    public function scopeFiscalYear($query, string $year)
    {
        return $query->where('fiscal_year', $year);
    }

    /**
     * Calculate all ratios from raw financial data
     */
    public function calculateRatios(): void
    {
        // ROE (Return on Equity)
        if ($this->net_income && $this->shareholders_equity && $this->shareholders_equity != 0) {
            $this->roe = ($this->net_income / $this->shareholders_equity) * 100;
        }

        // ROA (Return on Assets)
        if ($this->net_income && $this->total_assets && $this->total_assets != 0) {
            $this->roa = ($this->net_income / $this->total_assets) * 100;
        }

        // Debt to Equity
        if ($this->total_liabilities && $this->shareholders_equity && $this->shareholders_equity != 0) {
            $this->debt_to_equity = $this->total_liabilities / $this->shareholders_equity;
        }

        // Current Ratio
        if ($this->current_assets && $this->current_liabilities && $this->current_liabilities != 0) {
            $this->current_ratio = $this->current_assets / $this->current_liabilities;
        }

        // Profit Margin
        if ($this->net_income && $this->revenue && $this->revenue != 0) {
            $this->profit_margin = ($this->net_income / $this->revenue) * 100;
        }
    }
}
