<?php

namespace App\Http\Controllers;

use App\Models\Position;
use App\Models\TradeLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class PerformanceController extends Controller
{
    /**
     * Get comprehensive performance analytics.
     */
    public function index(): JsonResponse
    {
        $user = Auth::user();

        $stats = [
            'overview' => $this->getOverviewStats($user->id),
            'pnl_chart' => $this->getPnLChartData($user->id),
            'trade_distribution' => $this->getTradeDistribution($user->id),
            'top_performers' => $this->getTopPerformers($user->id),
            'worst_performers' => $this->getWorstPerformers($user->id),
            'monthly_performance' => $this->getMonthlyPerformance($user->id),
        ];

        return response()->json([
            'success' => true,
            'stats' => $stats,
        ]);
    }

    /**
     * Get overview statistics.
     */
    private function getOverviewStats(int $userId): array
    {
        $trades = TradeLog::where('user_id', $userId)
            ->where('status', 'executed')
            ->get();

        $closedTrades = $trades->whereNotNull('realized_pnl');
        $winningTrades = $closedTrades->where('realized_pnl', '>', 0);
        $losingTrades = $closedTrades->where('realized_pnl', '<', 0);

        $totalPnL = $closedTrades->sum('realized_pnl');
        $totalTrades = $closedTrades->count();
        $winRate = $totalTrades > 0 ? ($winningTrades->count() / $totalTrades) * 100 : 0;

        $avgWin = $winningTrades->count() > 0 ? $winningTrades->avg('realized_pnl') : 0;
        $avgLoss = $losingTrades->count() > 0 ? abs($losingTrades->avg('realized_pnl')) : 0;
        $profitFactor = $avgLoss > 0 ? $avgWin / $avgLoss : 0;

        // Get active positions
        $activePositions = Position::where('user_id', $userId)
            ->where('status', 'active')
            ->get();

        $unrealizedPnL = $activePositions->sum('unrealized_pnl');

        return [
            'total_trades' => $totalTrades,
            'winning_trades' => $winningTrades->count(),
            'losing_trades' => $losingTrades->count(),
            'win_rate' => round($winRate, 2),
            'total_pnl' => round($totalPnL, 2),
            'unrealized_pnl' => round($unrealizedPnL, 2),
            'net_pnl' => round($totalPnL + $unrealizedPnL, 2),
            'average_win' => round($avgWin, 2),
            'average_loss' => round($avgLoss, 2),
            'profit_factor' => round($profitFactor, 2),
            'largest_win' => round($winningTrades->max('realized_pnl') ?? 0, 2),
            'largest_loss' => round($losingTrades->min('realized_pnl') ?? 0, 2),
            'total_fees' => round($trades->sum('fees'), 2),
        ];
    }

    /**
     * Get P/L chart data (daily cumulative).
     */
    private function getPnLChartData(int $userId): array
    {
        $trades = TradeLog::where('user_id', $userId)
            ->where('status', 'executed')
            ->whereNotNull('realized_pnl')
            ->whereNotNull('executed_at')
            ->orderBy('executed_at')
            ->get(['executed_at', 'realized_pnl']);

        $chartData = [];
        $cumulativePnL = 0;

        foreach ($trades as $trade) {
            $cumulativePnL += $trade->realized_pnl;
            $chartData[] = [
                'date' => $trade->executed_at->format('Y-m-d'),
                'pnl' => round($trade->realized_pnl, 2),
                'cumulative_pnl' => round($cumulativePnL, 2),
            ];
        }

        return $chartData;
    }

    /**
     * Get trade distribution by action.
     */
    private function getTradeDistribution(int $userId): array
    {
        $distribution = TradeLog::where('user_id', $userId)
            ->where('status', 'executed')
            ->select('action', DB::raw('count(*) as count'))
            ->groupBy('action')
            ->get();

        return $distribution->mapWithKeys(function ($item) {
            return [$item->action => $item->count];
        })->toArray();
    }

    /**
     * Get top 10 performing stocks.
     */
    private function getTopPerformers(int $userId): array
    {
        return TradeLog::where('user_id', $userId)
            ->where('status', 'executed')
            ->whereNotNull('realized_pnl')
            ->select('symbol', DB::raw('SUM(realized_pnl) as total_pnl'), DB::raw('COUNT(*) as trades'))
            ->groupBy('symbol')
            ->orderByDesc('total_pnl')
            ->limit(10)
            ->get()
            ->map(function ($item) {
                return [
                    'symbol' => $item->symbol,
                    'total_pnl' => round($item->total_pnl, 2),
                    'trades' => $item->trades,
                ];
            })
            ->toArray();
    }

    /**
     * Get worst 10 performing stocks.
     */
    private function getWorstPerformers(int $userId): array
    {
        return TradeLog::where('user_id', $userId)
            ->where('status', 'executed')
            ->whereNotNull('realized_pnl')
            ->select('symbol', DB::raw('SUM(realized_pnl) as total_pnl'), DB::raw('COUNT(*) as trades'))
            ->groupBy('symbol')
            ->orderBy('total_pnl')
            ->limit(10)
            ->get()
            ->map(function ($item) {
                return [
                    'symbol' => $item->symbol,
                    'total_pnl' => round($item->total_pnl, 2),
                    'trades' => $item->trades,
                ];
            })
            ->toArray();
    }

    /**
     * Get monthly performance breakdown.
     */
    private function getMonthlyPerformance(int $userId): array
    {
        return TradeLog::where('user_id', $userId)
            ->where('status', 'executed')
            ->whereNotNull('realized_pnl')
            ->whereNotNull('executed_at')
            ->where('executed_at', '>=', Carbon::now()->subMonths(12))
            ->select(
                DB::raw("DATE_TRUNC('month', executed_at) as month"),
                DB::raw('SUM(realized_pnl) as total_pnl'),
                DB::raw('COUNT(*) as trades'),
                DB::raw('SUM(CASE WHEN realized_pnl > 0 THEN 1 ELSE 0 END) as wins'),
                DB::raw('SUM(CASE WHEN realized_pnl < 0 THEN 1 ELSE 0 END) as losses')
            )
            ->groupBy('month')
            ->orderBy('month')
            ->get()
            ->map(function ($item) {
                $winRate = $item->trades > 0 ? ($item->wins / $item->trades) * 100 : 0;
                return [
                    'month' => Carbon::parse($item->month)->format('Y-m'),
                    'total_pnl' => round($item->total_pnl, 2),
                    'trades' => $item->trades,
                    'wins' => $item->wins,
                    'losses' => $item->losses,
                    'win_rate' => round($winRate, 2),
                ];
            })
            ->toArray();
    }
}
