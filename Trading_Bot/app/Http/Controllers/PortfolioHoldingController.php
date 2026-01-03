<?php

namespace App\Http\Controllers;

use App\Models\Portfolio;
use App\Models\PortfolioHolding;
use App\Models\Stock;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;

class PortfolioHoldingController extends Controller
{
    use AuthorizesRequests;

    /**
     * Store a new holding.
     */
    public function store(Request $request, Portfolio $portfolio)
    {
        $this->authorize('update', $portfolio);

        $validated = $request->validate([
            'symbol' => 'required|string|max:20',
            'quantity' => 'required|numeric|min:0.0001',
            'entry_price' => 'required|numeric|min:0.01',
            'purchased_at' => 'nullable|date',
            'notes' => 'nullable|string|max:1000',
        ]);

        try {
            // Find or create stock
            $stock = Stock::firstOrCreate(
                ['symbol' => strtoupper($validated['symbol'])],
                ['name' => strtoupper($validated['symbol']), 'is_active' => true]
            );

            // Create or update holding
            $holding = PortfolioHolding::updateOrCreate(
                [
                    'portfolio_id' => $portfolio->id,
                    'stock_id' => $stock->id,
                ],
                [
                    'quantity' => $validated['quantity'],
                    'entry_price' => $validated['entry_price'],
                    'purchased_at' => $validated['purchased_at'] ?? now(),
                    'notes' => $validated['notes'] ?? null,
                ]
            );

            Log::info('Holding created/updated', [
                'portfolio_id' => $portfolio->id,
                'stock_id' => $stock->id,
                'holding_id' => $holding->id,
            ]);

            return redirect()->back()->with('success', 'Holding added successfully');
        } catch (\Exception $e) {
            Log::error('Error creating holding: ' . $e->getMessage());
            return redirect()->back()->with('error', 'Failed to add holding');
        }
    }

    /**
     * Update an existing holding.
     */
    public function update(Request $request, Portfolio $portfolio, PortfolioHolding $holding)
    {
        $this->authorize('update', $portfolio);

        if ($holding->portfolio_id !== $portfolio->id) {
            abort(404);
        }

        $validated = $request->validate([
            'quantity' => 'required|numeric|min:0.0001',
            'entry_price' => 'required|numeric|min:0.01',
            'purchased_at' => 'nullable|date',
            'notes' => 'nullable|string|max:1000',
        ]);

        try {
            $holding->update($validated);

            return redirect()->back()->with('success', 'Holding updated successfully');
        } catch (\Exception $e) {
            Log::error('Error updating holding: ' . $e->getMessage());
            return redirect()->back()->with('error', 'Failed to update holding');
        }
    }

    /**
     * Delete a holding.
     */
    public function destroy(Portfolio $portfolio, PortfolioHolding $holding)
    {
        $this->authorize('update', $portfolio);

        if ($holding->portfolio_id !== $portfolio->id) {
            abort(404);
        }

        try {
            $holding->delete();
            return redirect()->back()->with('success', 'Holding deleted successfully');
        } catch (\Exception $e) {
            Log::error('Error deleting holding: ' . $e->getMessage());
            return redirect()->back()->with('error', 'Failed to delete holding');
        }
    }
}
