<?php

namespace App\Services;

use App\Models\Stock;
use App\Models\Portfolio;
use App\Models\Position;
use App\Models\MarketData;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;

class PortfolioPriceService
{
    private string $fastapiUrl;

    public function __construct()
    {
        $this->fastapiUrl = config('services.fastapi.url', 'http://127.0.0.1:8001');
    }

    /**
     * Get all unique symbols that need price updates.
     * This includes stocks in active portfolios and active positions.
     */
    public function getActiveSymbols(): array
    {
        // Get symbols from all portfolios
        $portfolioSymbols = Stock::whereHas('portfolios')
            ->where('is_active', true)
            ->pluck('symbol')
            ->toArray();

        // Get symbols from active positions
        $positionSymbols = Position::where('status', 'active')
            ->join('stocks', 'positions.stock_id', '=', 'stocks.id')
            ->pluck('stocks.symbol')
            ->toArray();

        // Combine and remove duplicates
        $allSymbols = array_unique(array_merge($portfolioSymbols, $positionSymbols));

        Log::info('Portfolio Price Service: Found active symbols', [
            'portfolio_symbols' => count($portfolioSymbols),
            'position_symbols' => count($positionSymbols),
            'total_unique' => count($allSymbols),
            'symbols' => $allSymbols
        ]);

        return $allSymbols;
    }

    /**
     * Update price for a specific symbol.
     */
    public function updateSymbolPrice(string $symbol): bool
    {
        try {
            // Get current price from FastAPI
            $response = Http::timeout(10)->get("{$this->fastapiUrl}/price/{$symbol}");

            if (!$response->successful()) {
                Log::warning("Failed to fetch price for {$symbol}", [
                    'status' => $response->status(),
                    'response' => $response->body()
                ]);
                return false;
            }

            $data = $response->json();

            if (!$data['success'] || isset($data['data']['error'])) {
                Log::warning("Price data error for {$symbol}", ['data' => $data]);
                return false;
            }

            $priceInfo = $data['data'];

            // Create or update market data
            $marketData = MarketData::updateOrCreate(
                [
                    'symbol' => $symbol,
                    'market_date' => Carbon::today(),
                    'source' => 'fastapi_cache'
                ],
                [
                    'price' => $this->parsePrice($priceInfo['ltp']),
                    'change_percent' => $this->parseChange($priceInfo['change']),
                    'volume' => $this->parseVolume($priceInfo['volume']),
                    'turnover' => $this->parseTurnover($priceInfo['turnover'] ?? null),
                    'high_price' => $this->parsePrice($priceInfo['high'] ?? null),
                    'low_price' => $this->parsePrice($priceInfo['low'] ?? null),
                    'open_price' => $this->parsePrice($priceInfo['open'] ?? null),
                ]
            );

            // Update current price in active positions
            $this->updatePositionPrices($symbol, $this->parsePrice($priceInfo['ltp']));

            Log::info("Updated price for {$symbol}", [
                'price' => $priceInfo['ltp'],
                'change' => $priceInfo['change'],
                'data_age' => $priceInfo['data_age_minutes'] ?? 'unknown'
            ]);

            return true;
        } catch (\Exception $e) {
            Log::error("Error updating price for {$symbol}", [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            return false;
        }
    }

    /**
     * Update prices for all active symbols.
     */
    public function updateAllActivePrices(): array
    {
        $symbols = $this->getActiveSymbols();
        $results = ['success' => 0, 'failed' => 0, 'symbols' => []];

        foreach ($symbols as $symbol) {
            if ($this->updateSymbolPrice($symbol)) {
                $results['success']++;
                $results['symbols'][] = $symbol;
            } else {
                $results['failed']++;
            }

            // Small delay to avoid overwhelming the FastAPI
            usleep(100000); // 0.1 second delay
        }

        Log::info('Portfolio price update completed', $results);
        return $results;
    }

    /**
     * Update current prices in active positions and calculate P&L.
     */
    private function updatePositionPrices(string $symbol, ?float $currentPrice): void
    {
        if (!$currentPrice) return;

        $positions = Position::where('status', 'active')
            ->whereHas('stock', function ($query) use ($symbol) {
                $query->where('symbol', $symbol);
            })
            ->get();

        foreach ($positions as $position) {
            $position->current_price = $currentPrice;

            // Calculate unrealized P&L
            $entryValue = $position->quantity * $position->entry_price;
            $currentValue = $position->quantity * $currentPrice;
            $position->unrealized_pnl = $currentValue - $entryValue;

            // Update trailing stop loss if enabled
            if ($position->stop_loss_type === 'trailing' && $position->type === 'long') {
                $this->updateTrailingStop($position, $currentPrice);
            }

            $position->save();
        }
    }

    /**
     * Update trailing stop loss based on current price.
     */
    private function updateTrailingStop(Position $position, float $currentPrice): void
    {
        if (!$position->trailing_stop_peak) {
            $position->trailing_stop_peak = $currentPrice;
        }

        // If price is higher than peak, update peak and stop loss
        if ($currentPrice > $position->trailing_stop_peak) {
            $position->trailing_stop_peak = $currentPrice;

            if ($position->stop_loss_percentage) {
                $newStopLoss = $currentPrice * (1 - $position->stop_loss_percentage / 100);
                $position->stop_loss_price = $newStopLoss;
            }
        }
    }

    /**
     * Parse price from scraped data.
     */
    private function parsePrice($price): ?float
    {
        if (!$price || $price === 'N/A') return null;

        // Remove any currency symbols and parse
        $cleanPrice = preg_replace('/[^\d.]/', '', $price);
        return $cleanPrice ? (float) $cleanPrice : null;
    }

    /**
     * Parse change percentage.
     */
    private function parseChange($change): ?float
    {
        if (!$change || $change === 'N/A') return null;

        // Extract percentage value
        $cleanChange = preg_replace('/[^\d.-]/', '', $change);
        return $cleanChange ? (float) $cleanChange : null;
    }

    /**
     * Parse volume from scraped data.
     */
    private function parseVolume($volume): ?int
    {
        if (!$volume || $volume === 'N/A') return null;

        // Remove commas and parse
        $cleanVolume = preg_replace('/[^\d]/', '', $volume);
        return $cleanVolume ? (int) $cleanVolume : null;
    }

    /**
     * Parse turnover from scraped data.
     */
    private function parseTurnover($turnover): ?float
    {
        if (!$turnover || $turnover === 'N/A') return null;

        // Remove currency symbols and commas
        $cleanTurnover = preg_replace('/[^\d.]/', '', $turnover);
        return $cleanTurnover ? (float) $cleanTurnover : null;
    }

    /**
     * Get portfolio performance summary.
     */
    public function getPortfolioSummary(int $userId): array
    {
        $user = \App\Models\User::find($userId);
        if (!$user) return [];

        $portfolios = $user->portfolios()->with(['stocks', 'activePositions'])->get();

        $summary = [
            'total_portfolios' => $portfolios->count(),
            'total_stocks_tracked' => $portfolios->sum(fn($p) => $p->stocks->count()),
            'total_active_positions' => $user->activePositions()->count(),
            'total_portfolio_value' => 0,
            'total_unrealized_pnl' => 0,
            'portfolios' => []
        ];

        foreach ($portfolios as $portfolio) {
            $portfolioData = [
                'id' => $portfolio->id,
                'name' => $portfolio->name,
                'stocks_count' => $portfolio->stocks->count(),
                'positions_count' => $portfolio->activePositions->count(),
                'total_value' => $portfolio->total_value,
                'total_pnl' => $portfolio->total_pnl,
                'performance_percentage' => $portfolio->performance_percentage,
            ];

            $summary['portfolios'][] = $portfolioData;
            $summary['total_portfolio_value'] += $portfolio->total_value;
            $summary['total_unrealized_pnl'] += $portfolio->total_pnl;
        }

        return $summary;
    }
}
