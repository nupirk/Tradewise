<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use App\Models\HistoricalPrice;
use App\Models\StockIndicator;
use App\Models\Stock;

/**
 * Research Portal Controller
 *
 * Architecture:
 * - Screener, Top Movers, Sectors: Direct Laravel queries (no FastAPI needed)
 * - Indicators & Charts: Can use FastAPI if needed (optional)
 *
 * Python FastAPI is only required for:
 * - Calculating new indicators (background job)
 * - Scraping historical data updates
 * - Future ML/AI features
 */
class ResearchController extends Controller
{
    // FastAPI URL kept only for indicators and charts (if needed)
    private $fastApiUrl = 'http://127.0.0.1:8001';

    /**
     * Display the research portal home page
     */
    public function index()
    {
        return Inertia::render('trading/research', [
            'topMovers' => $this->getTopMovers(),
            'sectors' => $this->getSectors(),
        ]);
    }

    /**
     * Get stock screener results - Direct database query (no FastAPI needed)
     */
    public function screener(Request $request)
    {
        try {
            $filters = $request->validate([
                // Range-based filters
                'price_range' => 'nullable|string',
                'rsi_range' => 'nullable|string',
                'macd_signal' => 'nullable|string',
                'price_vs_sma_20' => 'nullable|string',
                'price_vs_sma_50' => 'nullable|string',
                'price_vs_sma_200' => 'nullable|string',
                'bollinger_position' => 'nullable|string',
                'pe_range' => 'nullable|string',
                'pb_range' => 'nullable|string',
                'dividend_yield_range' => 'nullable|string',
                'eps_range' => 'nullable|string',
                'book_value_range' => 'nullable|string',
                'graham_number' => 'nullable|string',
                // Legacy filters
                'min_price' => 'nullable|numeric',
                'max_price' => 'nullable|numeric',
                'min_volume' => 'nullable|integer',
                'max_volume' => 'nullable|integer',
                'min_market_cap' => 'nullable|numeric',
                'max_market_cap' => 'nullable|numeric',
                'sector' => 'nullable|string',
                'has_bonus' => 'nullable|boolean',
                'sort_by' => 'nullable|string',
                'sort_order' => 'nullable|in:asc,desc',
                'page' => 'nullable|integer',
                'per_page' => 'nullable|integer',
            ]);

            // Debug logging
            \Log::info('Screener filters received:', $filters);

            // Get latest date for each symbol
            $latestDateSubquery = HistoricalPrice::selectRaw('symbol, MAX(date) as max_date')
                ->groupBy('symbol');

            // Build the main query
            $query = HistoricalPrice::query()
                ->select(
                    'historical_prices.symbol',
                    'stocks.name',
                    'stocks.sector',
                    'historical_prices.close',
                    'historical_prices.change_percent',
                    'historical_prices.volume',
                    'historical_prices.market_cap',
                    'stock_indicators.rsi_14',
                    'stock_indicators.macd',
                    'stock_indicators.macd_signal',
                    'stock_indicators.sma_20',
                    'stock_indicators.sma_50',
                    'stock_indicators.sma_200',
                    'stocks.pe_ratio',
                    'stocks.pbv',
                    'stocks.eps',
                    'stocks.book_value',
                    'stocks.dividend_percent',
                    'stocks.bonus_percent'
                )
                ->joinSub($latestDateSubquery, 'latest', function ($join) {
                    $join->on('historical_prices.symbol', '=', 'latest.symbol')
                        ->on('historical_prices.date', '=', 'latest.max_date');
                })
                ->leftJoin('stocks', 'historical_prices.symbol', '=', 'stocks.symbol')
                ->leftJoin('stock_indicators', function ($join) {
                    $join->on('historical_prices.symbol', '=', 'stock_indicators.symbol')
                        ->on('historical_prices.date', '=', 'stock_indicators.date');
                });

            // Apply price filters
            if (isset($filters['price_range'])) {
                switch ($filters['price_range']) {
                    case 'below_200':
                        $query->where('historical_prices.close', '<', 200);
                        break;
                    case 'below_500':
                        $query->where('historical_prices.close', '<', 500);
                        break;
                    case 'above_500':
                        $query->where('historical_prices.close', '>', 500);
                        break;
                }
            }
            if (isset($filters['min_price'])) {
                $query->where('historical_prices.close', '>=', $filters['min_price']);
            }
            if (isset($filters['max_price'])) {
                $query->where('historical_prices.close', '<=', $filters['max_price']);
            }

            // Apply volume filters
            if (isset($filters['min_volume'])) {
                $query->where('historical_prices.volume', '>=', $filters['min_volume']);
            }
            if (isset($filters['max_volume'])) {
                $query->where('historical_prices.volume', '<=', $filters['max_volume']);
            }

            // Apply RSI filters
            if (isset($filters['rsi_range'])) {
                switch ($filters['rsi_range']) {
                    case '70-100': // Overbought
                        $query->where('stock_indicators.rsi_14', '>=', 70);
                        break;
                    case '30-70': // Neutral
                        $query->whereBetween('stock_indicators.rsi_14', [30, 70]);
                        break;
                    case '0-30': // Oversold
                        $query->where('stock_indicators.rsi_14', '<=', 30);
                        break;
                }
            }

            // Apply MACD signal filter
            if (isset($filters['macd_signal'])) {
                switch ($filters['macd_signal']) {
                    case 'up': // Bullish
                        $query->whereNotNull('stock_indicators.macd')
                            ->whereNotNull('stock_indicators.macd_signal')
                            ->whereRaw('stock_indicators.macd > stock_indicators.macd_signal');
                        break;
                    case 'down': // Bearish
                        $query->whereNotNull('stock_indicators.macd')
                            ->whereNotNull('stock_indicators.macd_signal')
                            ->whereRaw('stock_indicators.macd < stock_indicators.macd_signal');
                        break;
                }
            }

            // Apply SMA filters
            if (isset($filters['price_vs_sma_20'])) {
                switch ($filters['price_vs_sma_20']) {
                    case 'above':
                        $query->whereNotNull('stock_indicators.sma_20')
                            ->whereRaw('historical_prices.close > stock_indicators.sma_20');
                        break;
                    case 'below':
                        $query->whereNotNull('stock_indicators.sma_20')
                            ->whereRaw('historical_prices.close < stock_indicators.sma_20');
                        break;
                }
            }
            if (isset($filters['price_vs_sma_50'])) {
                switch ($filters['price_vs_sma_50']) {
                    case 'above':
                        $query->whereNotNull('stock_indicators.sma_50')
                            ->whereRaw('historical_prices.close > stock_indicators.sma_50');
                        break;
                    case 'below':
                        $query->whereNotNull('stock_indicators.sma_50')
                            ->whereRaw('historical_prices.close < stock_indicators.sma_50');
                        break;
                }
            }
            if (isset($filters['price_vs_sma_200'])) {
                switch ($filters['price_vs_sma_200']) {
                    case 'above':
                        $query->whereNotNull('stock_indicators.sma_200')
                            ->whereRaw('historical_prices.close > stock_indicators.sma_200');
                        break;
                    case 'below':
                        $query->whereNotNull('stock_indicators.sma_200')
                            ->whereRaw('historical_prices.close < stock_indicators.sma_200');
                        break;
                }
            }

            // Apply Bollinger Band filter
            if (isset($filters['bollinger_position'])) {
                switch ($filters['bollinger_position']) {
                    case 'above_upper':
                        $query->whereRaw('historical_prices.close > stock_indicators.bb_upper');
                        break;
                    case 'below_lower':
                        $query->whereRaw('historical_prices.close < stock_indicators.bb_lower');
                        break;
                    case 'inside':
                        $query->whereRaw('historical_prices.close BETWEEN stock_indicators.bb_lower AND stock_indicators.bb_upper');
                        break;
                }
            }

            // Apply market cap filters
            if (isset($filters['min_market_cap'])) {
                $query->where('historical_prices.market_cap', '>=', $filters['min_market_cap']);
            }
            if (isset($filters['max_market_cap'])) {
                $query->where('historical_prices.market_cap', '<=', $filters['max_market_cap']);
            }

            // Apply sector filter
            if (isset($filters['sector']) && !empty($filters['sector']) && $filters['sector'] !== 'any') {
                $query->where('stocks.sector', $filters['sector']);
            }

            // Apply fundamental filters - Range based
            if (isset($filters['pe_range']) && $filters['pe_range'] !== 'any') {
                switch ($filters['pe_range']) {
                    case 'below_10':
                        $query->whereNotNull('stocks.pe_ratio')->where('stocks.pe_ratio', '<', 10);
                        break;
                    case 'below_20':
                        $query->whereNotNull('stocks.pe_ratio')->where('stocks.pe_ratio', '<', 20);
                        break;
                    case 'below_30':
                        $query->whereNotNull('stocks.pe_ratio')->where('stocks.pe_ratio', '<', 30);
                        break;
                }
            }

            if (isset($filters['pb_range']) && $filters['pb_range'] !== 'any') {
                switch ($filters['pb_range']) {
                    case 'below_1':
                        $query->whereNotNull('stocks.pbv')->where('stocks.pbv', '<', 1);
                        break;
                    case 'below_2':
                        $query->whereNotNull('stocks.pbv')->where('stocks.pbv', '<', 2);
                        break;
                    case 'below_3':
                        $query->whereNotNull('stocks.pbv')->where('stocks.pbv', '<', 3);
                        break;
                }
            }

            if (isset($filters['eps_range']) && $filters['eps_range'] !== 'any') {
                switch ($filters['eps_range']) {
                    case 'below_10':
                        $query->whereNotNull('stocks.eps')->where('stocks.eps', '<', 10);
                        break;
                    case 'below_20':
                        $query->whereNotNull('stocks.eps')->where('stocks.eps', '<', 20);
                        break;
                    case 'below_30':
                        $query->whereNotNull('stocks.eps')->where('stocks.eps', '<', 30);
                        break;
                    case 'above_30':
                        $query->whereNotNull('stocks.eps')->where('stocks.eps', '>', 30);
                        break;
                }
            }

            if (isset($filters['book_value_range']) && $filters['book_value_range'] !== 'any') {
                switch ($filters['book_value_range']) {
                    case 'below_100':
                        $query->whereNotNull('stocks.book_value')->where('stocks.book_value', '<', 100);
                        break;
                    case 'below_200':
                        $query->whereNotNull('stocks.book_value')->where('stocks.book_value', '<', 200);
                        break;
                    case 'below_300':
                        $query->whereNotNull('stocks.book_value')->where('stocks.book_value', '<', 300);
                        break;
                    case 'above_300':
                        $query->whereNotNull('stocks.book_value')->where('stocks.book_value', '>', 300);
                        break;
                }
            }

            if (isset($filters['dividend_yield_range']) && $filters['dividend_yield_range'] !== 'any') {
                switch ($filters['dividend_yield_range']) {
                    case 'above_2_5':
                        $query->whereNotNull('stocks.dividend_percent')->where('stocks.dividend_percent', '>', 2.5);
                        break;
                    case 'above_5':
                        $query->whereNotNull('stocks.dividend_percent')->where('stocks.dividend_percent', '>', 5);
                        break;
                }
            }

            // ROE and ROA filters - DISABLED: financial_statements table is empty
            // TODO: Populate financial_statements table or add ROE/ROA columns to stocks table
            /*
            if (isset($filters['roe_range']) && $filters['roe_range'] !== 'any') {
                switch ($filters['roe_range']) {
                    case 'above_10':
                        $query->whereNotNull('fs.roe')->where('fs.roe', '>', 10);
                        break;
                    case 'above_20':
                        $query->whereNotNull('fs.roe')->where('fs.roe', '>', 20);
                        break;
                    case 'above_30':
                        $query->whereNotNull('fs.roe')->where('fs.roe', '>', 30);
                        break;
                }
            }
            */

            /*
            if (isset($filters['roa_range']) && $filters['roa_range'] !== 'any') {
                switch ($filters['roa_range']) {
                    case 'above_1':
                        $query->whereNotNull('fs.roa')->where('fs.roa', '>', 1);
                        break;
                    case 'above_2':
                        $query->whereNotNull('fs.roa')->where('fs.roa', '>', 2);
                        break;
                    case 'above_3':
                        $query->whereNotNull('fs.roa')->where('fs.roa', '>', 3);
                        break;
                }
            }
            */

            // Graham Number filter - stock is undervalued if price < graham number
            if (isset($filters['graham_number']) && $filters['graham_number'] !== 'any') {
                switch ($filters['graham_number']) {
                    case 'undervalued':
                        // Graham Number = sqrt(22.5 × EPS × Book Value)
                        // Undervalued when: close < graham_number
                        $query->whereNotNull('stocks.eps')
                            ->whereNotNull('stocks.book_value')
                            ->where('stocks.eps', '>', 0)
                            ->where('stocks.book_value', '>', 0)
                            ->whereRaw('historical_prices.close < SQRT(22.5 * stocks.eps * stocks.book_value)');
                        break;
                    case 'overvalued':
                        // Overvalued when: close > graham_number
                        $query->whereNotNull('stocks.eps')
                            ->whereNotNull('stocks.book_value')
                            ->where('stocks.eps', '>', 0)
                            ->where('stocks.book_value', '>', 0)
                            ->whereRaw('historical_prices.close > SQRT(22.5 * stocks.eps * stocks.book_value)');
                        break;
                }
            }

            if (isset($filters['has_bonus']) && $filters['has_bonus']) {
                $query->whereNotNull('stocks.bonus_percent')->where('stocks.bonus_percent', '>', 0);
            }

            // Apply sorting
            $sortBy = $filters['sort_by'] ?? 'symbol';
            $sortOrder = $filters['sort_order'] ?? 'asc';

            $validSortFields = ['symbol', 'close', 'change_percent', 'volume', 'market_cap', 'rsi_14'];
            if (in_array($sortBy, $validSortFields)) {
                $sortColumn = $sortBy === 'symbol' ? 'historical_prices.symbol' : ($sortBy === 'rsi_14' ? 'stock_indicators.rsi_14' : 'historical_prices.' . $sortBy);
                $query->orderBy($sortColumn, $sortOrder);
            }

            // Pagination
            $perPage = $filters['per_page'] ?? 50;

            // Debug: Log the SQL query
            \Log::info('Screener SQL:', ['sql' => $query->toSql(), 'bindings' => $query->getBindings()]);

            $results = $query->paginate($perPage);

            // Cast numeric fields properly
            $formattedData = collect($results->items())->map(function ($item) {
                return [
                    'symbol' => $item->symbol,
                    'name' => $item->name,
                    'sector' => $item->sector,
                    'close' => (float) $item->close,
                    'change_percent' => (float) $item->change_percent,
                    'volume' => (int) $item->volume,
                    'market_cap' => $item->market_cap ? (float) $item->market_cap : null,
                    'rsi_14' => $item->rsi_14 ? (float) $item->rsi_14 : null,
                    'macd' => $item->macd ? (float) $item->macd : null,
                    'macd_signal' => $item->macd_signal ? (float) $item->macd_signal : null,
                    'sma_20' => $item->sma_20 ? (float) $item->sma_20 : null,
                    'sma_50' => $item->sma_50 ? (float) $item->sma_50 : null,
                    'sma_200' => $item->sma_200 ? (float) $item->sma_200 : null,
                    'pe_ratio' => $item->pe_ratio ? (float) $item->pe_ratio : null,
                    'pbv' => $item->pbv ? (float) $item->pbv : null,
                    'eps' => $item->eps ? (float) $item->eps : null,
                    'book_value' => $item->book_value ? (float) $item->book_value : null,
                    'dividend_percent' => $item->dividend_percent ? (float) $item->dividend_percent : null,
                    'bonus_percent' => $item->bonus_percent ? (float) $item->bonus_percent : null,
                ];
            });

            // Format response
            return response()->json([
                'data' => $formattedData,
                'pagination' => [
                    'page' => $results->currentPage(),
                    'per_page' => $results->perPage(),
                    'total' => $results->total(),
                    'total_pages' => $results->lastPage(),
                ]
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get technical indicators for a symbol
     */
    public function indicators(Request $request, $symbol)
    {
        try {
            $days = $request->query('days', 30);

            $response = Http::get("{$this->fastApiUrl}/research/indicators/{$symbol}", [
                'days' => $days
            ]);

            if ($response->successful()) {
                return response()->json($response->json());
            }

            return response()->json([
                'error' => 'Failed to fetch indicators'
            ], 500);
        } catch (\Exception $e) {
            return response()->json([
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get chart data for a symbol
     */
    public function chartData(Request $request, $symbol)
    {
        try {
            $days = $request->query('days', 90);
            $includeIndicators = $request->query('include_indicators', true);

            $response = Http::get("{$this->fastApiUrl}/research/chart/{$symbol}", [
                'days' => $days,
                'include_indicators' => $includeIndicators
            ]);

            if ($response->successful()) {
                return response()->json($response->json());
            }

            return response()->json([
                'error' => 'Failed to fetch chart data'
            ], 500);
        } catch (\Exception $e) {
            return response()->json([
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get top movers (gainers and losers) - Direct database query
     */
    public function getTopMovers()
    {
        $latestDate = HistoricalPrice::max('date');

        $gainers = HistoricalPrice::where('date', $latestDate)
            ->whereNotNull('change_percent')
            ->orderBy('change_percent', 'desc')
            ->limit(10)
            ->get();

        $losers = HistoricalPrice::where('date', $latestDate)
            ->whereNotNull('change_percent')
            ->orderBy('change_percent', 'asc')
            ->limit(10)
            ->get();

        return [
            'date' => $latestDate,
            'gainers' => $gainers,
            'losers' => $losers
        ];
    }

    /**
     * Get list of sectors - Direct database query
     */
    public function getSectors()
    {
        return Stock::select('sector')
            ->selectRaw('COUNT(*) as count')
            ->whereNotNull('sector')
            ->groupBy('sector')
            ->orderBy('sector')
            ->get()
            ->map(function ($item) {
                return [
                    'name' => $item->sector,
                    'count' => $item->count
                ];
            });
    }

    /**
     * Get market summary statistics
     */
    public function marketSummary()
    {
        $latestDate = HistoricalPrice::max('date');

        $summary = [
            'total_stocks' => Stock::count(),
            'trading_date' => $latestDate,
            'total_volume' => HistoricalPrice::where('date', $latestDate)->sum('volume'),
            'total_turnover' => HistoricalPrice::where('date', $latestDate)->sum('turnover'),
            'advancers' => HistoricalPrice::where('date', $latestDate)
                ->where('change_percent', '>', 0)->count(),
            'decliners' => HistoricalPrice::where('date', $latestDate)
                ->where('change_percent', '<', 0)->count(),
            'unchanged' => HistoricalPrice::where('date', $latestDate)
                ->where('change_percent', '=', 0)->count(),
        ];

        return response()->json($summary);
    }

    /**
     * Get stocks with specific technical signals
     */
    public function technicalSignals(Request $request)
    {
        $signal = $request->query('signal', 'oversold');

        $latestDate = StockIndicator::max('date');

        $query = StockIndicator::where('date', $latestDate);

        switch ($signal) {
            case 'oversold':
                $query->where('rsi_14', '<', 30);
                break;
            case 'overbought':
                $query->where('rsi_14', '>', 70);
                break;
            case 'macd_bullish':
                $query->whereRaw('macd > macd_signal');
                break;
            case 'macd_bearish':
                $query->whereRaw('macd < macd_signal');
                break;
            case 'above_sma200':
                $query->whereRaw('EXISTS (
                    SELECT 1 FROM historical_prices hp
                    WHERE hp.symbol = stock_indicators.symbol
                    AND hp.date = stock_indicators.date
                    AND hp.close > stock_indicators.sma_200
                )');
                break;
        }

        $results = $query->with('stock')
            ->limit(50)
            ->get();

        return response()->json([
            'signal' => $signal,
            'date' => $latestDate,
            'count' => $results->count(),
            'stocks' => $results
        ]);
    }
}
