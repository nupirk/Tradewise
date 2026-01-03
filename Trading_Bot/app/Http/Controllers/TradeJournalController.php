<?php

namespace App\Http\Controllers;

use App\Models\TradeLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Validator;
use Carbon\Carbon;

class TradeJournalController extends Controller
{
    /**
     * Get all trade logs with filtering.
     */
    public function index(Request $request): JsonResponse
    {
        $query = TradeLog::with(['position', 'botSession'])
            ->where('user_id', Auth::id());

        // Apply filters
        if ($request->has('symbol')) {
            $query->symbol($request->symbol);
        }

        if ($request->has('start_date') && $request->has('end_date')) {
            $query->dateRange($request->start_date, $request->end_date);
        }

        if ($request->has('tag')) {
            $query->withTag($request->tag);
        }

        if ($request->has('action')) {
            $query->where('action', $request->action);
        }

        if ($request->has('type')) {
            $query->where('type', $request->type);
        }

        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        // Sort
        $sortBy = $request->get('sort_by', 'executed_at');
        $sortOrder = $request->get('sort_order', 'desc');
        $query->orderBy($sortBy, $sortOrder);

        // Paginate
        $perPage = $request->get('per_page', 50);
        $trades = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'trades' => $trades,
        ]);
    }

    /**
     * Get a single trade log.
     */
    public function show(TradeLog $tradeLog): JsonResponse
    {
        // Ensure user owns this trade log
        if ($tradeLog->user_id !== Auth::id()) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized access',
            ], 403);
        }

        $tradeLog->load(['position', 'botSession']);

        return response()->json([
            'success' => true,
            'trade' => $tradeLog,
        ]);
    }

    /**
     * Create a new trade log (manual entry).
     */
    public function store(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'symbol' => 'required|string|max:20',
            'action' => 'required|in:buy,sell',
            'type' => 'required|in:market,limit,stop',
            'quantity' => 'required|integer|min:1',
            'price' => 'required|numeric|min:0',
            'fees' => 'nullable|numeric|min:0',
            'executed_at' => 'required|date',
            'notes' => 'nullable|string',
            'tags' => 'nullable|array',
            'tags.*' => 'string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $data = $validator->validated();
        $data['user_id'] = Auth::id();
        $data['total_value'] = $data['quantity'] * $data['price'];
        $data['status'] = 'executed';
        $data['execution_method'] = 'manual';

        $tradeLog = TradeLog::create($data);

        return response()->json([
            'success' => true,
            'message' => 'Trade log created successfully',
            'trade' => $tradeLog,
        ], 201);
    }

    /**
     * Update a trade log.
     */
    public function update(Request $request, TradeLog $tradeLog): JsonResponse
    {
        // Ensure user owns this trade log
        if ($tradeLog->user_id !== Auth::id()) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized access',
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'notes' => 'nullable|string',
            'tags' => 'nullable|array',
            'tags.*' => 'string',
            'realized_pnl' => 'nullable|numeric',
            'realized_pnl_percent' => 'nullable|numeric',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $tradeLog->update($validator->validated());

        return response()->json([
            'success' => true,
            'message' => 'Trade log updated successfully',
            'trade' => $tradeLog,
        ]);
    }

    /**
     * Delete a trade log.
     */
    public function destroy(TradeLog $tradeLog): JsonResponse
    {
        // Ensure user owns this trade log
        if ($tradeLog->user_id !== Auth::id()) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized access',
            ], 403);
        }

        $tradeLog->delete();

        return response()->json([
            'success' => true,
            'message' => 'Trade log deleted successfully',
        ]);
    }

    /**
     * Export trade logs to CSV.
     */
    public function export(Request $request)
    {
        $query = TradeLog::where('user_id', Auth::id());

        // Apply same filters as index
        if ($request->has('symbol')) {
            $query->symbol($request->symbol);
        }

        if ($request->has('start_date') && $request->has('end_date')) {
            $query->dateRange($request->start_date, $request->end_date);
        }

        if ($request->has('tag')) {
            $query->withTag($request->tag);
        }

        if ($request->has('action')) {
            $query->where('action', $request->action);
        }

        if ($request->has('type')) {
            $query->where('type', $request->type);
        }

        $trades = $query->orderBy('executed_at', 'desc')->get();

        $filename = 'trade_journal_' . Carbon::now()->format('Y-m-d_His') . '.csv';

        $headers = [
            'Content-Type' => 'text/csv',
            'Content-Disposition' => "attachment; filename=\"$filename\"",
        ];

        $callback = function () use ($trades) {
            $file = fopen('php://output', 'w');

            // CSV headers
            fputcsv($file, [
                'Date',
                'Symbol',
                'Action',
                'Type',
                'Quantity',
                'Price',
                'Total Value',
                'Fees',
                'Realized P/L',
                'P/L %',
                'Status',
                'Method',
                'Notes',
                'Tags',
            ]);

            // CSV rows
            foreach ($trades as $trade) {
                fputcsv($file, [
                    $trade->executed_at?->format('Y-m-d H:i:s') ?? '',
                    $trade->symbol,
                    $trade->action,
                    $trade->type,
                    $trade->quantity,
                    $trade->price,
                    $trade->total_value,
                    $trade->fees ?? 0,
                    $trade->realized_pnl ?? '',
                    $trade->realized_pnl_percent ?? '',
                    $trade->status,
                    $trade->execution_method,
                    $trade->notes ?? '',
                    is_array($trade->tags) ? implode(', ', $trade->tags) : '',
                ]);
            }

            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }

    /**
     * Get unique tags used by the user.
     */
    public function getTags(): JsonResponse
    {
        $tags = TradeLog::where('user_id', Auth::id())
            ->whereNotNull('tags')
            ->pluck('tags')
            ->flatten()
            ->unique()
            ->sort()
            ->values();

        return response()->json([
            'success' => true,
            'tags' => $tags,
        ]);
    }
}
