<?php

namespace App\Http\Controllers;

use App\Models\HistoricalPrice;
use App\Models\StockIndicator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ChartController extends Controller
{
    /**
     * Get chart data for a specific symbol
     */
    public function getData(Request $request, string $symbol)
    {
        $days = $request->input('days', 365); // Default to 1 year

        // Log the request
        \Log::info("Chart data requested", [
            'symbol' => $symbol,
            'days' => $days
        ]);

        // Fetch historical prices - get the most recent N days of data
        // Order by date DESC to get newest first, then limit to requested days
        $prices = HistoricalPrice::where('symbol', $symbol)
            ->orderBy('date', 'desc')
            ->limit($days)
            ->get(['date', 'open', 'high', 'low', 'close', 'volume'])
            ->sortBy('date') // Sort ascending for chart display
            ->values();

        // Log the date range
        \Log::info("Data fetched", [
            'count' => $prices->count(),
            'first_date' => $prices->first()?->date,
            'last_date' => $prices->last()?->date
        ]);

        // Fetch indicators for the same date range
        $minDate = $prices->first()?->date;
        $maxDate = $prices->last()?->date;

        $indicators = StockIndicator::where('symbol', $symbol)
            ->when($minDate, fn($q) => $q->where('date', '>=', $minDate))
            ->when($maxDate, fn($q) => $q->where('date', '<=', $maxDate))
            ->orderBy('date', 'asc')
            ->get();

        // Map indicators by date for easy lookup
        $indicatorsMap = $indicators->keyBy(function ($item) {
            return $item->date->format('Y-m-d');
        });

        $chartData = $prices->map(function ($price) use ($indicatorsMap) {
            $dateStr = $price->date->format('Y-m-d');
            $indicator = $indicatorsMap->get($dateStr);

            return [
                'time' => $dateStr,
                'open' => (float) $price->open,
                'high' => (float) $price->high,
                'low' => (float) $price->low,
                'close' => (float) $price->close,
                'volume' => (int) $price->volume,
                'indicators' => $indicator ? [
                    'rsi' => (float) $indicator->rsi_14,
                    'macd' => (float) $indicator->macd,
                    'macd_signal' => (float) $indicator->macd_signal,
                    'macd_hist' => (float) $indicator->macd_histogram,
                    'sma_20' => (float) $indicator->sma_20,
                    'sma_50' => (float) $indicator->sma_50,
                    'sma_200' => (float) $indicator->sma_200,
                    'bb_upper' => (float) $indicator->bb_upper,
                    'bb_lower' => (float) $indicator->bb_lower,
                ] : null
            ];
        });

        return response()->json([
            'symbol' => strtoupper($symbol),
            'data' => $chartData
        ]);
    }
}
