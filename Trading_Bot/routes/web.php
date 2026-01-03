<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use App\Http\Controllers\PortfolioController;
use App\Http\Controllers\PortfolioStockController;
use App\Http\Controllers\PortfolioHoldingController;
use App\Http\Controllers\TradingController;
use App\Http\Controllers\ResearchController;
use App\Http\Controllers\BacktestController;
use App\Services\PortfolioService;

Route::get('/', function () {
    Log::info('Rendering welcome page');
    return Inertia::render('welcome');
})->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', function (PortfolioService $portfolioService) {
        Log::info('Rendering dashboard for user: ' . Auth::id());

        /** @var \App\Models\User $user */
        $user = Auth::user();

        // Get portfolio summary
        $portfolioSummary = $portfolioService->getPortfolioSummary($user);

        // Get trade orders count
        $totalTrades = $user->tradeOrders()->count();

        // Get watchlist count (count unique stocks across all user portfolios)
        $watchlistCount = $user->portfolios()
            ->withCount('stocks')
            ->get()
            ->sum('stocks_count');

        // Get active bot sessions for time calculation
        $activeSessions = $user->getActiveBotSessions();
        $totalActiveMinutes = $activeSessions->sum(function ($session) {
            if ($session->started_at) {
                return now()->diffInMinutes($session->started_at);
            }
            return 0;
        });

        $hours = floor($totalActiveMinutes / 60);
        $minutes = $totalActiveMinutes % 60;

        return Inertia::render('dashboard', [
            'stats' => [
                'portfolio_value' => $portfolioSummary['total_value'],
                'total_trades' => $totalTrades,
                'time_active' => sprintf('%dh %dm', $hours, $minutes),
                'watchlist_count' => $watchlistCount,
            ],
        ]);
    })->name('dashboard');

    // Trading routes
    Route::prefix('trading')->name('trading.')->group(function () {
        // Dashboard with real data
        Route::get('/', [TradingController::class, 'dashboard'])->name('dashboard');

        Route::get('portfolio', function () {
            // Redirect to new portfolio management system
            return redirect()->route('trading.portfolio.index');
        })->name('portfolio');

        Route::get('trade', function () {
            return Inertia::render('trading/trade');
        })->name('trade');

        Route::get('bot-management', function () {
            Log::info('Rendering bot-management page for user: ' . Auth::id());
            try {
                return Inertia::render('trading/bot-management');
            } catch (\Exception $e) {
                Log::error('Error rendering bot-management page: ' . $e->getMessage(), [
                    'user_id' => Auth::id(),
                    'exception' => $e
                ]);
                throw $e;
            }
        })->name('bot-management');

        Route::get('research', [ResearchController::class, 'index'])->name('research');
        Route::post('research/screener', [ResearchController::class, 'screener'])->name('research.screener');
        Route::get('research/indicators/{symbol}', [ResearchController::class, 'indicators'])->name('research.indicators');
        Route::get('research/chart/{symbol}', [\App\Http\Controllers\ChartController::class, 'getData'])->name('research.chart');
        Route::get('research/market-summary', [ResearchController::class, 'marketSummary'])->name('research.market-summary');
        Route::get('research/technical-signals', [ResearchController::class, 'technicalSignals'])->name('research.signals');

        // Backtesting routes
        Route::prefix('backtest')->name('backtest.')->group(function () {
            Route::get('/', [BacktestController::class, 'index'])->name('index');
            Route::post('/run', [BacktestController::class, 'run'])->name('run');
            Route::post('/compare', [BacktestController::class, 'compare'])->name('compare');
            Route::get('/stocks', [BacktestController::class, 'getStocks'])->name('stocks');
            Route::get('/search-stocks', [BacktestController::class, 'searchStocks'])->name('search-stocks');
        });

        Route::get('chat', function () {
            return Inertia::render('trading/chat');
        })->name('chat');

        Route::get('watchlist', function () {
            $user = Auth::user();

            // Get price cache from FastAPI service
            $cachePath = config('services.fastapi.cache_file');
            $priceCache = [];

            if (file_exists($cachePath)) {
                $cacheContent = file_get_contents($cachePath);
                $cacheData = json_decode($cacheContent, true);
                if (isset($cacheData['data'])) {
                    $priceCache = $cacheData['data'];
                }
            }

            // Get all user portfolios with their stocks (watchlist items)
            $portfolios = $user->portfolios()
                ->with(['stocks'])
                ->get()
                ->map(function ($portfolio) use ($priceCache) {
                    return [
                        'id' => $portfolio->id,
                        'name' => $portfolio->name,
                        'is_default' => $portfolio->is_default,
                        'stocks' => $portfolio->stocks->map(function ($stock) use ($priceCache) {
                            $symbol = strtoupper($stock->symbol);
                            $priceData = $priceCache[$symbol] ?? null;

                            // Parse LTP and change from cache
                            $currentPrice = null;
                            $changePercent = null;
                            $volume = null;

                            if ($priceData && isset($priceData['ltp'])) {
                                $currentPrice = (float) str_replace(',', '', $priceData['ltp']);
                            }

                            if ($priceData && isset($priceData['change'])) {
                                $changePercent = (float) str_replace(['%', ','], '', $priceData['change']);
                            }

                            if ($priceData && isset($priceData['volume'])) {
                                $volume = (int) str_replace(',', '', $priceData['volume']);
                            }

                            return [
                                'id' => $stock->id,
                                'symbol' => $stock->symbol,
                                'name' => $stock->name,
                                'current_price' => $currentPrice,
                                'change_percent' => $changePercent,
                                'volume' => $volume,
                                'pivot' => [
                                    'watch_for_buy' => $stock->pivot->watch_for_buy,
                                    'watch_for_sell' => $stock->pivot->watch_for_sell,
                                    'target_buy_price' => $stock->pivot->target_buy_price,
                                    'target_sell_price' => $stock->pivot->target_sell_price,
                                    'created_at' => $stock->pivot->created_at,
                                ],
                            ];
                        }),
                    ];
                });

            return Inertia::render('trading/watchlist/index', [
                'portfolios' => $portfolios,
            ]);
        })->name('watchlist');

        Route::get('alerts', function () {
            return Inertia::render('trading/alerts');
        })->name('alerts');

        Route::get('performance', function () {
            return Inertia::render('trading/performance');
        })->name('performance');

        Route::get('journal', function () {
            return Inertia::render('trading/journal');
        })->name('journal');

        // Ledger API routes
        Route::prefix('ledger')->name('ledger.')->group(function () {
            Route::get('/', [App\Http\Controllers\LedgerController::class, 'index'])->name('index');
            Route::get('/balances', [App\Http\Controllers\LedgerController::class, 'balances'])->name('balances');
            Route::post('/', [App\Http\Controllers\LedgerController::class, 'store'])->name('store');
            Route::put('/{id}', [App\Http\Controllers\LedgerController::class, 'update'])->name('update');
            Route::delete('/{id}', [App\Http\Controllers\LedgerController::class, 'destroy'])->name('destroy');
        });

        // Portfolio management routes
        Route::prefix('portfolio')->name('portfolio.')->group(function () {
            Route::get('/', [PortfolioController::class, 'index'])->name('index');
            Route::post('/', [PortfolioController::class, 'store'])->name('store');
            Route::get('{portfolio}', [PortfolioController::class, 'show'])->name('show');
            Route::put('{portfolio}', [PortfolioController::class, 'update'])->name('update');
            Route::delete('{portfolio}', [PortfolioController::class, 'destroy'])->name('destroy');

            // Portfolio stocks management
            Route::post('{portfolio}/stocks', [PortfolioStockController::class, 'store'])->name('stocks.store');
            Route::put('{portfolio}/stocks/{stock}', [PortfolioStockController::class, 'update'])->name('stocks.update');
            Route::delete('{portfolio}/stocks/{stock}', [PortfolioStockController::class, 'destroy'])->name('stocks.destroy');

            // Portfolio holdings management
            Route::post('{portfolio}/holdings', [PortfolioHoldingController::class, 'store'])->name('holdings.store');
            Route::put('{portfolio}/holdings/{holding}', [PortfolioHoldingController::class, 'update'])->name('holdings.update');
            Route::delete('{portfolio}/holdings/{holding}', [PortfolioHoldingController::class, 'destroy'])->name('holdings.destroy');
        });

        // Direct Trading Interface
        Route::prefix('trade')->name('trade.')->group(function () {
            Route::get('/', [App\Http\Controllers\TradingController::class, 'index'])->name('index');
            Route::get('/search-stocks', [App\Http\Controllers\TradingController::class, 'searchStocks'])->name('search-stocks');
            Route::get('/stock-price/{symbol}', [App\Http\Controllers\TradingController::class, 'getStockPrice'])->name('stock-price');
            Route::post('/execute-trade', [App\Http\Controllers\TradingController::class, 'executeTrade'])->name('execute-trade');
        });
    });
});

require __DIR__ . '/settings.php';
require __DIR__ . '/auth.php';
