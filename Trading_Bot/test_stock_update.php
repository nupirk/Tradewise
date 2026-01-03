<?php

require __DIR__ . '/vendor/autoload.php';

$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

use App\Models\Stock;

echo "Testing stock updates...\n\n";

// Manually update one stock with fundamental data
$testStock = Stock::where('symbol', 'ACLBSL')->first();

if ($testStock) {
    echo "Before update:\n";
    echo "Symbol: {$testStock->symbol}\n";
    echo "PE Ratio: {$testStock->pe_ratio}\n";
    echo "PBV: {$testStock->pbv}\n";
    echo "EPS: {$testStock->eps}\n\n";

    // Manual update
    $testStock->update([
        'pe_ratio' => 104.03,
        'pbv' => 5.91,
        'eps' => 8.94,
        'dividend_percent' => 0.0,
        'bonus_percent' => 0.0,
    ]);

    echo "After update:\n";
    $testStock->refresh();
    echo "PE Ratio: {$testStock->pe_ratio}\n";
    echo "PBV: {$testStock->pbv}\n";
    echo "EPS: {$testStock->eps}\n";
} else {
    echo "Stock ACLBSL not found!\n";
}

echo "\n\nChecking if updateOrCreate works:\n";

$stock = Stock::updateOrCreate(
    ['symbol' => 'TEST123'],
    [
        'name' => 'Test Company',
        'sector' => 'Test Sector',
        'pe_ratio' => 25.5,
        'pbv' => 3.2,
        'eps' => 15.3,
        'dividend_percent' => 10.5,
        'bonus_percent' => 5.0,
        'is_active' => true,
        'exchange' => 'NEPSE',
    ]
);

echo "Test stock created:\n";
echo "Symbol: {$stock->symbol}\n";
echo "PE Ratio: {$stock->pe_ratio}\n";
echo "PBV: {$stock->pbv}\n";
echo "EPS: {$stock->eps}\n";
echo "Dividend: {$stock->dividend_percent}\n";
echo "Bonus: {$stock->bonus_percent}\n";

// Clean up
$stock->delete();
