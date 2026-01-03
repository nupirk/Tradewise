<?php

namespace App\Http\Controllers;

use App\Models\LedgerEntry;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class LedgerController extends Controller
{
    /**
     * Get all ledger entries for the authenticated user.
     */
    public function index(Request $request)
    {
        $query = LedgerEntry::where('user_id', Auth::id())
            ->orderBy('date', 'desc')
            ->orderBy('created_at', 'desc');

        // Optional date range filter
        if ($request->has('from_date')) {
            $query->where('date', '>=', $request->from_date);
        }
        if ($request->has('to_date')) {
            $query->where('date', '<=', $request->to_date);
        }

        // Optional category filter
        if ($request->has('category')) {
            $query->where('category', $request->category);
        }

        $entries = $query->paginate(50);

        return response()->json($entries);
    }

    /**
     * Get balances for the authenticated user.
     */
    public function balances()
    {
        $balances = LedgerEntry::getAllBalances(Auth::id());

        return response()->json($balances);
    }

    /**
     * Store a new ledger entry.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'description' => 'required|string|max:255',
            'category' => 'required|in:bank,stocks,broker',
            'debit' => 'required|numeric|min:0',
            'credit' => 'required|numeric|min:0',
            'date' => 'required|date',
            'notes' => 'nullable|string',
        ]);

        // Validate that only debit OR credit is set
        if ($validated['debit'] > 0 && $validated['credit'] > 0) {
            return response()->json([
                'message' => 'Only debit or credit can be set, not both.'
            ], 422);
        }

        if ($validated['debit'] == 0 && $validated['credit'] == 0) {
            return response()->json([
                'message' => 'Either debit or credit must be greater than 0.'
            ], 422);
        }

        $entry = LedgerEntry::create([
            'user_id' => Auth::id(),
            'description' => $validated['description'],
            'category' => $validated['category'],
            'debit' => $validated['debit'],
            'credit' => $validated['credit'],
            'date' => $validated['date'],
            'notes' => $validated['notes'] ?? null,
        ]);

        return response()->json($entry, 201);
    }

    /**
     * Update a ledger entry.
     */
    public function update(Request $request, $id)
    {
        $entry = LedgerEntry::where('user_id', Auth::id())->findOrFail($id);

        $validated = $request->validate([
            'description' => 'sometimes|string|max:255',
            'category' => 'sometimes|in:bank,stocks,broker',
            'debit' => 'sometimes|numeric|min:0',
            'credit' => 'sometimes|numeric|min:0',
            'date' => 'sometimes|date',
            'notes' => 'nullable|string',
        ]);

        // If both debit and credit are being updated, validate
        if (isset($validated['debit']) && isset($validated['credit'])) {
            if ($validated['debit'] > 0 && $validated['credit'] > 0) {
                return response()->json([
                    'message' => 'Only debit or credit can be set, not both.'
                ], 422);
            }
        }

        $entry->update($validated);

        return response()->json($entry);
    }

    /**
     * Delete a ledger entry.
     */
    public function destroy($id)
    {
        $entry = LedgerEntry::where('user_id', Auth::id())->findOrFail($id);
        $entry->delete();

        return response()->json(['message' => 'Entry deleted successfully']);
    }
}
