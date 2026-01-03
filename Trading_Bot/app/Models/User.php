<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Fortify\TwoFactorAuthenticatable;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable, TwoFactorAuthenticatable;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'default_portfolio_id',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    /**
     * Get the trading accounts for the user.
     * DEPRECATED: Removed in favor of client-side credential storage.
     */
    // public function tradingAccounts(): HasMany
    // {
    //     return $this->hasMany(TradingAccount::class);
    // }

    /**
     * Get the bot sessions for the user.
     */
    public function botSessions(): HasMany
    {
        return $this->hasMany(BotSession::class);
    }

    /**
     * Get the trade orders for the user.
     */
    public function tradeOrders(): HasMany
    {
        return $this->hasMany(TradeOrder::class);
    }

    /**
     * Get the active trading account.
     * DEPRECATED: Removed in favor of client-side credential storage.
     */
    // public function getActiveTradingAccount(): ?TradingAccount
    // {
    //     return $this->tradingAccounts()
    //         ->where('is_active', true)
    //         ->where('is_verified', true)
    //         ->first();
    // }

    /**
     * Get active bot sessions.
     */
    public function getActiveBotSessions()
    {
        return $this->botSessions()
            ->whereIn('status', ['active', 'starting'])
            ->get();
    }

    /**
     * Check if user has active bot session.
     */
    public function hasActiveBotSession(): bool
    {
        return $this->getActiveBotSessions()->isNotEmpty();
    }

    /**
     * Get the portfolios for the user.
     */
    public function portfolios(): HasMany
    {
        return $this->hasMany(Portfolio::class);
    }

    /**
     * Get the positions for the user.
     */
    public function positions(): HasMany
    {
        return $this->hasMany(Position::class);
    }

    /**
     * Get active positions.
     */
    public function activePositions(): HasMany
    {
        return $this->positions()->where('status', 'active');
    }

    /**
     * Get the default portfolio relationship.
     */
    public function defaultPortfolio(): BelongsTo
    {
        return $this->belongsTo(Portfolio::class, 'default_portfolio_id');
    }

    /**
     * Get the default portfolio instance or null.
     */
    public function getDefaultPortfolioAttribute(): ?Portfolio
    {
        return $this->defaultPortfolio;
    }

    /**
     * Get or create default portfolio.
     */
    public function getOrCreateDefaultPortfolio(): Portfolio
    {
        $portfolio = $this->defaultPortfolio;

        if (!$portfolio) {
            $portfolio = $this->portfolios()->create([
                'name' => 'My Portfolio',
                'description' => 'Default watchlist portfolio',
                'is_default' => true,
            ]);

            // Update the user's default_portfolio_id
            $this->update(['default_portfolio_id' => $portfolio->id]);
        }

        return $portfolio;
    }
}
