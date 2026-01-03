<?php

require __DIR__ . '/vendor/autoload.php';

$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

use App\Models\Stock;
use App\Models\HistoricalPrice;
use App\Models\StockIndicator;

echo "Testing Fundamental Screener...\n\n";

// Test 1: Check if stocks have fundamental data
echo "1. Checking stocks with PE ratio data:\n";
$stocksWithPE = Stock::whereNotNull('pe_ratio')->count();
echo "   Total stocks with PE ratio: $stocksWithPE\n";

$sampleStocksWithPE = Stock::whereNotNull('pe_ratio')
    ->select('symbol', 'name', 'pe_ratio', 'pbv', 'eps', 'dividend_percent', 'bonus_percent')
    ->limit(5)
    ->get();

foreach ($sampleStocksWithPE as $stock) {
    echo "   - {$stock->symbol}: PE={$stock->pe_ratio}, PBV={$stock->pbv}, EPS={$stock->eps}, Div={$stock->dividend_percent}%\n";
}

// Test 2: Check if the query joins work
echo "\n2. Testing screener query with fundamental filters:\n";

$latestDateSubquery = HistoricalPrice::selectRaw('symbol, MAX(date) as max_date')
    ->groupBy('symbol');

$query = HistoricalPrice::query()
    ->select(
        'historical_prices.symbol',
        'stocks.name',
        'historical_prices.close',
        'stocks.pe_ratio',
        'stocks.pbv',
        'stocks.eps',
        'stocks.dividend_percent',
        'stocks.bonus_percent'
    )
    ->joinSub($latestDateSubquery, 'latest', function ($join) {
        $join->on('historical_prices.symbol', '=', 'latest.symbol')
            ->on('historical_prices.date', '=', 'latest.max_date');
    })
    ->leftJoin('stocks', 'historical_prices.symbol', '=', 'stocks.symbol')
    ->whereNotNull('stocks.pe_ratio')
    ->where('stocks.pe_ratio', '>', 0)
    ->limit(10);

$results = $query->get();

echo "   Found " . $results->count() . " stocks with fundamentals\n";
foreach ($results as $stock) {
    echo "   - {$stock->symbol} ({$stock->name}): PE={$stock->pe_ratio}, PBV={$stock->pbv}, EPS={$stock->eps}\n";
}

// Test 3: Test specific fundamental filters
echo "\n3. Testing specific filters (PE ratio between 10 and 30):\n";

$filteredQuery = HistoricalPrice::query()
    ->select(
        'historical_prices.symbol',
        'stocks.name',
        'historical_prices.close',
        'stocks.pe_ratio',
        'stocks.pbv',
        'stocks.eps'
    )
    ->joinSub($latestDateSubquery, 'latest', function ($join) {
        $join->on('historical_prices.symbol', '=', 'latest.symbol')
            ->on('historical_prices.date', '=', 'latest.max_date');
    })
    ->leftJoin('stocks', 'historical_prices.symbol', '=', 'stocks.symbol')
    ->where('stocks.pe_ratio', '>=', 10)
    ->where('stocks.pe_ratio', '<=', 30)
    ->limit(10);

$filteredResults = $filteredQuery->get();

echo "   Found " . $filteredResults->count() . " stocks with PE between 10-30\n";
foreach ($filteredResults as $stock) {
    echo "   - {$stock->symbol}: PE={$stock->pe_ratio}, PBV={$stock->pbv}, EPS={$stock->eps}\n";
}

// Test 4: Check for bonus shares
echo "\n4. Testing bonus shares filter:\n";

$bonusQuery = Stock::whereNotNull('bonus_percent')
    ->where('bonus_percent', '>', 0)
    ->select('symbol', 'name', 'bonus_percent', 'pe_ratio', 'pbv')
    ->limit(10);

$bonusStocks = $bonusQuery->get();

echo "   Found " . $bonusStocks->count() . " stocks with bonus shares\n";
foreach ($bonusStocks as $stock) {
    echo "   - {$stock->symbol}: Bonus={$stock->bonus_percent}%, PE={$stock->pe_ratio}, PBV={$stock->pbv}\n";
}

echo "\n✅ Test complete!\n";
