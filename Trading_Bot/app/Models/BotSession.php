<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class BotSession extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        // 'trading_account_id', // Removed - using client-side TMS sessions
        'tms_username', // Added for reference
        'session_id',
        'fastapi_session_id',
        'status',
        'is_logged_in',
        'current_symbol',
        'session_data',
        'started_at',
        'stopped_at',
        'last_activity',
        'error_message',
    ];

    protected $casts = [
        'is_logged_in' => 'boolean',
        'session_data' => 'array',
        'started_at' => 'datetime',
        'stopped_at' => 'datetime',
        'last_activity' => 'datetime',
    ];

    /**
     * Boot the model.
     */
    protected static function boot()
    {
        parent::boot();

        static::creating(function ($session) {
            if (empty($session->session_id)) {
                $session->session_id = Str::uuid();
            }
        });
    }

    /**
     * Get the user that owns the bot session.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the trading account for this session.
     * DEPRECATED: Removed in favor of client-side credential storage.
     */
    // public function tradingAccount(): BelongsTo
    // {
    //     return $this->belongsTo(TradingAccount::class);
    // }

    /**
     * Get the trade orders for this session.
     */
    public function tradeOrders(): HasMany
    {
        return $this->hasMany(TradeOrder::class);
    }

    /**
     * Check if session is active.
     */
    public function isActive(): bool
    {
        return $this->status === 'active';
    }

    /**
     * Check if session is logged in.
     */
    public function isLoggedIn(): bool
    {
        return $this->is_logged_in;
    }

    /**
     * Start the session.
     */
    public function start(): void
    {
        $this->update([
            'status' => 'starting',
            'started_at' => now(),
            'last_activity' => now(),
        ]);
    }

    /**
     * Activate the session.
     */
    public function activate(): void
    {
        $this->update([
            'status' => 'active',
            'last_activity' => now(),
        ]);
    }

    /**
     * Stop the session.
     */
    public function stop(): void
    {
        $this->update([
            'status' => 'stopped',
            'stopped_at' => now(),
            'is_logged_in' => false,
        ]);
    }

    /**
     * Mark session as error.
     */
    public function markAsError(string $message): void
    {
        $this->update([
            'status' => 'error',
            'error_message' => $message,
            'is_logged_in' => false,
        ]);
    }

    /**
     * Update login status.
     */
    public function updateLoginStatus(bool $isLoggedIn): void
    {
        $this->update([
            'is_logged_in' => $isLoggedIn,
            'last_activity' => now(),
        ]);

        if ($isLoggedIn) {
            $this->tradingAccount->updateSuccessfulLogin();
        }
    }

    /**
     * Update activity.
     */
    public function updateActivity(): void
    {
        $this->update(['last_activity' => now()]);
    }

    /**
     * Set current symbol.
     */
    public function setCurrentSymbol(string $symbol): void
    {
        $this->update([
            'current_symbol' => strtoupper($symbol),
            'last_activity' => now(),
        ]);
    }

    /**
     * Get session duration in minutes.
     */
    public function getDurationInMinutes(): ?int
    {
        if (!$this->started_at) {
            return null;
        }

        $endTime = $this->stopped_at ?? now();
        return $this->started_at->diffInMinutes($endTime);
    }

    /**
     * Check if session is stale (no activity for 30 minutes).
     */
    public function isStale(): bool
    {
        if (!$this->last_activity) {
            return true;
        }

        return $this->last_activity->diffInMinutes(now()) > 30;
    }

    /**
     * Scope for active sessions.
     */
    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    /**
     * Scope for sessions by user.
     */
    public function scopeForUser($query, $userId)
    {
        return $query->where('user_id', $userId);
    }
}
