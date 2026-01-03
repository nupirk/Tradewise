<?php

namespace App\Services;

use App\Models\User;
use App\Models\Position;
use Illuminate\Support\Facades\Log;

class PortfolioService
{
    private PriceCacheService $priceCacheService;

    public function __construct(PriceCacheService $priceCacheService)
    {
        $this->priceCacheService = $priceCacheService;
    }

    /**
     * Get comprehensive portfolio summary with real-time prices
     */
    public function getPortfolioSummary(User $user): array
    {
        try {
            // Get price cache using the new service
            $priceCache = $this->priceCacheService->getPriceCache();

            // Get all open positions
            $positions = $user->positions()
                ->where('status', 'open')
                ->with('stock')
                ->get();

            // Get all holdings
            $holdings = \App\Models\PortfolioHolding::whereHas('portfolio', function ($query) use ($user) {
                $query->where('user_id', $user->id);
            })->with('stock')->get();

            if ($positions->isEmpty() && $holdings->isEmpty()) {
                return [
                    'total_value' => 0,
                    'total_cost' => 0,
                    'total_pl' => 0,
                    'total_pl_percent' => 0,
                    'positions_count' => 0,
                    'todays_change' => 0,
                    'todays_change_percent' => 0,
                    'best_performer' => null,
                    'worst_performer' => null,
                ];
            }

            $totalValue = 0;
            $totalCost = 0;
            $allItems = [];

            // Process positions
            foreach ($positions as $position) {
                $symbol = $position->stock->symbol;
                $quantity = $position->quantity;
                $entryPrice = $position->entry_price;

                // Get current price from cache
                $currentPrice = $this->getCurrentPrice($symbol, $priceCache, $entryPrice);

                $positionValue = $currentPrice * $quantity;
                $positionCost = $entryPrice * $quantity;
                $positionPL = $positionValue - $positionCost;
                $positionPLPercent = $positionCost > 0 ? ($positionPL / $positionCost * 100) : 0;

                $totalValue += $positionValue;
                $totalCost += $positionCost;

                $allItems[] = [
                    'symbol' => $symbol,
                    'type' => 'position',
                    'current_price' => $currentPrice,
                    'value' => $positionValue,
                    'cost' => $positionCost,
                    'pl' => $positionPL,
                    'pl_percent' => $positionPLPercent,
                ];
            }

            // Process holdings
            foreach ($holdings as $holding) {
                $symbol = $holding->stock->symbol;
                $quantity = $holding->quantity;
                $entryPrice = $holding->entry_price;

                // Get current price from cache
                $currentPrice = $this->getCurrentPrice($symbol, $priceCache, $entryPrice);

                $holdingValue = $currentPrice * $quantity;
                $holdingCost = $entryPrice * $quantity;
                $holdingPL = $holdingValue - $holdingCost;
                $holdingPLPercent = $holdingCost > 0 ? ($holdingPL / $holdingCost * 100) : 0;

                $totalValue += $holdingValue;
                $totalCost += $holdingCost;

                $allItems[] = [
                    'symbol' => $symbol,
                    'type' => 'holding',
                    'current_price' => $currentPrice,
                    'value' => $holdingValue,
                    'cost' => $holdingCost,
                    'pl' => $holdingPL,
                    'pl_percent' => $holdingPLPercent,
                ];
            }

            $totalPL = $totalValue - $totalCost;
            $totalPLPercent = $totalCost > 0 ? ($totalPL / $totalCost * 100) : 0;

            // Find best and worst performers from all items
            usort($allItems, fn($a, $b) => $b['pl_percent'] <=> $a['pl_percent']);
            $bestPerformer = $allItems[0] ?? null;
            $worstPerformer = end($allItems) ?: null;

            return [
                'total_value' => $totalValue,
                'total_cost' => $totalCost,
                'total_pl' => $totalPL,
                'total_pl_percent' => $totalPLPercent,
                'positions_count' => $positions->count() + $holdings->count(),
                'todays_change' => 0, // TODO: Calculate based on previous day's close
                'todays_change_percent' => 0,
                'best_performer' => $bestPerformer ? [
                    'symbol' => $bestPerformer['symbol'],
                    'pl_percent' => $bestPerformer['pl_percent'],
                    'pl' => $bestPerformer['pl'],
                ] : null,
                'worst_performer' => $worstPerformer ? [
                    'symbol' => $worstPerformer['symbol'],
                    'pl_percent' => $worstPerformer['pl_percent'],
                    'pl' => $worstPerformer['pl'],
                ] : null,
            ];
        } catch (\Exception $e) {
            Log::error('Portfolio summary failed', [
                'error' => $e->getMessage(),
                'user_id' => $user->id,
            ]);

            return [
                'total_value' => 0,
                'total_cost' => 0,
                'total_pl' => 0,
                'total_pl_percent' => 0,
                'positions_count' => 0,
                'todays_change' => 0,
                'todays_change_percent' => 0,
                'best_performer' => null,
                'worst_performer' => null,
                'error' => $e->getMessage(),
            ];
        }
    }

    /**
     * Get detailed position data with real-time prices
     */
    public function getPositionsWithLivePrices(User $user): array
    {
        try {
            $priceCache = $this->priceCacheService->getPriceCache();

            $positions = $user->positions()
                ->where('status', 'open')
                ->with('stock')
                ->get();

            return $positions->map(function ($position) use ($priceCache) {
                $symbol = $position->stock->symbol;
                $currentPrice = $this->getCurrentPrice($symbol, $priceCache, $position->entry_price);

                $quantity = $position->quantity;
                $entryPrice = $position->entry_price;
                $currentValue = $currentPrice * $quantity;
                $costBasis = $entryPrice * $quantity;
                $pl = $currentValue - $costBasis;
                $plPercent = $costBasis > 0 ? ($pl / $costBasis * 100) : 0;

                return [
                    'id' => $position->id,
                    'symbol' => $symbol,
                    'name' => $position->stock->name,
                    'type' => $position->type,
                    'quantity' => $quantity,
                    'entry_price' => $entryPrice,
                    'current_price' => $currentPrice,
                    'cost_basis' => $costBasis,
                    'current_value' => $currentValue,
                    'pl' => $pl,
                    'pl_percent' => $plPercent,
                    'status' => $position->status,
                    'stop_loss' => $position->stop_loss,
                    'take_profit' => $position->take_profit,
                    'created_at' => $position->created_at->format('Y-m-d H:i:s'),
                ];
            })->toArray();
        } catch (\Exception $e) {
            Log::error('Get positions failed', [
                'error' => $e->getMessage(),
                'user_id' => $user->id,
            ]);

            return [];
        }
    }

    /**
     * Get price cache from FastAPI's cache file
     */
    private function getPriceCache(): array
    {
        try {
            // Allow overriding cache file path via config/services.php -> services.fastapi.cache_file
            $cacheFilePath = config('services.fastapi.cache_file') ?: base_path('../FastAPI_Service/price_cache.json');

            if (!file_exists($cacheFilePath)) {
                Log::warning('Price cache file not found', ['path' => $cacheFilePath]);
                return [];
            }

            $cacheContent = file_get_contents($cacheFilePath);
            $cacheData = json_decode($cacheContent, true);

            if (!is_array($cacheData) || !isset($cacheData['data'])) {
                Log::warning('Price cache file is invalid or missing "data" key', ['path' => $cacheFilePath]);
                return [];
            }

            return $cacheData['data'] ?? [];
        } catch (\Exception $e) {
            Log::error('Failed to read price cache', ['error' => $e->getMessage()]);
            return [];
        }
    }

    /**
     * Get current price for a symbol from cache or fallback to entry price
     */
    private function getCurrentPrice(string $symbol, array $priceCache, float $fallbackPrice): float
    {
        // Normalize symbol to uppercase to match FastAPI cache keys
        $sym = strtoupper(trim($symbol));

        if (isset($priceCache[$sym]['ltp'])) {
            $ltpStr = str_replace(',', '', trim($priceCache[$sym]['ltp']));

            if ($ltpStr !== 'N/A' && $ltpStr !== '' && is_numeric($ltpStr)) {
                $price = (float)$ltpStr;
                if ($price > 0) {
                    return $price;
                }
            }
        } else {
            // Try fallback: sometimes cache keys are stored lowercase
            $lower = strtolower($sym);
            if (isset($priceCache[$lower]['ltp'])) {
                $ltpStr = str_replace(',', '', trim($priceCache[$lower]['ltp']));
                if ($ltpStr !== 'N/A' && $ltpStr !== '' && is_numeric($ltpStr)) {
                    $price = (float)$ltpStr;
                    if ($price > 0) {
                        return $price;
                    }
                }
            }
        }

        // If we reach here, log a debug message to help troubleshooting
        Log::debug('Using fallback price for symbol', ['symbol' => $symbol, 'cache_key_tried' => $sym]);

        return $fallbackPrice;
    }

    /**
     * Get sector breakdown of portfolio
     */
    public function getSectorBreakdown(User $user): array
    {
        try {
            $priceCache = $this->priceCacheService->getPriceCache();

            $positions = $user->positions()
                ->where('status', 'open')
                ->with('stock')
                ->get();

            if ($positions->isEmpty()) {
                return [];
            }

            $sectorData = [];
            $totalValue = 0;

            foreach ($positions as $position) {
                $symbol = $position->stock->symbol;
                $sector = $position->stock->sector ?? 'Unknown';
                $currentPrice = $this->getCurrentPrice($symbol, $priceCache, $position->entry_price);
                $positionValue = $currentPrice * $position->quantity;

                $totalValue += $positionValue;

                if (!isset($sectorData[$sector])) {
                    $sectorData[$sector] = [
                        'sector' => $sector,
                        'value' => 0,
                        'count' => 0,
                        'stocks' => [],
                    ];
                }

                $sectorData[$sector]['value'] += $positionValue;
                $sectorData[$sector]['count']++;
                $sectorData[$sector]['stocks'][] = $symbol;
            }

            // Calculate percentages and sort by value
            $result = [];
            foreach ($sectorData as $sector => $data) {
                $result[] = [
                    'sector' => $sector,
                    'value' => $data['value'],
                    'percentage' => $totalValue > 0 ? ($data['value'] / $totalValue * 100) : 0,
                    'count' => $data['count'],
                    'stocks' => $data['stocks'],
                ];
            }

            // Sort by value descending
            usort($result, fn($a, $b) => $b['value'] <=> $a['value']);

            return $result;
        } catch (\Exception $e) {
            Log::error('Sector breakdown failed', [
                'error' => $e->getMessage(),
                'user_id' => $user->id,
            ]);

            return [];
        }
    }

    /**
     * Calculate diversification score (0-10)
     * Higher score = better diversification
     */
    public function calculateDiversificationScore(array $sectorBreakdown): float
    {
        if (empty($sectorBreakdown)) {
            return 0;
        }

        $sectorCount = count($sectorBreakdown);
        $percentages = array_column($sectorBreakdown, 'percentage');

        // Calculate Herfindahl-Hirschman Index (HHI)
        $hhi = 0;
        foreach ($percentages as $percentage) {
            $hhi += pow($percentage, 2);
        }

        // Convert HHI to 0-10 scale
        // HHI ranges from 10000 (monopoly) to 0 (perfect diversification)
        // We invert it so higher score = better diversification
        $score = 10 - ($hhi / 1000);

        // Bonus for having more sectors
        $sectorBonus = min($sectorCount * 0.5, 2); // Max 2 points bonus

        $finalScore = min(max($score + $sectorBonus, 0), 10);

        return round($finalScore, 1);
    }
}
