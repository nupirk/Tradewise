<?php

require __DIR__ . '/vendor/autoload.php';

$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\HistoricalPrice;
use App\Models\StockIndicator;
use App\Models\Stock;

echo "Testing Stock Screener Query\n";
echo "============================\n\n";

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
        'stock_indicators.sma_200'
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

echo "Total stocks with latest prices: " . $query->count() . "\n\n";

// Get a sample
$results = $query->limit(10)->get();

echo "Sample Results:\n";
echo str_repeat("-", 120) . "\n";
printf(
    "%-10s | %-40s | %-20s | %10s | %8s | %10s\n",
    "Symbol",
    "Name",
    "Sector",
    "Price",
    "Volume",
    "Change %"
);
echo str_repeat("-", 120) . "\n";

foreach ($results as $stock) {
    printf(
        "%-10s | %-40s | %-20s | %10.2f | %8d | %9.2f%%\n",
        $stock->symbol,
        substr($stock->name ?? 'N/A', 0, 40),
        substr($stock->sector ?? 'N/A', 0, 20),
        $stock->close ?? 0,
        $stock->volume ?? 0,
        $stock->change_percent ?? 0
    );
}

echo "\n\nTesting with filters:\n";
echo str_repeat("=", 60) . "\n";

// Test price filter
$priceFiltered = clone $query;
$priceFiltered->where('historical_prices.close', '>=', 500)
    ->where('historical_prices.close', '<=', 1000);
echo "Stocks between Rs. 500-1000: " . $priceFiltered->count() . "\n";

// Test volume filter
$volumeFiltered = clone $query;
$volumeFiltered->where('historical_prices.volume', '>=', 10000);
echo "Stocks with volume >= 10,000: " . $volumeFiltered->count() . "\n";

// Test sector filter
$sectorFiltered = clone $query;
$sectorFiltered->where('stocks.sector', 'Commercial Banks');
echo "Commercial Banks: " . $sectorFiltered->count() . "\n";

echo "\n\nChecking available sectors:\n";
$sectors = Stock::select('sector')
    ->selectRaw('COUNT(*) as count')
    ->whereNotNull('sector')
    ->groupBy('sector')
    ->orderBy('count', 'desc')
    ->get();

foreach ($sectors as $sector) {
    echo "  - {$sector->sector}: {$sector->count} stocks\n";
}
