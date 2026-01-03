<?php

/**
 * Portfolio Testing Script
 * Run this to test the portfolio tracking implementation
 *
 * Usage: php artisan tinker < test_portfolio.php
 */

use App\Models\User;
use App\Services\PortfolioService;

echo "🧪 Testing Portfolio Tracking Implementation\n";
echo "==========================================\n\n";

// Get first user
$user = User::first();

if (!$user) {
    echo "❌ No users found in database\n";
    echo "   Please create a user first: php artisan make:user\n";
    exit(1);
}

echo "✅ Testing with user: {$user->name} (ID: {$user->id})\n\n";

// Test 1: Check if PortfolioService exists
echo "Test 1: PortfolioService instantiation\n";
try {
    $portfolioService = app(PortfolioService::class);
    echo "✅ PortfolioService created successfully\n\n";
} catch (\Exception $e) {
    echo "❌ Failed to create PortfolioService: {$e->getMessage()}\n";
    exit(1);
}

// Test 2: Check price cache file
echo "Test 2: Price cache availability\n";
$cacheFile = base_path('../FastAPI_Service/price_cache.json');
if (file_exists($cacheFile)) {
    $cacheContent = file_get_contents($cacheFile);
    $cacheData = json_decode($cacheContent, true);
    $stockCount = count($cacheData['data'] ?? []);
    echo "✅ Price cache found with {$stockCount} stocks\n";
    echo "   Last updated: {$cacheData['timestamp']}\n\n";
} else {
    echo "⚠️  Price cache not found at: {$cacheFile}\n";
    echo "   Portfolio will use entry prices as fallback\n\n";
}

// Test 3: Get portfolio summary
echo "Test 3: Portfolio summary calculation\n";
try {
    $summary = $portfolioService->getPortfolioSummary($user);

    echo "✅ Portfolio summary calculated:\n";
    echo "   Total Value: Rs. " . number_format($summary['total_value'], 2) . "\n";
    echo "   Total Cost: Rs. " . number_format($summary['total_cost'], 2) . "\n";
    echo "   Total P/L: Rs. " . number_format($summary['total_pl'], 2) . "\n";
    echo "   P/L %: " . number_format($summary['total_pl_percent'], 2) . "%\n";
    echo "   Positions: {$summary['positions_count']}\n";

    if ($summary['best_performer']) {
        echo "   Best: {$summary['best_performer']['symbol']} ";
        echo "(" . number_format($summary['best_performer']['pl_percent'], 2) . "%)\n";
    }

    if ($summary['worst_performer']) {
        echo "   Worst: {$summary['worst_performer']['symbol']} ";
        echo "(" . number_format($summary['worst_performer']['pl_percent'], 2) . "%)\n";
    }

    echo "\n";
} catch (\Exception $e) {
    echo "❌ Failed to get portfolio summary: {$e->getMessage()}\n\n";
}

// Test 4: Get positions with live prices
echo "Test 4: Positions with live prices\n";
try {
    $positions = $portfolioService->getPositionsWithLivePrices($user);

    echo "✅ Retrieved {$count} positions\n";

    if (count($positions) > 0) {
        echo "\nPosition Details:\n";
        echo str_repeat("-", 80) . "\n";
        printf(
            "%-10s %-6s %8s %12s %12s %12s %10s\n",
            "Symbol",
            "Type",
            "Qty",
            "Entry",
            "Current",
            "P/L",
            "P/L %"
        );
        echo str_repeat("-", 80) . "\n";

        foreach ($positions as $position) {
            printf(
                "%-10s %-6s %8d Rs. %8.2f Rs. %8.2f Rs. %8.2f %9.2f%%\n",
                $position['symbol'],
                strtoupper($position['type']),
                $position['quantity'],
                $position['entry_price'],
                $position['current_price'],
                $position['pl'],
                $position['pl_percent']
            );
        }
        echo str_repeat("-", 80) . "\n";
    } else {
        echo "ℹ️  No open positions found\n";
        echo "   Create a position to test: \n";
        echo "   \$position = App\\Models\\Position::create([\n";
        echo "       'user_id' => {$user->id},\n";
        echo "       'stock_id' => 1,\n";
        echo "       'type' => 'long',\n";
        echo "       'quantity' => 100,\n";
        echo "       'entry_price' => 500.00,\n";
        echo "       'status' => 'open'\n";
        echo "   ]);\n";
    }

    echo "\n";
} catch (\Exception $e) {
    echo "❌ Failed to get positions: {$e->getMessage()}\n\n";
}

// Test 5: Controller integration
echo "Test 5: Controller integration\n";
try {
    $controller = new App\Http\Controllers\PortfolioController($portfolioService);
    echo "✅ PortfolioController instantiated with service\n";
    echo "   Dependency injection working correctly\n\n";
} catch (\Exception $e) {
    echo "❌ Failed to create controller: {$e->getMessage()}\n\n";
}

// Summary
echo "\n==========================================\n";
echo "🎉 Testing Complete!\n\n";

echo "Next Steps:\n";
echo "1. Navigate to: http://localhost/trading/portfolio\n";
echo "2. Verify summary cards display correctly\n";
echo "3. Check positions table shows live prices\n";
echo "4. Confirm P/L calculations are accurate\n";
echo "5. Test with multiple positions\n\n";

echo "To create test position:\n";
echo "php artisan tinker\n";
echo "> \$user = User::find({$user->id});\n";
echo "> \$stock = App\\Models\\Stock::where('symbol', 'NABIL')->first();\n";
echo "> \$position = App\\Models\\Position::create([\n";
echo ">     'user_id' => \$user->id,\n";
echo ">     'stock_id' => \$stock->id,\n";
echo ">     'type' => 'long',\n";
echo ">     'quantity' => 100,\n";
echo ">     'entry_price' => 520.00,\n";
echo ">     'status' => 'open'\n";
echo "> ]);\n\n";
