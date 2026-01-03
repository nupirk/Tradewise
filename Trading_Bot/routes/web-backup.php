<!--?php

use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use App\Http\Controllers\PortfolioController;
use App\Http\Controllers\PortfolioStockController;

Route::get('/', function () {
    Log::info('Rendering welcome page');
    return Inertia::render('welcome');
})->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', function () {
        Log::info('Rendering dashboard for user: ' . Auth::id());
        return Inertia::render('dashboard');
    })->name('dashboard');

    // Trading routes
    Route::prefix('trading')->name('trading.')->group(function () {
        Route::get('/', function () {
            // Mock data - replace with actual data from your models
            $data = [
                'portfolioValue' => '$125,450',
                'dailyChange' => '+$2,350',
                'dailyChangePercent' => '(1.9%)',
                'overallPerformance' => '+15.2%',
                'spIndex' => '+0.8%',
                'topMovers' => '+2.5%',
            ];

            return Inertia::render('trading/dashboard', ['data' => $data]);
        })->name('dashboard');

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

        Route::get('research', function () {
            // Mock research data - replace with actual data from your models
            $data = [
                'marketTrends' => [
                    [
                        'title' => 'Stock Market Index',
                        'value' => '+12.5%',
                        'change' => '+12.5%',
                        'period' => 'Past 30 Days',
                        'trend' => 'up',
                        'chartType' => 'line',
                    ],
                    [
                        'title' => 'Commodity Prices',
                        'value' => '-3.2%',
                        'change' => '-3.2%',
                        'period' => 'Past 30 Days',
                        'trend' => 'down',
                        'chartType' => 'bar',
                    ],
                ],
                'news' => [
                    [
                        'category' => 'Market Update',
                        'title' => 'Tech Stocks Surge Amidst New Innovations',
                        'description' => 'The technology sector is experiencing a significant boost due to recent breakthroughs in AI and cloud computing. Investors are optimistic about future growth.',
                        'imageUrl' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuBo8eIXFMV799smitRN7yHoY0ZQmWjrkPBnffJ-fs0bFUjDy6nLeisoHF7mmn6wtuJluEtZrL-MUf1STVDx3yqii18YKFLnOIE4WE5Wn-rf989ORy3KQNb8-z2x07wfRhgvhBw0sRDhor6_nEQCLUqVHBykgq5HjUqdXVgGaf2tBWsl6GTKCerD6SIuZW4pT4CkUA7n0ECYFnXnOXXySn8w4hM4iujzERtFBTMcjuREG8zai8Am-TJbqDHyiu-xcUAOCCZOnB2exnY',
                    ],
                    [
                        'category' => 'Economic Report',
                        'title' => 'Global Economy Shows Signs of Recovery',
                        'description' => 'Recent economic data indicates a gradual recovery in the global economy, with increased consumer spending and improved manufacturing output.',
                        'imageUrl' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuDQsEqarRuSDDBUwkqN22VSYCTV4EwyZEWcZfuqzBQ3mZS8kagLXRGf1jo77L3-kuWzUNthoHf3m6vIIMxVCJrLfRXkGSmZX8AtTGzudZkA9LPmQR9hxwlZZXJ4zqDFH5HhxYVBcxuxEGLUGHF1i3XQgkMhM3r85mQvNLp3N75wK_GXrlkdZS7ZEv0OTdIkks0MrTSVMJnorj5sUbsOuOOglGumJ28CxuOn5gvgkP30WV2VOi4Qj0Q8SGQi9d3pzArkN0rkV5klabY',
                    ],
                ],
                'aiPredictions' => [
                    [
                        'title' => 'AI Predicts Strong Performance for Renewable Energy Stocks',
                        'description' => 'Our AI model forecasts a positive outlook for renewable energy stocks, driven by increasing government support and growing environmental awareness.',
                        'imageUrl' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuDVyNIRoFGwglnfo_ITTNmXgH4R35OVxa2AF94ltvV2xDsUbBfw9vjZb65Zrj5hJND7Od9039_5rYg_gTXhap0O8sX_RT0fTdZFitifOgvqRdFGT5DN-XE0zs0fhWo-NtQ-GHdTu09qaDffuW1kMccvDXalsQPBv9RKfkKFMQxCNrAK3aG8ZUsxUPovbn0fucCAIhcQUpHryy0B-kiFNIv4SIhSNks5OLVf_vedtzU6qL-HghMOYfPlJEnqamaEZQVb7NzFSvTCRmQ',
                    ],
                ],
            ];

            return Inertia::render('trading/research', ['data' => $data]);
        })->name('research');

        Route::get('chat', function () {
            return Inertia::render('trading/chat');
        })->name('chat');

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
        });
            Route::get('/', function () {
                /** @var User $user */
                $user = Auth::user();
                $portfolios = Portfolio::where('user_id', $user->id)
                    ->with(['stocks.marketData' => function ($query) {
                        $query->latest('market_date')->limit(1);
                    }, 'activePositions.stock'])
                    ->get();

                $defaultPortfolio = null;
                if ($user->default_portfolio_id) {
                    $defaultPortfolio = $portfolios->firstWhere('id', $user->default_portfolio_id);
                }

                return Inertia::render('trading/portfolio/index', [
                    'portfolios' => $portfolios,
                    'defaultPortfolio' => $defaultPortfolio
                ]);
            })->name('index');

            Route::post('/', function (\Illuminate\Http\Request $request) {
                $validated = $request->validate([
                    'name' => 'required|string|max:255',
                    'description' => 'nullable|string',
                    'is_default' => 'boolean'
                ]);

                /** @var User $user */
                $user = Auth::user();
                $validated['user_id'] = $user->id;

                $portfolio = Portfolio::create($validated);

                if ($request->boolean('is_default')) {
                    User::where('id', $user->id)->update(['default_portfolio_id' => $portfolio->id]);
                }

                return redirect()->back()->with('success', 'Portfolio created successfully');
            })->name('store');

            Route::post('{portfolio}/stocks', function (\Illuminate\Http\Request $request, Portfolio $portfolio) {
                // Ensure the portfolio belongs to the authenticated user
                if ($portfolio->user_id !== Auth::id()) {
                    abort(403, 'Unauthorized access to portfolio');
                }

                $validated = $request->validate([
                    'symbol' => 'required|string|max:10',
                    'watch_for_buy' => 'boolean',
                    'watch_for_sell' => 'boolean',
                    'target_buy_price' => 'nullable|numeric|min:0',
                    'target_sell_price' => 'nullable|numeric|min:0',
                ]);

                // Find or create stock
                $stock = Stock::firstOrCreate(
                    ['symbol' => strtoupper($validated['symbol'])],
                    ['name' => strtoupper($validated['symbol']), 'is_active' => true]
                );

                // Add to portfolio
                $portfolio->stocks()->syncWithoutDetaching([
                    $stock->id => [
                        'watch_for_buy' => $request->boolean('watch_for_buy'),
                        'watch_for_sell' => $request->boolean('watch_for_sell'),
                        'target_buy_price' => $validated['target_buy_price'],
                        'target_sell_price' => $validated['target_sell_price'],
                    ]
                ]);

                return redirect()->back()->with('success', 'Stock added to portfolio');
            })->name('stocks.store');

            Route::delete('{portfolio}/stocks/{stock}', function (Portfolio $portfolio, Stock $stock) {
                // Ensure the portfolio belongs to the authenticated user
                if ($portfolio->user_id !== Auth::id()) {
                    abort(403, 'Unauthorized access to portfolio');
                }

                $portfolio->stocks()->detach($stock->id);
                return redirect()->back()->with('success', 'Stock removed from portfolio');
            })->name('stocks.destroy');

            Route::delete('{portfolio}', function (Portfolio $portfolio) {
                // Ensure the portfolio belongs to the authenticated user
                if ($portfolio->user_id !== Auth::id()) {
                    abort(403, 'Unauthorized access to portfolio');
                }

                $portfolio->delete();
                return redirect()->back()->with('success', 'Portfolio deleted successfully');
            })->name('destroy');
        });
    });
});

require __DIR__ . '/settings.php';
require __DIR__ . '/auth.php';
 -->