<?php

namespace App\Http\Controllers;

use App\Models\Alert;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;

class AlertController extends Controller
{
    /**
     * Get user's alerts.
     */
    public function index(): JsonResponse
    {
        $user = Auth::user();

        $alerts = Alert::where('user_id', $user->id)
            ->orderBy('active', 'desc')
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function ($alert) {
                return [
                    'id' => $alert->id,
                    'symbol' => $alert->symbol,
                    'condition_type' => $alert->condition_type,
                    'target_price' => $alert->target_price,
                    'percentage' => $alert->percentage,
                    'active' => $alert->active,
                    'triggered_at' => $alert->triggered_at?->toIso8601String(),
                    'notification_channel' => $alert->notification_channel,
                    'message' => $alert->message,
                    'created_at' => $alert->created_at->toIso8601String(),
                ];
            });

        return response()->json([
            'success' => true,
            'alerts' => $alerts,
        ]);
    }

    /**
     * Create a new price alert.
     */
    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'symbol' => 'required|string|max:10',
            'condition_type' => 'required|in:price_above,price_below,percent_change_up,percent_change_down,volume_spike',
            'target_price' => 'required_if:condition_type,price_above,price_below|nullable|numeric|min:0',
            'percentage' => 'required_if:condition_type,percent_change_up,percent_change_down|nullable|numeric|min:0|max:100',
            'notification_channel' => 'nullable|in:browser,email,all',
            'message' => 'nullable|string|max:255',
        ]);

        $user = Auth::user();

        $alert = Alert::create([
            'user_id' => $user->id,
            'symbol' => strtoupper($request->symbol),
            'condition_type' => $request->condition_type,
            'target_price' => $request->target_price,
            'percentage' => $request->percentage,
            'notification_channel' => $request->notification_channel ?? 'browser',
            'message' => $request->message,
            'active' => true,
        ]);

        Log::info('Price alert created', [
            'user_id' => $user->id,
            'symbol' => $alert->symbol,
            'condition' => $alert->condition_type,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Price alert created successfully',
            'alert' => [
                'id' => $alert->id,
                'symbol' => $alert->symbol,
                'condition_type' => $alert->condition_type,
            ],
        ], 201);
    }

    /**
     * Update an alert.
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $request->validate([
            'target_price' => 'nullable|numeric|min:0',
            'percentage' => 'nullable|numeric|min:0|max:100',
            'active' => 'nullable|boolean',
            'message' => 'nullable|string|max:255',
        ]);

        $user = Auth::user();

        $alert = Alert::where('id', $id)
            ->where('user_id', $user->id)
            ->first();

        if (!$alert) {
            return response()->json([
                'success' => false,
                'message' => 'Alert not found',
            ], 404);
        }

        $alert->update($request->only(['target_price', 'percentage', 'active', 'message']));

        return response()->json([
            'success' => true,
            'message' => 'Alert updated successfully',
        ]);
    }

    /**
     * Delete an alert.
     */
    public function destroy(int $id): JsonResponse
    {
        $user = Auth::user();

        $alert = Alert::where('id', $id)
            ->where('user_id', $user->id)
            ->first();

        if (!$alert) {
            return response()->json([
                'success' => false,
                'message' => 'Alert not found',
            ], 404);
        }

        $symbol = $alert->symbol;
        $alert->delete();

        Log::info('Price alert deleted', [
            'user_id' => $user->id,
            'symbol' => $symbol,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Alert deleted successfully',
        ]);
    }

    /**
     * Toggle alert active status.
     */
    public function toggle(int $id): JsonResponse
    {
        $user = Auth::user();

        $alert = Alert::where('id', $id)
            ->where('user_id', $user->id)
            ->first();

        if (!$alert) {
            return response()->json([
                'success' => false,
                'message' => 'Alert not found',
            ], 404);
        }

        $alert->update(['active' => !$alert->active]);

        return response()->json([
            'success' => true,
            'message' => $alert->active ? 'Alert activated' : 'Alert deactivated',
            'active' => $alert->active,
        ]);
    }
}
