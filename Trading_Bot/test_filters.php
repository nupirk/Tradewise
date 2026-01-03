<?php

require __DIR__ . '/vendor/autoload.php';

$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

// Test query for commercial banks with the specified filters
$stocks = DB::table('stocks')
    ->where('sector', 'Commercial Banks')
    ->whereNotNull('dividend_percent')
    ->where('dividend_percent', '>', 2.5)
    ->whereNotNull('eps')
    ->where('eps', '<', 30)
    ->whereNotNull('book_value')
    ->where('book_value', '>', 0)
    ->select('symbol', 'name', 'dividend_percent', 'eps', 'pe_ratio', 'book_value')
    ->get();

echo count($stocks) . " banks found matching filters:\n";
echo "Dividend > 2.5%, EPS < 30, Sector = Commercial Banks\n\n";

foreach ($stocks as $stock) {
    $graham = sqrt(22.5 * $stock->eps * $stock->book_value);
    echo sprintf(
        "%-10s %-30s Div: %5.2f%% EPS: %6.2f BV: %8.2f PE: %5.2f Graham: %8.2f\n",
        $stock->symbol,
        $stock->name,
        $stock->dividend_percent,
        $stock->eps,
        $stock->book_value,
        $stock->pe_ratio ?? 0,
        $graham
    );
}

// Now test with current price to see which are undervalued
echo "\n\n--- Checking with current prices (Graham undervalued) ---\n\n";

$undervalued = DB::table('historical_prices')
    ->join(
        DB::raw('(SELECT symbol, MAX(date) as max_date FROM historical_prices GROUP BY symbol) as latest'),
        function ($join) {
            $join->on('historical_prices.symbol', '=', 'latest.symbol')
                ->on('historical_prices.date', '=', 'latest.max_date');
        }
    )
    ->join('stocks', 'historical_prices.symbol', '=', 'stocks.symbol')
    ->where('stocks.sector', 'Commercial Banks')
    ->whereNotNull('stocks.dividend_percent')
    ->where('stocks.dividend_percent', '>', 2.5)
    ->whereNotNull('stocks.eps')
    ->where('stocks.eps', '<', 30)
    ->whereNotNull('stocks.book_value')
    ->where('stocks.book_value', '>', 0)
    ->where('stocks.eps', '>', 0)
    ->whereRaw('historical_prices.close < SQRT(22.5 * stocks.eps * stocks.book_value)')
    ->select(
        'historical_prices.symbol',
        'stocks.name',
        'historical_prices.close',
        'stocks.dividend_percent',
        'stocks.eps',
        'stocks.book_value',
        'stocks.pe_ratio'
    )
    ->get();

echo count($undervalued) . " banks are undervalued according to Graham:\n\n";

foreach ($undervalued as $stock) {
    $graham = sqrt(22.5 * $stock->eps * $stock->book_value);
    $discount = (($graham - $stock->close) / $graham) * 100;
    echo sprintf(
        "%-10s %-30s Price: %7.2f Graham: %7.2f Discount: %5.1f%% Div: %5.2f%%\n",
        $stock->symbol,
        $stock->name,
        $stock->close,
        $graham,
        $discount,
        $stock->dividend_percent
    );
}
