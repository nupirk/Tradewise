<?php

require __DIR__ . '/vendor/autoload.php';

$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

use App\Models\Stock;

echo "Checking stocks table...\n\n";

$totalStocks = Stock::count();
echo "Total stocks in database: $totalStocks\n\n";

// Show sample of stocks
$sampleStocks = Stock::limit(5)->get();
echo "Sample stocks:\n";
foreach ($sampleStocks as $stock) {
    echo "Symbol: {$stock->symbol}\n";
    echo "Name: {$stock->name}\n";
    echo "Sector: {$stock->sector}\n";
    echo "PE Ratio: {$stock->pe_ratio}\n";
    echo "PBV: {$stock->pbv}\n";
    echo "EPS: {$stock->eps}\n";
    echo "Dividend %: {$stock->dividend_percent}\n";
    echo "Bonus %: {$stock->bonus_percent}\n";
    echo "---\n";
}

// Check columns
echo "\nChecking table columns:\n";
$columns = \DB::select("SELECT column_name FROM information_schema.columns WHERE table_name = 'stocks' ORDER BY ordinal_position");
foreach ($columns as $col) {
    echo "- {$col->column_name}\n";
}
