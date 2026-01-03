<?php

use App\Http\Controllers\AlertController;
use App\Http\Controllers\Api\TradingBotController;
use App\Http\Controllers\Api\TradingChatController;
use App\Http\Controllers\HealthController;
use App\Http\Controllers\PerformanceController;
use App\Http\Controllers\TradeJournalController;
use App\Http\Controllers\WatchlistController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Health check endpoints (no auth required)
Route::get('/health', [HealthController::class, 'index']);
Route::get('/health/detailed', [HealthController::class, 'detailed']);
Route::get('/health/ready', [HealthController::class, 'ready']);
Route::get('/health/live', [HealthController::class, 'live']);

Route::get('/user', function (Request $request) {
    return $request->user();
});

// Trading Bot API Routes
Route::middleware(['auth', 'web'])->prefix('trading')->group(function () {
    // Service status
    Route::get('status', [TradingBotController::class, 'getServiceStatus']);

    // Dashboard data
    Route::get('dashboard', [TradingBotController::class, 'getDashboardData']);

    // Trading accounts - REMOVED: Using client-side credential storage
    // Route::get('accounts', [TradingBotController::class, 'getTradingAccounts']);
    // Route::post('accounts', [TradingBotController::class, 'createTradingAccount']);
    // Route::delete('accounts/{account}', [TradingBotController::class, 'deleteTradingAccount']);

    // Bot sessions
    Route::get('sessions', [TradingBotController::class, 'getSessions']);
    Route::post('sessions', [TradingBotController::class, 'createSession']);
    Route::get('sessions/{session}/status', [TradingBotController::class, 'getSessionStatus']);
    Route::post('sessions/{session}/control', [TradingBotController::class, 'controlBot']);
    Route::delete('sessions/{session}', [TradingBotController::class, 'deleteSession']);

    // Trading operations
    Route::post('sessions/{session}/trade', [TradingBotController::class, 'executeTrade']);
    Route::post('sessions/{session}/scrape', [TradingBotController::class, 'scrapeData']);
    Route::get('sessions/{session}/price', [TradingBotController::class, 'getStockPrice']);

    // Trade orders
    Route::get('orders', [TradingBotController::class, 'getTradeOrders']);

    // Market data (no session required)
    Route::get('price', [TradingBotController::class, 'getQuickPrice']);
    Route::get('market-data', [TradingBotController::class, 'getMarketData']);

    // Price cache symbols for autocomplete
    Route::get('price-cache-symbols', function () {
        $cacheFilePath = config('services.fastapi.cache_file') ?: base_path('../FastAPI_Service/price_cache.json');

        if (!file_exists($cacheFilePath)) {
            return response()->json(['symbols' => []]);
        }

        try {
            $cacheContent = file_get_contents($cacheFilePath);
            $cache = json_decode($cacheContent, true);

            if (json_last_error() !== JSON_ERROR_NONE || !isset($cache['data'])) {
                return response()->json(['symbols' => []]);
            }

            $symbols = array_keys($cache['data']);
            sort($symbols);

            return response()->json(['symbols' => $symbols]);
        } catch (\Exception $e) {
            return response()->json(['symbols' => []]);
        }
    });

    // Watchlist
    Route::get('watchlist', [WatchlistController::class, 'index']);
    Route::post('watchlist', [WatchlistController::class, 'store']);
    Route::delete('watchlist/{id}', [WatchlistController::class, 'destroy']);
    Route::get('watchlist/check/{symbol}', [WatchlistController::class, 'check']);

    // Price Alerts
    Route::get('alerts', [AlertController::class, 'index']);
    Route::post('alerts', [AlertController::class, 'store']);
    Route::put('alerts/{id}', [AlertController::class, 'update']);
    Route::delete('alerts/{id}', [AlertController::class, 'destroy']);
    Route::post('alerts/{id}/toggle', [AlertController::class, 'toggle']);

    // Performance Analytics
    Route::get('performance', [PerformanceController::class, 'index']);

    // Trade Journal
    Route::get('journal', [TradeJournalController::class, 'index']);
    Route::get('journal/tags', [TradeJournalController::class, 'getTags']);
    Route::get('journal/export', [TradeJournalController::class, 'export']);
    Route::post('journal', [TradeJournalController::class, 'store']);
    Route::get('journal/{tradeLog}', [TradeJournalController::class, 'show']);
    Route::put('journal/{tradeLog}', [TradeJournalController::class, 'update']);
    Route::delete('journal/{tradeLog}', [TradeJournalController::class, 'destroy']);

    // Notifications
    Route::get('notifications', function (Request $request) {
        $user = $request->user();
        $notifications = $user->notifications()->latest()->take(10)->get()->map(function ($notification) {
            return [
                'id' => $notification->id,
                'type' => $notification->data['type'] ?? 'system',
                'title' => $notification->data['title'] ?? 'Notification',
                'message' => $notification->data['message'] ?? '',
                'timestamp' => $notification->created_at->diffForHumans(),
                'read' => $notification->read_at !== null,
            ];
        });

        return response()->json(['notifications' => $notifications]);
    });

    Route::post('notifications/{id}/read', function (Request $request, $id) {
        $user = $request->user();
        $notification = $user->notifications()->find($id);
        if ($notification) {
            $notification->markAsRead();
        }
        return response()->json(['success' => true]);
    });
});

// Trading Chat AI API Routes
Route::middleware(['auth', 'web'])->prefix('trading/chat')->group(function () {
    // Main chat processing
    Route::post('process', [TradingChatController::class, 'processMessage']);
    Route::post('parse', [TradingChatController::class, 'parseMessage']);
    Route::post('execute', [TradingChatController::class, 'executeCommand']);
    Route::post('batch', [TradingChatController::class, 'processBatch']);

    // Helper endpoints
    Route::get('help', [TradingChatController::class, 'getHelp']);
    Route::get('suggestions', [TradingChatController::class, 'getSuggestions']);
    Route::get('quick-actions', [TradingChatController::class, 'getQuickActions']);
    Route::get('sessions/{session}/validate', [TradingChatController::class, 'validateSession']);

    // Chat history (future implementation)
    Route::get('history', [TradingChatController::class, 'getChatHistory']);
});
