<?php

namespace App\Services;

use App\Models\Portfolio;
use App\Models\Stock;
use App\Models\BotSession;
use App\Jobs\ExecuteTargetTrade;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Notification;
use App\Notifications\TargetPriceReached;

class PortfolioTargetMonitorService
{
    private PriceCacheService $priceCacheService;
    private string $fastapiUrl;

    public function __construct(PriceCacheService $priceCacheService)
    {
        $this->priceCacheService = $priceCacheService;
        $this->fastapiUrl = config('services.fastapi.url', 'http://127.0.0.1:8001');
    }

    /**
     * Monitor all portfolio target prices and execute trades when reached.
     */
    public function monitorTargets(): array
    {
        $results = [
            'checked' => 0,
            'sell_triggered' => 0,
            'buy_triggered' => 0,
            'errors' => 0,
        ];

        try {
            // Get price cache
            $priceCache = $this->priceCacheService->getPriceCache();

            if (empty($priceCache)) {
                Log::warning('PortfolioTargetMonitor: Price cache is empty, skipping check');
                return $results;
            }

            // Check target sell prices
            $sellResults = $this->checkTargetSellPrices($priceCache);
            $results['sell_triggered'] = $sellResults['triggered'];
            $results['errors'] += $sellResults['errors'];

            // Check target buy prices
            $buyResults = $this->checkTargetBuyPrices($priceCache);
            $results['buy_triggered'] = $buyResults['triggered'];
            $results['errors'] += $buyResults['errors'];

            $results['checked'] = $sellResults['checked'] + $buyResults['checked'];

            if ($results['sell_triggered'] > 0 || $results['buy_triggered'] > 0) {
                Log::info('PortfolioTargetMonitor: Targets triggered', $results);
            }

            return $results;
        } catch (\Exception $e) {
            Log::error('PortfolioTargetMonitor: Error monitoring targets', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            $results['errors']++;
            return $results;
        }
    }

    /**
     * Check all stocks with target sell prices enabled.
     */
    private function checkTargetSellPrices(array $priceCache): array
    {
        $results = ['checked' => 0, 'triggered' => 0, 'errors' => 0];

        // Get all portfolio-stock relationships with sell targets enabled
        // Optimized: Use eager loading and proper indexes
        $watchedStocks = DB::table('portfolio_stocks')
            ->join('stocks', 'portfolio_stocks.stock_id', '=', 'stocks.id')
            ->join('portfolios', 'portfolio_stocks.portfolio_id', '=', 'portfolios.id')
            ->leftJoin('bot_sessions', function ($join) {
                $join->on('portfolios.user_id', '=', 'bot_sessions.user_id')
                    ->where('bot_sessions.status', '=', 'active');
            })
            ->leftJoin('positions', function ($join) {
                $join->on('portfolios.user_id', '=', 'positions.user_id')
                    ->on('portfolio_stocks.stock_id', '=', 'positions.stock_id')
                    ->where('positions.status', '=', 'active');
            })
            ->where('portfolio_stocks.watch_for_sell', true)
            ->whereNotNull('portfolio_stocks.target_sell_price')
            ->where('stocks.is_active', true)
            ->select(
                'portfolio_stocks.portfolio_id',
                'portfolio_stocks.stock_id',
                'portfolio_stocks.target_sell_price',
                'stocks.symbol',
                'stocks.name as stock_name',
                'portfolios.user_id',
                'portfolios.name as portfolio_name',
                'bot_sessions.id as session_id',
                'positions.quantity as position_quantity'
            )
            ->get();

        $results['checked'] = $watchedStocks->count();

        foreach ($watchedStocks as $watch) {
            $symbol = strtoupper($watch->symbol);
            $priceData = $priceCache[$symbol] ?? null;

            if (!$priceData) {
                continue;
            }

            $currentPrice = (float) ($priceData['price'] ?? 0);
            $targetPrice = (float) $watch->target_sell_price;

            if (!$currentPrice || !$targetPrice) {
                continue;
            }

            // Check if target sell price is reached (current price >= target)
            if ($currentPrice >= $targetPrice) {
                Log::info('🎯 TARGET SELL PRICE REACHED', [
                    'symbol' => $symbol,
                    'portfolio' => $watch->portfolio_name,
                    'current_price' => $currentPrice,
                    'target_price' => $targetPrice,
                ]);

                try {
                    // Dispatch to queue for async execution
                    $quantity = $watch->position_quantity ?? 100;

                    ExecuteTargetTrade::dispatch(
                        $watch->user_id,
                        $watch->portfolio_id,
                        $watch->stock_id,
                        $symbol,
                        'sell',
                        $currentPrice,
                        $targetPrice,
                        $quantity,
                        $watch->session_id
                    )->onQueue('trades');

                    $results['triggered']++;
                } catch (\Exception $e) {
                    Log::error('Failed to queue sell target', [
                        'symbol' => $symbol,
                        'error' => $e->getMessage()
                    ]);
                    $results['errors']++;
                }
            }
        }

        return $results;
    }

    /**
     * Check all stocks with target buy prices enabled.
     */
    private function checkTargetBuyPrices(array $priceCache): array
    {
        $results = ['checked' => 0, 'triggered' => 0, 'errors' => 0];

        // Get all portfolio-stock relationships with buy targets enabled
        // Optimized: Use eager loading and proper indexes
        $watchedStocks = DB::table('portfolio_stocks')
            ->join('stocks', 'portfolio_stocks.stock_id', '=', 'stocks.id')
            ->join('portfolios', 'portfolio_stocks.portfolio_id', '=', 'portfolios.id')
            ->leftJoin('bot_sessions', function ($join) {
                $join->on('portfolios.user_id', '=', 'bot_sessions.user_id')
                    ->where('bot_sessions.status', '=', 'active');
            })
            ->where('portfolio_stocks.watch_for_buy', true)
            ->whereNotNull('portfolio_stocks.target_buy_price')
            ->where('stocks.is_active', true)
            ->select(
                'portfolio_stocks.portfolio_id',
                'portfolio_stocks.stock_id',
                'portfolio_stocks.target_buy_price',
                'stocks.symbol',
                'stocks.name as stock_name',
                'portfolios.user_id',
                'portfolios.name as portfolio_name',
                'bot_sessions.id as session_id'
            )
            ->get();

        $results['checked'] = $watchedStocks->count();

        foreach ($watchedStocks as $watch) {
            $symbol = strtoupper($watch->symbol);
            $priceData = $priceCache[$symbol] ?? null;

            if (!$priceData) {
                continue;
            }

            $currentPrice = (float) ($priceData['price'] ?? 0);
            $targetPrice = (float) $watch->target_buy_price;

            if (!$currentPrice || !$targetPrice) {
                continue;
            }

            // Check if target buy price is reached (current price <= target)
            if ($currentPrice <= $targetPrice) {
                Log::info('🎯 TARGET BUY PRICE REACHED', [
                    'symbol' => $symbol,
                    'portfolio' => $watch->portfolio_name,
                    'current_price' => $currentPrice,
                    'target_price' => $targetPrice,
                ]);

                try {
                    // Dispatch to queue for async execution
                    ExecuteTargetTrade::dispatch(
                        $watch->user_id,
                        $watch->portfolio_id,
                        $watch->stock_id,
                        $symbol,
                        'buy',
                        $currentPrice,
                        $targetPrice,
                        100, // Default quantity for buys
                        $watch->session_id
                    )->onQueue('trades');

                    $results['triggered']++;
                } catch (\Exception $e) {
                    Log::error('Failed to queue buy target', [
                        'symbol' => $symbol,
                        'error' => $e->getMessage()
                    ]);
                    $results['errors']++;
                }
            }
        }

        return $results;
    }

    /**
     * Execute sell order when target sell price is reached.
     */
    private function executeSellTarget($watch, float $currentPrice): void
    {
        $user = \App\Models\User::find($watch->user_id);

        if (!$user) {
            throw new \Exception('User not found');
        }

        // Get user's active bot session
        $session = $user->botSessions()
            ->where('status', 'active')
            ->latest()
            ->first();

        if (!$session) {
            // Send notification only - no active session to execute trade
            $this->sendTargetReachedNotification(
                $user,
                $watch,
                $currentPrice,
                'sell',
                'No active trading session'
            );
            return;
        }

        // Determine quantity to sell
        // Check if user has an active position for this stock
        $position = $user->activePositions()
            ->whereHas('stock', function ($query) use ($watch) {
                $query->where('symbol', $watch->symbol);
            })
            ->first();

        $quantity = $position ? $position->quantity : 100; // Default to 100 if no position

        // Execute sell order via FastAPI
        $response = Http::timeout(30)->post("{$this->fastapiUrl}/trading/execute-command", [
            'user_id' => $user->id,
            'session_id' => $session->id,
            'message' => "sell {$quantity} {$watch->symbol}",
            'auto_execute' => true,
            'source' => 'portfolio_target_monitor'
        ]);

        if ($response->successful()) {
            $result = $response->json();

            Log::info('✅ Target sell order executed', [
                'symbol' => $watch->symbol,
                'quantity' => $quantity,
                'price' => $currentPrice,
                'user_id' => $user->id,
                'result' => $result
            ]);

            // Disable watch after successful execution
            DB::table('portfolio_stocks')
                ->where('portfolio_id', $watch->portfolio_id)
                ->where('stock_id', $watch->stock_id)
                ->update([
                    'watch_for_sell' => false,
                    'updated_at' => now()
                ]);

            // Send success notification
            $this->sendTargetReachedNotification(
                $user,
                $watch,
                $currentPrice,
                'sell',
                'Order executed successfully'
            );
        } else {
            throw new \Exception("Failed to execute trade: " . $response->body());
        }
    }

    /**
     * Execute buy order when target buy price is reached.
     */
    private function executeBuyTarget($watch, float $currentPrice): void
    {
        $user = \App\Models\User::find($watch->user_id);

        if (!$user) {
            throw new \Exception('User not found');
        }

        // Get user's active bot session
        $session = $user->botSessions()
            ->where('status', 'active')
            ->latest()
            ->first();

        if (!$session) {
            // Send notification only - no active session to execute trade
            $this->sendTargetReachedNotification(
                $user,
                $watch,
                $currentPrice,
                'buy',
                'No active trading session'
            );
            return;
        }

        // Default quantity for buy orders
        $quantity = 100;

        // Execute buy order via FastAPI
        $response = Http::timeout(30)->post("{$this->fastapiUrl}/trading/execute-command", [
            'user_id' => $user->id,
            'session_id' => $session->id,
            'message' => "buy {$quantity} {$watch->symbol}",
            'auto_execute' => true,
            'source' => 'portfolio_target_monitor'
        ]);

        if ($response->successful()) {
            $result = $response->json();

            Log::info('✅ Target buy order executed', [
                'symbol' => $watch->symbol,
                'quantity' => $quantity,
                'price' => $currentPrice,
                'user_id' => $user->id,
                'result' => $result
            ]);

            // Disable watch after successful execution
            DB::table('portfolio_stocks')
                ->where('portfolio_id', $watch->portfolio_id)
                ->where('stock_id', $watch->stock_id)
                ->update([
                    'watch_for_buy' => false,
                    'updated_at' => now()
                ]);

            // Send success notification
            $this->sendTargetReachedNotification(
                $user,
                $watch,
                $currentPrice,
                'buy',
                'Order executed successfully'
            );
        } else {
            throw new \Exception("Failed to execute trade: " . $response->body());
        }
    }

    /**
     * Send notification when target price is reached.
     */
    private function sendTargetReachedNotification(
        \App\Models\User $user,
        $watch,
        float $currentPrice,
        string $action,
        string $status
    ): void {
        $targetPrice = $action === 'sell' ? $watch->target_sell_price : $watch->target_buy_price;

        $message = sprintf(
            '🎯 %s TARGET REACHED: %s\nTarget: Rs. %.2f\nCurrent: Rs. %.2f\nPortfolio: %s\nStatus: %s',
            strtoupper($action),
            $watch->symbol,
            $targetPrice,
            $currentPrice,
            $watch->portfolio_name,
            $status
        );

        Log::info('Sending target price notification', [
            'user_id' => $user->id,
            'symbol' => $watch->symbol,
            'action' => $action
        ]);

        // Send WebSocket notification
        try {
            Http::timeout(5)->post("{$this->fastapiUrl}/notifications/send", [
                'user_id' => $user->id,
                'type' => 'target_price_reached',
                'data' => [
                    'symbol' => $watch->symbol,
                    'action' => $action,
                    'target_price' => $targetPrice,
                    'current_price' => $currentPrice,
                    'portfolio' => $watch->portfolio_name,
                    'message' => $message,
                    'status' => $status,
                    'timestamp' => now()->toIso8601String(),
                ]
            ]);
        } catch (\Exception $e) {
            Log::warning('Failed to send WebSocket notification', [
                'error' => $e->getMessage()
            ]);
        }
    }
}
