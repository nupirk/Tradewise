<?php

namespace App\Http\Controllers;

use App\Models\Portfolio;
use App\Models\User;
use App\Services\PortfolioService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Inertia\Inertia;

class PortfolioController extends Controller
{
    use AuthorizesRequests;

    protected PortfolioService $portfolioService;

    public function __construct(PortfolioService $portfolioService)
    {
        $this->portfolioService = $portfolioService;
    }

    /**
     * Display a listing of the user's portfolios.
     */
    public function index()
    {
        /** @var User $user */
        $user = Auth::user();

        try {
            // Get portfolio summary with real-time prices
            $portfolioSummary = $this->portfolioService->getPortfolioSummary($user);

            // Get detailed positions with live prices
            $positions = $this->portfolioService->getPositionsWithLivePrices($user);

            // Get sector breakdown
            $sectorBreakdown = $this->portfolioService->getSectorBreakdown($user);

            // Calculate diversification score
            $diversificationScore = $this->portfolioService->calculateDiversificationScore($sectorBreakdown);

            // Get price cache
            $cachePath = config('services.fastapi.cache_file');
            $priceCache = [];

            if (file_exists($cachePath)) {
                $cacheContent = file_get_contents($cachePath);
                $cacheData = json_decode($cacheContent, true);
                if (isset($cacheData['data'])) {
                    $priceCache = $cacheData['data'];
                }
            }

            $portfolios = Portfolio::where('user_id', $user->id)
                ->with(['stocks', 'holdings.stock'])
                ->get();

            // Load portfolio data with stocks and live prices from cache
            $portfoliosData = $portfolios->map(function ($portfolio) use ($priceCache) {
                return [
                    'id' => $portfolio->id,
                    'name' => $portfolio->name,
                    'description' => $portfolio->description,
                    'is_default' => $portfolio->is_default,
                    'created_at' => $portfolio->created_at->format('Y-m-d H:i:s'),
                    'total_value' => 0,
                    'total_pnl' => 0,
                    'performance_percentage' => 0,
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
                            'is_active' => $stock->is_active,
                            'pivot' => $stock->pivot ? [
                                'watch_for_buy' => $stock->pivot->watch_for_buy ?? false,
                                'watch_for_sell' => $stock->pivot->watch_for_sell ?? false,
                                'target_buy_price' => $stock->pivot->target_buy_price,
                                'target_sell_price' => $stock->pivot->target_sell_price,
                                'created_at' => $stock->pivot->created_at,
                            ] : null,
                            'latest_market_data' => $currentPrice ? [
                                'price' => $currentPrice,
                                'change_percent' => $changePercent,
                                'volume' => $volume,
                                'market_date' => now()->toDateString(),
                            ] : null
                        ];
                    }),
                    'active_positions' => [],
                    'stocks_count' => $portfolio->stocks->count(),
                    'holdings' => $portfolio->holdings->map(function ($holding) use ($priceCache) {
                        $symbol = strtoupper($holding->stock->symbol);
                        $priceData = $priceCache[$symbol] ?? null;
                        $currentPrice = null;

                        if ($priceData && isset($priceData['ltp'])) {
                            $currentPrice = (float) str_replace(',', '', $priceData['ltp']);
                        }

                        $pnlData = $holding->calculatePnL($currentPrice);

                        return [
                            'id' => $holding->id,
                            'stock_id' => $holding->stock_id,
                            'symbol' => $holding->stock->symbol,
                            'name' => $holding->stock->name,
                            'quantity' => (float) $holding->quantity,
                            'entry_price' => (float) $holding->entry_price,
                            'cost_basis' => $holding->cost_basis,
                            'current_price' => $currentPrice,
                            'current_value' => $pnlData['current_value'],
                            'pl' => $pnlData['pl'],
                            'pl_percent' => $pnlData['pl_percent'],
                            'purchased_at' => $holding->purchased_at?->format('Y-m-d'),
                            'notes' => $holding->notes,
                        ];
                    }),
                    'holdings_count' => $portfolio->holdings->count()
                ];
            });

            // Get holdings summary
            $holdings = \App\Models\PortfolioHolding::whereHas('portfolio', function ($query) use ($user) {
                $query->where('user_id', $user->id);
            })->with('stock')->get();

            $holdingsData = $holdings->map(function ($holding) use ($priceCache) {
                $symbol = strtoupper($holding->stock->symbol);
                $priceData = $priceCache[$symbol] ?? null;
                $currentPrice = null;

                if ($priceData && isset($priceData['ltp'])) {
                    $currentPrice = (float) str_replace(',', '', $priceData['ltp']);
                }

                $pnlData = $holding->calculatePnL($currentPrice);

                return [
                    'id' => $holding->id,
                    'symbol' => $holding->stock->symbol,
                    'name' => $holding->stock->name,
                    'quantity' => (float) $holding->quantity,
                    'entry_price' => (float) $holding->entry_price,
                    'cost_basis' => $holding->cost_basis,
                    'current_price' => $currentPrice,
                    'current_value' => $pnlData['current_value'],
                    'pl' => $pnlData['pl'],
                    'pl_percent' => $pnlData['pl_percent'],
                ];
            });

            // Point directly to the index page so Vite/Inertia can resolve the compiled chunk
            return Inertia::render('trading/portfolio/index', [
                'portfolios' => $portfoliosData,
                'defaultPortfolio' => $portfoliosData->firstWhere('is_default', true),
                'portfolioSummary' => $portfolioSummary,
                'positions' => $positions,
                'holdings' => $holdingsData,
                'sectorBreakdown' => $sectorBreakdown,
                'diversificationScore' => $diversificationScore,
            ]);
        } catch (\Exception $e) {
            Log::error('Portfolio index error: ' . $e->getMessage());

            // Return basic structure if there's an error
            // Point directly to the index page so Vite/Inertia can resolve the compiled chunk even on errors
            return Inertia::render('trading/portfolio/index', [
                'portfolios' => [],
                'defaultPortfolio' => null,
                'portfolioSummary' => [
                    'total_value' => 0,
                    'total_cost' => 0,
                    'total_pl' => 0,
                    'total_pl_percent' => 0,
                    'positions_count' => 0,
                ],
                'positions' => [],
                'holdings' => [],
                'sectorBreakdown' => [],
                'diversificationScore' => 0,
            ]);
        }
    }

    /**
     * Store a newly created portfolio.
     */
    public function store(Request $request)
    {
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
    }

    /**
     * Display the specified portfolio.
     */
    public function show(Portfolio $portfolio)
    {
        $this->authorize('view', $portfolio);

        $portfolio->load([
            'stocks.marketData' => function ($query) {
                $query->latest('market_date')->limit(1);
            },
            'activePositions.stock'
        ]);

        return Inertia::render('trading/portfolio/show', [
            'portfolio' => $portfolio
        ]);
    }

    /**
     * Update the specified portfolio.
     */
    public function update(Request $request, Portfolio $portfolio)
    {
        $this->authorize('update', $portfolio);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'is_default' => 'boolean'
        ]);

        $portfolio->update($validated);

        if ($request->boolean('is_default')) {
            User::where('id', Auth::id())->update(['default_portfolio_id' => $portfolio->id]);
        }

        return redirect()->back()->with('success', 'Portfolio updated successfully');
    }

    /**
     * Remove the specified portfolio.
     */
    public function destroy(Portfolio $portfolio)
    {
        $this->authorize('delete', $portfolio);

        // If this was the default portfolio, clear the reference
        if (Auth::user()->default_portfolio_id === $portfolio->id) {
            User::where('id', Auth::id())->update(['default_portfolio_id' => null]);
        }

        $portfolio->delete();

        return redirect()->back()->with('success', 'Portfolio deleted successfully');
    }
}
