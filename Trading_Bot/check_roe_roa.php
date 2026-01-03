<?php

require __DIR__ . '/vendor/autoload.php';

$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

echo "Checking stocks table structure and ROE/ROA data...\n\n";

// Check if stocks table has roe and roa columns
$columns = DB::select("SELECT column_name FROM information_schema.columns WHERE table_name = 'stocks' AND column_name IN ('roe', 'roa')");
echo "Columns in stocks table: ";
foreach ($columns as $col) {
    echo $col->column_name . " ";
}
echo "\n\n";

// Check if there's any ROE/ROA data in stocks table
$stocksWithROE = DB::table('stocks')->whereNotNull('roe')->count();
echo "Stocks with ROE data: " . $stocksWithROE . "\n";

if ($stocksWithROE > 0) {
    echo "\nSample stocks with ROE:\n";
    $samples = DB::table('stocks')
        ->select('symbol', 'name', 'roe', 'roa')
        ->whereNotNull('roe')
        ->limit(10)
        ->get();

    foreach ($samples as $stock) {
        echo sprintf(
            "%-10s %-30s ROE: %6.2f%% ROA: %6.2f%%\n",
            $stock->symbol,
            substr($stock->name, 0, 30),
            $stock->roe ?? 0,
            $stock->roa ?? 0
        );
    }

    echo "\nStocks with ROE > 10: " . DB::table('stocks')->where('roe', '>', 10)->count() . "\n";
    echo "Stocks with ROA > 1: " . DB::table('stocks')->where('roa', '>', 1)->count() . "\n";
}

echo "\n\nChecking financial_statements table...\n";
echo "Total rows: " . DB::table('financial_statements')->count() . "\n";
