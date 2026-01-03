<?php

namespace App\Http\Controllers;

use App\Models\Portfolio;
use App\Models\Stock;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class PortfolioStockController extends Controller
{
    /**
     * Add a stock to the portfolio.
     */
    public function store(Request $request, Portfolio $portfolio)
    {
        // Ensure the portfolio belongs to the authenticated user
        if ($portfolio->user_id !== Auth::id()) {
            abort(403, 'Unauthorized access to portfolio');
        }

        $validated = $request->validate([
            'symbol' => 'required|string|max:10',
            'watch_for_buy' => 'boolean',
            'watch_for_sell' => 'boolean',
            'target_buy_price' => 'nullable|numeric|min:0',
            'target_sell_price' => 'nullable|numeric|min:0',
        ]);

        // Find or create stock
        $stock = Stock::firstOrCreate(
            ['symbol' => strtoupper($validated['symbol'])],
            ['name' => strtoupper($validated['symbol']), 'is_active' => true]
        );

        // Check if stock is already in portfolio
        if ($portfolio->stocks()->where('stock_id', $stock->id)->exists()) {
            return redirect()->back()->with('error', 'Stock is already in this portfolio');
        }

        // Add to portfolio
        $portfolio->stocks()->attach($stock->id, [
            'watch_for_buy' => $request->boolean('watch_for_buy'),
            'watch_for_sell' => $request->boolean('watch_for_sell'),
            'target_buy_price' => $validated['target_buy_price'],
            'target_sell_price' => $validated['target_sell_price'],
        ]);

        return redirect()->back()->with('success', "Stock {$stock->symbol} added to portfolio");
    }

    /**
     * Update stock settings in the portfolio.
     */
    public function update(Request $request, Portfolio $portfolio, Stock $stock)
    {
        // Ensure the portfolio belongs to the authenticated user
        if ($portfolio->user_id !== Auth::id()) {
            abort(403, 'Unauthorized access to portfolio');
        }

        $validated = $request->validate([
            'watch_for_buy' => 'boolean',
            'watch_for_sell' => 'boolean',
            'target_buy_price' => 'nullable|numeric|min:0',
            'target_sell_price' => 'nullable|numeric|min:0',
        ]);

        // Update the pivot table
        $portfolio->stocks()->updateExistingPivot($stock->id, $validated);

        return redirect()->back()->with('success', "Stock {$stock->symbol} settings updated");
    }

    /**
     * Remove a stock from the portfolio.
     */
    public function destroy(Portfolio $portfolio, Stock $stock)
    {
        // Ensure the portfolio belongs to the authenticated user
        if ($portfolio->user_id !== Auth::id()) {
            abort(403, 'Unauthorized access to portfolio');
        }

        $portfolio->stocks()->detach($stock->id);

        return redirect()->back()->with('success', "Stock {$stock->symbol} removed from portfolio");
    }
}
