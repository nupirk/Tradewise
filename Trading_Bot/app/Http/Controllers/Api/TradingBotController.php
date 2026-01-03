<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BotSession;
use App\Models\MarketData;
use App\Models\TradeOrder;
// use App\Models\TradingAccount; // REMOVED: Client-side credential storage
use App\Models\User;
use App\Services\TradingBotService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;

class TradingBotController extends Controller
{
    use AuthorizesRequests;

    private TradingBotService $tradingBotService;

    public function __construct(TradingBotService $tradingBotService)
    {
        $this->tradingBotService = $tradingBotService;
    }

    /**
     * Get user's trading accounts.
     * DEPRECATED: Removed in favor of client-side credential storage.
     */
    // public function getTradingAccounts(): JsonResponse
    // {
    //     ...method body commented out...
    // }

    /**
     * Create a new trading account.
     * DEPRECATED: Removed in favor of client-side credential storage.
     */
    // public function createTradingAccount(Request $request): JsonResponse
    // {
    //     ...method body commented out...
    // }

    /**
     * Delete a trading account and all its sessions.
     * DEPRECATED: Removed in favor of client-side credential storage.
     */
    // public function deleteTradingAccount(TradingAccount $account): JsonResponse
    // {
    //     ...method body commented out...
    // }

    /**
     * Create a new bot session.
     * Calls FastAPI to create a NEW session for the bot using TMS credentials.
     */
    public function createSession(Request $request): JsonResponse
    {
        Log::info('TradingBotController::createSession called');

        try {
            $request->validate([
                'tms_username' => 'required|string',
                'tms_password' => 'required|string',
            ]);

            $user = Auth::user();

            // Check if user already has an active session
            /** @var User $user */
            $activeSession = $user->botSessions()
                ->whereIn('status', ['active', 'starting'])
                ->first();

            if ($activeSession) {
                return response()->json([
                    'success' => false,
                    'error' => 'You already have an active bot session. Please close it first.',
                    'active_session' => $activeSession
                ], 400);
            }

            Log::info('Creating bot session for user', ['user_id' => $user->id, 'tms_username' => $request->tms_username]);

            // Call FastAPI to create a NEW session
            $result = $this->tradingBotService->createFastApiSession(
                $request->tms_username,
                $request->tms_password
            );

            if (!$result['success']) {
                return response()->json([
                    'success' => false,
                    'error' => $result['error'] ?? 'Failed to create FastAPI session'
                ], 400);
            }

            // Create Laravel bot session record with the NEW FastAPI session ID
            $session = BotSession::create([
                'user_id' => $user->id,
                'session_id' => \Illuminate\Support\Str::uuid(),
                'fastapi_session_id' => $result['session_id'],
                'tms_username' => $request->tms_username,
                'status' => 'active',
                'is_logged_in' => true,
                'started_at' => now(),
            ]);

            Log::info('Bot session created successfully', [
                'session_id' => $session->id,
                'tms_username' => $request->tms_username
            ]);

            return response()->json([
                'success' => true,
                'session' => $session,
                'message' => 'Bot session created successfully',
            ], 201);
        } catch (\Exception $e) {
            Log::error('Error creating bot session', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'request_data' => $request->all()
            ]);

            return response()->json([
                'success' => false,
                'error' => 'Failed to create bot session',
                'message' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get user's bot sessions.
     */
    public function getSessions(): JsonResponse
    {
        Log::info('TradingBotController::getSessions called');

        try {
            /** @var User $user */
            $user = Auth::user();
            Log::info('Getting bot sessions for user', ['user_id' => $user->id]);

            // FIXED: Removed ->with(['tradingAccount']) as tradingAccount relationship no longer exists
            $sessions = $user->botSessions()
                ->latest()
                ->get();

            Log::info('Bot sessions retrieved successfully', [
                'user_id' => $user->id,
                'count' => $sessions->count()
            ]);

            return response()->json([
                'success' => true,
                'sessions' => $sessions,
            ]);
        } catch (\Exception $e) {
            Log::error('Error getting bot sessions', [
                'user_id' => Auth::id(),
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'error' => 'Failed to load bot sessions',
                'message' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get specific session status.
     */
    public function getSessionStatus(BotSession $session): JsonResponse
    {
        $this->authorize('view', $session);

        $result = $this->tradingBotService->getSessionStatus($session);

        if ($result['success']) {
            return response()->json([
                'success' => true,
                'session' => $session->fresh(),
                'fastapi_data' => $result['data'],
            ]);
        }

        return response()->json([
            'success' => false,
            'error' => $result['error'],
        ], 500);
    }

    /**
     * Control bot actions.
     */
    public function controlBot(Request $request, BotSession $session): JsonResponse
    {
        $this->authorize('update', $session);

        $request->validate([
            'action' => ['required', Rule::in(['login', 'logout', 'start', 'stop'])],
        ]);

        $result = $this->tradingBotService->controlBot($session, $request->action);

        if ($result['success']) {
            return response()->json([
                'success' => true,
                'session' => $session->fresh(),
                'message' => $result['message'],
            ]);
        }

        return response()->json([
            'success' => false,
            'error' => $result['error'],
        ], 500);
    }

    /**
     * Execute a trade.
     */
    public function executeTrade(Request $request, BotSession $session): JsonResponse
    {
        $this->authorize('update', $session);

        $request->validate([
            'action' => ['required', Rule::in(['buy', 'sell'])],
            'symbol' => 'required|string|max:10',
            'quantity' => 'required|integer|min:1',
        ]);

        if (!$session->isLoggedIn()) {
            return response()->json([
                'success' => false,
                'error' => 'Bot session is not logged in',
            ], 400);
        }

        $result = $this->tradingBotService->executeTrade(
            $session,
            $request->action,
            $request->symbol,
            $request->quantity
        );

        if ($result['success']) {
            return response()->json([
                'success' => true,
                'order' => $result['order'],
                'message' => $result['message'],
            ]);
        }

        return response()->json([
            'success' => false,
            'error' => $result['error'],
            'order' => $result['order'] ?? null,
        ], 500);
    }

    /**
     * Trigger data scraping.
     */
    public function scrapeData(BotSession $session): JsonResponse
    {
        $this->authorize('update', $session);

        $result = $this->tradingBotService->scrapeData($session);

        if ($result['success']) {
            return response()->json([
                'success' => true,
                'message' => $result['message'],
            ]);
        }

        return response()->json([
            'success' => false,
            'error' => $result['error'],
        ], 500);
    }

    /**
     * Get stock price.
     */
    public function getStockPrice(Request $request, BotSession $session): JsonResponse
    {
        $this->authorize('view', $session);

        $request->validate([
            'symbol' => 'required|string|max:10',
        ]);

        $result = $this->tradingBotService->getStockPrice($session, $request->symbol);

        if ($result['success']) {
            return response()->json([
                'success' => true,
                'data' => $result['data'],
            ]);
        }

        return response()->json([
            'success' => false,
            'error' => $result['error'],
        ], 500);
    }

    /**
     * Delete a session.
     */
    public function deleteSession(BotSession $session): JsonResponse
    {
        try {
            // Check if user owns this session
            $user = Auth::user();
            if ($session->user_id !== $user->id) {
                return response()->json([
                    'success' => false,
                    'error' => 'Unauthorized'
                ], 403);
            }

            $result = $this->tradingBotService->deleteSession($session);

            return response()->json([
                'success' => true,
                'message' => $result['message'],
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to delete session', [
                'error' => $e->getMessage(),
                'session_id' => $session->id ?? 'unknown'
            ]);

            return response()->json([
                'success' => false,
                'error' => 'Failed to delete session',
                'message' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get user's trade orders.
     */
    public function getTradeOrders(Request $request): JsonResponse
    {
        Log::info('TradingBotController::getTradeOrders called', $request->all());

        try {
            /** @var User $user */
            $user = Auth::user();
            Log::info('Getting trade orders for user', ['user_id' => $user->id]);

            // FIXED: Removed tradingAccount relationship (no longer exists)
            $query = $user->tradeOrders()->with(['botSession']);

            if ($request->has('session_id')) {
                $query->where('bot_session_id', $request->session_id);
            }

            if ($request->has('symbol')) {
                $query->forSymbol($request->symbol);
            }

            if ($request->has('status')) {
                $query->where('status', $request->status);
            }

            $orders = $query->latest()->paginate(20);

            Log::info('Trade orders retrieved successfully', [
                'user_id' => $user->id,
                'count' => $orders->count(),
                'total' => $orders->total()
            ]);

            return response()->json([
                'success' => true,
                'orders' => $orders,
            ]);
        } catch (\Exception $e) {
            Log::error('Error getting trade orders', [
                'user_id' => Auth::id(),
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'request_data' => $request->all()
            ]);

            return response()->json([
                'success' => false,
                'error' => 'Failed to load trade orders',
                'message' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Check FastAPI service status.
     */
    public function getServiceStatus(): JsonResponse
    {
        Log::info('TradingBotController::getServiceStatus called');

        try {
            $isRunning = $this->tradingBotService->isServiceRunning();

            Log::info('Service status checked', [
                'service_running' => $isRunning,
                'status' => $isRunning ? 'online' : 'offline'
            ]);

            return response()->json([
                'success' => true,
                'service_running' => $isRunning,
                'status' => $isRunning ? 'online' : 'offline',
            ]);
        } catch (\Exception $e) {
            Log::error('Error checking service status', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'service_running' => false,
                'status' => 'error',
                'error' => 'Failed to check service status',
                'message' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get dashboard data.
     */
    public function getDashboardData(): JsonResponse
    {
        /** @var User $user */
        $user = Auth::user();

        $activeSessions = $user->getActiveBotSessions();
        $totalOrders = $user->tradeOrders()->count();
        $executedOrders = $user->tradeOrders()->executed()->count();
        $pendingOrders = $user->tradeOrders()->pending()->count();

        // FIXED: Removed tradingAccount relationship (no longer exists)
        $recentOrders = $user->tradeOrders()
            ->with(['botSession'])
            ->latest()
            ->limit(10)
            ->get();

        return response()->json([
            'success' => true,
            'data' => [
                'active_sessions' => $activeSessions->count(),
                'total_orders' => $totalOrders,
                'executed_orders' => $executedOrders,
                'pending_orders' => $pendingOrders,
                'recent_orders' => $recentOrders,
                'sessions' => $activeSessions,
            ],
        ]);
    }

    /**
     * Get quick stock price from cache file (no session required).
     */
    public function getQuickPrice(Request $request): JsonResponse
    {
        Log::info('TradingBotController::getQuickPrice called', ['symbol' => $request->get('symbol')]);

        $request->validate([
            'symbol' => 'required|string|max:10',
        ]);

        try {
            $symbol = strtoupper(trim($request->get('symbol')));

            // Read from cache file (same as PortfolioService)
            $cacheFilePath = config('services.fastapi.cache_file') ?: base_path('../FastAPI_Service/price_cache.json');

            if (!file_exists($cacheFilePath)) {
                Log::warning('Price cache file not found', ['path' => $cacheFilePath, 'symbol' => $symbol]);
                return response()->json([
                    'success' => false,
                    'error' => "Price cache unavailable",
                ], 503);
            }

            $cacheContent = file_get_contents($cacheFilePath);
            $cacheData = json_decode($cacheContent, true);

            if (!is_array($cacheData) || !isset($cacheData['data'])) {
                Log::warning('Price cache is invalid', ['path' => $cacheFilePath, 'symbol' => $symbol]);
                return response()->json([
                    'success' => false,
                    'error' => "Price cache format invalid",
                ], 503);
            }

            $priceCache = $cacheData['data'];

            // Try uppercase symbol first
            if (isset($priceCache[$symbol]['ltp'])) {
                $ltpStr = str_replace(',', '', trim($priceCache[$symbol]['ltp']));

                if ($ltpStr !== 'N/A' && $ltpStr !== '' && is_numeric($ltpStr)) {
                    $price = (float)$ltpStr;

                    if ($price > 0) {
                        Log::info('Stock price retrieved from cache', [
                            'symbol' => $symbol,
                            'price' => $price
                        ]);

                        return response()->json([
                            'success' => true,
                            'data' => [
                                'symbol' => $symbol,
                                'price' => $price,
                                'formatted_price' => 'Rs. ' . number_format($price, 2),
                                'change' => $priceCache[$symbol]['change'] ?? null,
                                'volume' => $priceCache[$symbol]['volume'] ?? null,
                                'last_updated' => $cacheData['timestamp'] ?? null,
                            ],
                        ]);
                    }
                }
            }

            // Symbol not found
            Log::warning('Price not found for symbol in cache', ['symbol' => $symbol]);

            // Provide some available symbols as suggestions
            $availableSymbols = array_slice(array_keys($priceCache), 0, 10);

            return response()->json([
                'success' => false,
                'error' => "Price not found for symbol: {$symbol}",
                'suggestions' => $availableSymbols,
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to get stock price', [
                'error' => $e->getMessage(),
                'symbol' => $request->get('symbol'),
            ]);

            return response()->json([
                'success' => false,
                'error' => 'Failed to get stock price: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Get market data for multiple stocks.
     */
    public function getMarketData(Request $request): JsonResponse
    {
        Log::info('TradingBotController::getMarketData called');

        try {
            $symbols = $request->get('symbols');
            $limit = $request->get('limit', 50);

            if ($symbols) {
                // Get specific symbols
                $symbolsArray = is_array($symbols) ? $symbols : explode(',', $symbols);
                $marketData = MarketData::whereIn('symbol', array_map('strtoupper', $symbolsArray))
                    ->today()
                    ->latest('updated_at')
                    ->get()
                    ->groupBy('symbol')
                    ->map(function ($group) {
                        return $group->first(); // Get latest for each symbol
                    })
                    ->values();
            } else {
                // Get all today's data
                $marketData = MarketData::today()
                    ->latest('updated_at')
                    ->limit($limit)
                    ->get();
            }

            Log::info('Market data retrieved successfully', [
                'count' => $marketData->count(),
                'symbols_requested' => $symbols
            ]);

            return response()->json([
                'success' => true,
                'data' => [
                    'market_data' => $marketData,
                    'count' => $marketData->count(),
                ],
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to get market data', [
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'error' => 'Failed to get market data: ' . $e->getMessage(),
            ], 500);
        }
    }
}
