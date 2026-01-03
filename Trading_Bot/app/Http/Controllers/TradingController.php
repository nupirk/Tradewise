<?php

namespace App\Http\Controllers;

use App\Models\Stock;
use App\Models\Position;
use App\Models\BotSession;
use App\Models\TradeOrder;
use App\Services\HttpRetryService;
use App\Services\PriceCacheService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Inertia\Inertia;

class TradingController extends Controller
{
    use AuthorizesRequests;

    public function index()
    {
        $user = Auth::user();

        // Get active trading sessions
        // FIXED: Removed tradingAccount relationship (no longer exists)
        $activeSessions = BotSession::where('user_id', $user->id)
            ->where('status', 'active')
            ->get();

        // Get recent positions
        $recentPositions = Position::where('user_id', $user->id)
            ->with('stock')
            ->orderBy('created_at', 'desc')
            ->limit(10)
            ->get();

        // Get available stocks for search
        $availableStocks = Stock::select(['id', 'symbol', 'name'])
            ->where('is_active', true)
            ->orderBy('symbol')
            ->get();

        return Inertia::render('trading/trade/index', [
            'activeSessions' => $activeSessions,
            'recentPositions' => $recentPositions,
            'availableStocks' => $availableStocks,
        ]);
    }

    public function searchStocks(Request $request)
    {
        $query = $request->get('query', '');

        $stocks = Stock::where('symbol', 'LIKE', "%{$query}%")
            ->orWhere('name', 'LIKE', "%{$query}%")
            ->where('is_active', true)
            ->select(['id', 'symbol', 'name'])
            ->limit(10)
            ->get();

        return response()->json($stocks);
    }

    public function getStockPrice(Request $request, $symbol)
    {
        try {
            // First try to get from price cache (most up-to-date)
            $priceCacheService = app(PriceCacheService::class);
            $priceData = $priceCacheService->getSymbolPrice($symbol);

            if ($priceData) {
                // Parse string values from price_cache.json
                $ltp = (float) str_replace(',', '', $priceData['ltp'] ?? '0');
                $change = (float) str_replace(',', '', $priceData['change'] ?? '0');
                $volume = (int) str_replace(',', '', $priceData['volume'] ?? '0');

                return response()->json([
                    'success' => true,
                    'price' => $ltp,
                    'change_percent' => $change,
                    'volume' => $volume,
                    'last_updated' => now()->toDateTimeString(),
                ]);
            }

            // Fallback to database market data
            $stock = Stock::where('symbol', $symbol)
                ->with(['marketData' => function ($query) {
                    $query->latest('market_date')->limit(1);
                }])
                ->first();

            if ($stock && $stock->marketData->isNotEmpty()) {
                $marketData = $stock->marketData->first();
                return response()->json([
                    'success' => true,
                    'price' => (float) $marketData->price,
                    'change_percent' => (float) $marketData->change_percent,
                    'volume' => (int) $marketData->volume,
                    'last_updated' => $marketData->market_date,
                ]);
            }

            return response()->json(['success' => false, 'message' => 'Price not available'], 404);
        } catch (\Exception $e) {
            Log::error('Error fetching stock price', ['symbol' => $symbol, 'error' => $e->getMessage()]);
            return response()->json(['success' => false, 'message' => 'Error fetching price'], 500);
        }
    }

    public function executeTrade(Request $request)
    {
        $request->validate([
            'session_id' => 'required|exists:bot_sessions,id',
            'symbol' => 'required|string|max:10',
            'quantity' => 'required|integer|min:1',
            'price' => 'nullable|numeric|min:0',
            'action' => 'required|in:buy,sell',
            'order_type' => 'required|in:market,limit',
            'stop_loss_price' => 'nullable|numeric|min:0',
            'stop_loss_type' => 'nullable|in:fixed,percentage,trailing',
            'stop_loss_action' => 'nullable|in:auto,notify,both',
            'stop_loss_percentage' => 'nullable|numeric|min:0|max:100',
            'take_profit_price' => 'nullable|numeric|min:0',
            'take_profit_action' => 'nullable|in:auto,notify,both',
        ]);

        $user = Auth::user();

        // Verify session belongs to user
        $session = BotSession::where('id', $request->session_id)
            ->where('user_id', $user->id)
            ->where('status', 'active')
            ->first();

        if (!$session) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid or inactive trading session'
            ], 403);
        }

        try {
            // Get or create stock record
            $stock = Stock::firstOrCreate(
                ['symbol' => strtoupper($request->symbol)],
                ['name' => strtoupper($request->symbol) . ' Ltd', 'is_active' => true]
            );

            // Execute trade via FastAPI
            $tradeData = [
                'action' => strtoupper($request->action),
                'symbol' => $request->symbol,
                'quantity' => $request->quantity,
            ];

            // Add price for limit orders
            if ($request->order_type === 'limit' && $request->price) {
                $tradeData['price'] = $request->price;
            }

            $fastapiUrl = config('services.fastapi.url', 'http://127.0.0.1:8001');

            $response = HttpRetryService::withCircuitBreaker(
                'fastapi-trade',
                fn() => Http::timeout(30)->post("{$fastapiUrl}/sessions/{$session->fastapi_session_id}/trade", $tradeData)
            );

            if ($response->successful()) {
                $result = $response->json();

                // Check if FastAPI actually succeeded
                if (!isset($result['success']) || !$result['success']) {
                    return response()->json([
                        'success' => false,
                        'message' => $result['message'] ?? 'Trade execution failed on TMS'
                    ], 400);
                }

                // Check if result contains error message
                $resultMessage = is_string($result['result'] ?? '') ? $result['result'] : '';
                if (stripos($resultMessage, 'error') !== false) {
                    return response()->json([
                        'success' => false,
                        'message' => $resultMessage
                    ], 400);
                }

                $filledPrice = (float) ($result['data']['price'] ?? $request->price ?? 0);

                // Create position record with actual filled price and correct columns
                $position = Position::create([
                    'user_id' => $user->id,
                    'stock_id' => $stock->id,
                    'bot_session_id' => $session->id,
                    'type' => $request->action === 'buy' ? 'long' : 'short',
                    'quantity' => $request->quantity,
                    'entry_price' => $filledPrice,
                    'current_price' => $filledPrice,
                    'status' => 'active',
                    'stop_loss_price' => $request->stop_loss_price,
                    'stop_loss_type' => $request->stop_loss_type,
                    'stop_loss_action' => $request->stop_loss_action ?: 'auto',
                    'stop_loss_percentage' => $request->stop_loss_percentage,
                    'take_profit_price' => $request->take_profit_price,
                    'take_profit_action' => $request->take_profit_action ?: 'auto',
                    'entry_time' => now(),
                ]);

                // ✅ ADD TO STOP LOSS MONITORING (if stop loss or take profit is set)
                if ($request->stop_loss_price || $request->filled('take_profit_price')) {
                    try {
                        $monitoringData = [
                            'id' => $position->id,
                            'symbol' => $stock->symbol,
                            'type' => $request->action === 'buy' ? 'long' : 'short',
                            'quantity' => $request->quantity,
                            'entry_price' => $filledPrice,
                            'session_id' => $session->fastapi_session_id,
                        ];

                        // Add stop loss details if provided
                        if ($request->stop_loss_price) {
                            $monitoringData['stop_loss_price'] = (float) $request->stop_loss_price;
                            $monitoringData['stop_loss_type'] = $request->stop_loss_type ?: 'fixed';
                            $monitoringData['stop_loss_action'] = $request->stop_loss_action ?: 'auto';

                            // Add percentage if trailing stop
                            if ($request->stop_loss_type === 'trailing' && $request->filled('stop_loss_percentage')) {
                                $monitoringData['stop_loss_percentage'] = (float) $request->stop_loss_percentage;
                            }
                        }

                        // Add take profit if provided
                        if ($request->filled('take_profit_price')) {
                            $monitoringData['take_profit_price'] = (float) $request->take_profit_price;
                            $monitoringData['take_profit_action'] = $request->take_profit_action ?: 'auto';
                        }

                        // Send to FastAPI stop loss monitoring
                        $monitorResponse = Http::timeout(5)->post(
                            config('app.fastapi_url') . '/positions/monitor',
                            $monitoringData
                        );

                        if ($monitorResponse->successful()) {
                            Log::info('Position added to stop loss monitoring', [
                                'position_id' => $position->id,
                                'monitoring_data' => $monitoringData
                            ]);
                        } else {
                            Log::warning('Failed to add position to stop loss monitoring', [
                                'position_id' => $position->id,
                                'response' => $monitorResponse->body()
                            ]);
                        }
                    } catch (\Exception $e) {
                        Log::error('Stop loss monitoring error', [
                            'position_id' => $position->id,
                            'error' => $e->getMessage()
                        ]);
                        // Don't fail the trade if monitoring fails
                    }
                }

                Log::info('Trade executed successfully', [
                    'user_id' => $user->id,
                    'position_id' => $position->id,
                    'trade_data' => $tradeData,
                    'fastapi_response' => $result
                ]);

                return response()->json([
                    'success' => true,
                    'message' => "Trade executed: {$request->action} {$request->quantity} shares of {$request->symbol}",
                    'position' => $position,
                    'trade_result' => $result
                ]);
            } else {
                Log::error('FastAPI trade execution failed', [
                    'response_status' => $response->status(),
                    'response_body' => $response->body(),
                    'trade_data' => $tradeData
                ]);

                return response()->json([
                    'success' => false,
                    'message' => 'Trade execution failed: ' . $response->body()
                ], 500);
            }
        } catch (\Exception $e) {
            Log::error('Trade execution error', [
                'user_id' => $user->id,
                'trade_data' => $request->all(),
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Trade execution failed: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Dashboard - Show real trading data
     */
    public function dashboard()
    {
        $user = Auth::user();

        // Use PortfolioService to get accurate portfolio data including holdings
        $portfolioService = app(\App\Services\PortfolioService::class);
        $portfolioSummary = $portfolioService->getPortfolioSummary($user);

        // Get active bot sessions
        $activeSessions = BotSession::where('user_id', $user->id)
            ->where('status', 'active')
            ->get();

        // Get all bot sessions for statistics
        $totalSessions = BotSession::where('user_id', $user->id)->count();

        // Get trade orders with statistics
        /** @phpstan-ignore-next-line */
        $totalOrders = TradeOrder::where('user_id', $user->id)->count();
        /** @phpstan-ignore-next-line */
        $executedOrders = TradeOrder::where('user_id', $user->id)->where('status', 'executed')->count();
        /** @phpstan-ignore-next-line */
        $pendingOrders = TradeOrder::where('user_id', $user->id)->where('status', 'pending')->count();
        /** @phpstan-ignore-next-line */
        $failedOrders = TradeOrder::where('user_id', $user->id)->where('status', 'failed')->count();

        // Get recent orders
        /** @phpstan-ignore-next-line */
        $recentOrders = TradeOrder::where('user_id', $user->id)
            ->with(['botSession'])
            ->latest()
            ->limit(10)
            ->get();

        // Use portfolio summary data
        $portfolioValue = $portfolioSummary['total_value'];
        $totalInvested = $portfolioSummary['total_cost'];
        $dailyChange = $portfolioSummary['total_pl'];
        $dailyChangePercent = $portfolioSummary['total_pl_percent'];

        // Get positions with live prices from portfolio service
        $positions = $portfolioService->getPositionsWithLivePrices($user);

        // Get most active stocks
        /** @phpstan-ignore-next-line */
        $topStocks = TradeOrder::where('user_id', $user->id)
            ->selectRaw("symbol, COUNT(*) as trade_count, SUM(CASE WHEN status = 'executed' THEN 1 ELSE 0 END) as executed_count")
            ->groupBy('symbol')
            ->orderByDesc('trade_count')
            ->limit(5)
            ->get();

        // Calculate average session time
        $completedSessions = BotSession::where('user_id', $user->id)
            ->where('status', 'stopped')
            ->whereNotNull('started_at')
            ->whereNotNull('stopped_at')
            ->get();

        $avgSessionMinutes = 0;
        if ($completedSessions->count() > 0) {
            $totalMinutes = 0;
            foreach ($completedSessions as $session) {
                $totalMinutes += $session->started_at->diffInMinutes($session->stopped_at);
            }
            $avgSessionMinutes = $totalMinutes / $completedSessions->count();
        }

        $avgSessionHours = floor($avgSessionMinutes / 60);
        $avgSessionMins = $avgSessionMinutes % 60;

        // Get watchlist count
        $watchlistCount = \App\Models\Watchlist::where('user_id', $user->id)->count();

        // Analytics: Usage Metrics
        $usageMetrics = [
            ['label' => 'Trading Sessions', 'value' => (string) $totalSessions, 'change' => 0, 'trend' => 'neutral', 'icon' => 'Activity'],
            ['label' => 'Avg Session Time', 'value' => $avgSessionHours . 'h ' . $avgSessionMins . 'm', 'change' => 0, 'trend' => 'neutral', 'icon' => 'Clock'],
            ['label' => 'Trades Executed', 'value' => (string) $executedOrders, 'change' => 0, 'trend' => 'neutral', 'icon' => 'TrendingUp'],
            ['label' => 'Watchlist Items', 'value' => (string) $watchlistCount, 'change' => 0, 'trend' => 'neutral', 'icon' => 'Eye'],
        ];

        // Analytics: Recent Activities (last 5 trades)
        $recentActivities = [];
        /** @phpstan-ignore-next-line */
        $latestTrades = TradeOrder::where('user_id', $user->id)
            ->latest()
            ->limit(5)
            ->get();

        foreach ($latestTrades as $trade) {
            $recentActivities[] = [
                'id' => $trade->id,
                'type' => $trade->order_type === 'buy' ? 'trade_buy' : 'trade_sell',
                'description' => ucfirst($trade->order_type) . ' ' . $trade->quantity . ' shares of ' . $trade->symbol,
                'timestamp' => $trade->created_at->diffForHumans(),
                'amount' => $trade->order_type === 'buy' ? '-Rs. ' . number_format($trade->quantity * ($trade->price ?? 0), 2) : '+Rs. ' . number_format($trade->quantity * ($trade->price ?? 0), 2),
                'icon' => $trade->order_type === 'buy' ? 'ArrowDown' : 'ArrowUp',
            ];
        }

        // Analytics: Favorite Instruments (from watchlist with prices)
        $watchlistStocks = \App\Models\Watchlist::where('user_id', $user->id)
            ->with('stock')
            ->limit(4)
            ->get();

        // Read price cache for watchlist stocks
        $priceCache = [];
        $priceCachePath = base_path('../FastAPI_Service/price_cache.json');
        if (file_exists($priceCachePath)) {
            $cacheContent = file_get_contents($priceCachePath);
            $priceCache = json_decode($cacheContent, true);
        }

        $favoriteInstruments = [];
        foreach ($watchlistStocks as $item) {
            $stock = $item->stock;
            if (!$stock) continue;

            $price = '-';
            $change = '-';
            $trend = 'down';

            if (isset($priceCache['data'][$stock->symbol])) {
                $stockData = $priceCache['data'][$stock->symbol];
                $ltpRaw = $stockData['ltp'] ?? '0';
                $changeRaw = $stockData['change'] ?? '0';

                // Parse LTP (remove commas)
                $ltp = floatval(str_replace(',', '', $ltpRaw));
                $changePercent = floatval(str_replace(',', '', $changeRaw));

                $price = 'Rs. ' . number_format($ltp, 2);
                $change = ($changePercent >= 0 ? '+' : '') . number_format($changePercent, 2) . '%';
                $trend = $changePercent >= 0 ? 'up' : 'down';
            }

            $favoriteInstruments[] = [
                'symbol' => $stock->symbol,
                'name' => $stock->name,
                'price' => $price,
                'change' => $change,
                'trend' => $trend,
            ];
        }

        $data = [
            'portfolioValue' => 'Rs. ' . number_format($portfolioValue, 2),
            'dailyChange' => ($dailyChange >= 0 ? '+' : '') . 'Rs. ' . number_format(abs($dailyChange), 2),
            'dailyChangePercent' => '(' . ($dailyChange >= 0 ? '+' : '-') . number_format(abs($dailyChangePercent), 2) . '%)',
            'totalInvested' => 'Rs. ' . number_format($totalInvested, 2),
            'activeSessions' => $activeSessions->count(),
            'totalSessions' => $totalSessions,
            'totalOrders' => $totalOrders,
            'executedOrders' => $executedOrders,
            'pendingOrders' => $pendingOrders,
            'failedOrders' => $failedOrders,
            'recentOrders' => $recentOrders,
            'positions' => $positions,
            'topStocks' => $topStocks,
            'sessions' => $activeSessions,
            'usageMetrics' => $usageMetrics,
            'recentActivities' => $recentActivities,
            'watchlistCount' => $watchlistCount,
            'favoriteInstruments' => $favoriteInstruments,
        ];

        return Inertia::render('trading/dashboard', ['data' => $data]);
    }
}
