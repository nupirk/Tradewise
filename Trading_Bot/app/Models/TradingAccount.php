<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Crypt;

class TradingAccount extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'tms_username',
        'tms_password', // This will trigger the mutator to set tms_password_encrypted
        'account_name',
        'is_active',
        'is_verified',
        'last_login_attempt',
        'last_successful_login',
        'settings',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'is_verified' => 'boolean',
        'last_login_attempt' => 'datetime',
        'last_successful_login' => 'datetime',
        'settings' => 'array',
    ];

    protected $hidden = [
        'tms_password_encrypted',
    ];

    /**
     * Get the user that owns the trading account.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the bot sessions for this trading account.
     */
    public function botSessions(): HasMany
    {
        return $this->hasMany(BotSession::class);
    }

    /**
     * Set the TMS password (encrypted).
     */
    public function setTmsPasswordAttribute($value): void
    {
        $this->attributes['tms_password_encrypted'] = Crypt::encryptString($value);
    }

    /**
     * Get the decrypted TMS password.
     */
    public function getTmsPasswordAttribute(): string
    {
        return Crypt::decryptString($this->attributes['tms_password_encrypted']);
    }

    /**
     * Get the active bot session for this account.
     */
    public function getActiveBotSession(): ?BotSession
    {
        return $this->botSessions()
            ->whereIn('status', ['active', 'starting'])
            ->latest()
            ->first();
    }

    /**
     * Check if account has an active session.
     */
    public function hasActiveSession(): bool
    {
        return $this->getActiveBotSession() !== null;
    }

    /**
     * Update last login attempt.
     */
    public function updateLoginAttempt(): void
    {
        $this->update(['last_login_attempt' => now()]);
    }

    /**
     * Update successful login.
     */
    public function updateSuccessfulLogin(): void
    {
        $this->update([
            'last_successful_login' => now(),
            'is_verified' => true,
        ]);
    }
}
