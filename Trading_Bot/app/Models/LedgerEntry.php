<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LedgerEntry extends Model
{
    protected $fillable = [
        'user_id',
        'description',
        'category',
        'debit',
        'credit',
        'date',
        'notes',
    ];

    protected $casts = [
        'debit' => 'decimal:2',
        'credit' => 'decimal:2',
        'date' => 'date',
    ];

    /**
     * Get the user that owns the ledger entry.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Scope a query to only include entries for a specific user.
     */
    public function scopeForUser($query, $userId)
    {
        return $query->where('user_id', $userId);
    }

    /**
     * Calculate balance for a category.
     */
    public static function getBalance($userId, $category = null)
    {
        $query = static::where('user_id', $userId);

        if ($category) {
            $query->where('category', $category);
        }

        return $query->sum('debit') - $query->sum('credit');
    }

    /**
     * Get all balances for a user.
     */
    public static function getAllBalances($userId)
    {
        return [
            'bank' => static::getBalance($userId, 'bank'),
            'stocks' => static::getBalance($userId, 'stocks'),
            'broker' => static::getBalance($userId, 'broker'),
            'total' => static::getBalance($userId),
        ];
    }
}
