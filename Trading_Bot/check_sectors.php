<?php

require __DIR__ . '/vendor/autoload.php';

$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\Stock;

echo "Checking sector data in stocks table:\n\n";

$stocks = Stock::take(10)->get(['symbol', 'name', 'sector']);

foreach ($stocks as $stock) {
    printf(
        "%-10s | %-50s | %s\n",
        $stock->symbol,
        substr($stock->name, 0, 50),
        $stock->sector ?? 'NULL'
    );
}

echo "\n";
echo "Total stocks: " . Stock::count() . "\n";
echo "Stocks with sector: " . Stock::whereNotNull('sector')->count() . "\n";
echo "Stocks without sector: " . Stock::whereNull('sector')->count() . "\n";
