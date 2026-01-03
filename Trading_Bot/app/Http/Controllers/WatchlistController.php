<?php

namespace App\Http\Controllers;

use App\Models\Stock;
use App\Models\Watchlist;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;

class WatchlistController extends Controller
{
    /**
     * Get user's watchlist with current prices.
     */
    public function index(): JsonResponse
    {
        $user = Auth::user();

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

        $watchlist = Watchlist::where('user_id', $user->id)
            ->with('stock')
            ->get()
            ->map(function ($item) use ($priceCache) {
                $stock = $item->stock;
                $symbol = strtoupper($stock->symbol);
                $priceData = $priceCache[$symbol] ?? null;

                // Parse LTP (remove commas and convert to float)
                $currentPrice = null;
                if ($priceData && isset($priceData['ltp'])) {
                    $currentPrice = (float) str_replace(',', '', $priceData['ltp']);
                }

                // Parse change percent (remove % sign if present)
                $changePercent = null;
                if ($priceData && isset($priceData['change'])) {
                    $changePercent = (float) str_replace(['%', ','], '', $priceData['change']);
                }

                // Parse volume (remove commas)
                $volume = null;
                if ($priceData && isset($priceData['volume'])) {
                    $volume = (int) str_replace(',', '', $priceData['volume']);
                }

                return [
                    'id' => $item->id,
                    'stock_id' => $stock->id,
                    'symbol' => $stock->symbol,
                    'name' => $stock->name,
                    'current_price' => $currentPrice,
                    'change_percent' => $changePercent,
                    'volume' => $volume,
                    'notes' => $item->notes,
                    'added_at' => $item->created_at->toIso8601String(),
                ];
            });

        return response()->json([
            'success' => true,
            'watchlist' => $watchlist,
        ]);
    }

    /**
     * Add a stock to watchlist.
     */
    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'symbol' => 'required|string|max:10',
            'notes' => 'nullable|string|max:255',
        ]);

        $user = Auth::user();
        $symbol = strtoupper($request->symbol);

        // Get or create stock
        $stock = Stock::firstOrCreate(
            ['symbol' => $symbol],
            ['name' => $symbol . ' Ltd', 'is_active' => true]
        );

        // Check if already in watchlist
        $existing = Watchlist::where('user_id', $user->id)
            ->where('stock_id', $stock->id)
            ->first();

        if ($existing) {
            return response()->json([
                'success' => false,
                'message' => "{$symbol} is already in your watchlist",
            ], 409);
        }

        // Add to watchlist
        $watchlistItem = Watchlist::create([
            'user_id' => $user->id,
            'stock_id' => $stock->id,
            'notes' => $request->notes,
        ]);

        Log::info('Stock added to watchlist', [
            'user_id' => $user->id,
            'symbol' => $symbol,
        ]);

        return response()->json([
            'success' => true,
            'message' => "{$symbol} added to watchlist",
            'watchlist_item' => [
                'id' => $watchlistItem->id,
                'symbol' => $stock->symbol,
                'name' => $stock->name,
            ],
        ], 201);
    }

    /**
     * Remove a stock from watchlist.
     */
    public function destroy(int $id): JsonResponse
    {
        $user = Auth::user();

        $watchlistItem = Watchlist::where('id', $id)
            ->where('user_id', $user->id)
            ->first();

        if (!$watchlistItem) {
            return response()->json([
                'success' => false,
                'message' => 'Watchlist item not found',
            ], 404);
        }

        $symbol = $watchlistItem->stock->symbol;
        $watchlistItem->delete();

        Log::info('Stock removed from watchlist', [
            'user_id' => $user->id,
            'symbol' => $symbol,
        ]);

        return response()->json([
            'success' => true,
            'message' => "{$symbol} removed from watchlist",
        ]);
    }

    /**
     * Check if a stock is in user's watchlist.
     */
    public function check(string $symbol): JsonResponse
    {
        $user = Auth::user();
        $symbol = strtoupper($symbol);

        $stock = Stock::where('symbol', $symbol)->first();

        if (!$stock) {
            return response()->json([
                'success' => true,
                'in_watchlist' => false,
            ]);
        }

        $inWatchlist = Watchlist::where('user_id', $user->id)
            ->where('stock_id', $stock->id)
            ->exists();

        return response()->json([
            'success' => true,
            'in_watchlist' => $inWatchlist,
        ]);
    }
}
