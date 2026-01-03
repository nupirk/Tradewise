<?php

require __DIR__ . '/vendor/autoload.php';

$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

use Illuminate\Support\Facades\DB;

echo "Checking actual database schema...\n\n";

// Get table info directly from PostgreSQL
$columns = DB::select("
    SELECT column_name, data_type, is_nullable, column_default
    FROM information_schema.columns
    WHERE table_name = 'stocks'
    AND column_name IN ('pe_ratio', 'pbv', 'eps', 'dividend_percent', 'bonus_percent', 'market_price')
    ORDER BY column_name
");

if (empty($columns)) {
    echo "❌ Fundamental columns NOT FOUND in database!\n";
    echo "\nAll columns in stocks table:\n";
    $allColumns = DB::select("SELECT column_name FROM information_schema.columns WHERE table_name = 'stocks' ORDER BY ordinal_position");
    foreach ($allColumns as $col) {
        echo "- {$col->column_name}\n";
    }
} else {
    echo "✓ Fundamental columns found:\n";
    foreach ($columns as $col) {
        echo "- {$col->column_name} ({$col->data_type}) nullable: {$col->is_nullable}\n";
    }
}

// Try a raw query to update
echo "\n\nTrying raw SQL update...\n";
DB::statement("UPDATE stocks SET pe_ratio = 99.99, pbv = 8.88, eps = 7.77 WHERE symbol = 'ACLBSL'");

$testStock = DB::selectOne("SELECT symbol, pe_ratio, pbv, eps FROM stocks WHERE symbol = 'ACLBSL'");
echo "ACLBSL after raw update:\n";
echo "PE: {$testStock->pe_ratio}, PBV: {$testStock->pbv}, EPS: {$testStock->eps}\n";
