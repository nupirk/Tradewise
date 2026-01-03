<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

class HealthController extends Controller
{
    /**
     * Basic health check endpoint.
     */
    public function index(): JsonResponse
    {
        return response()->json([
            'status' => 'ok',
            'timestamp' => now()->toIso8601String(),
            'service' => 'tradewise-api',
        ]);
    }

    /**
     * Detailed health check with service dependencies.
     */
    public function detailed(): JsonResponse
    {
        $startTime = microtime(true);
        $checks = [];

        // Database check
        try {
            DB::connection()->getPdo();
            DB::table('users')->limit(1)->count();
            $checks['database'] = [
                'status' => 'healthy',
                'latency_ms' => round((microtime(true) - $startTime) * 1000, 2),
            ];
        } catch (\Exception $e) {
            $checks['database'] = [
                'status' => 'unhealthy',
                'error' => $e->getMessage(),
            ];
        }

        // Cache check
        $cacheStart = microtime(true);
        try {
            $testKey = 'health_check_' . time();
            Cache::put($testKey, 'test', 5);
            $value = Cache::get($testKey);
            Cache::forget($testKey);

            $checks['cache'] = [
                'status' => $value === 'test' ? 'healthy' : 'degraded',
                'latency_ms' => round((microtime(true) - $cacheStart) * 1000, 2),
            ];
        } catch (\Exception $e) {
            $checks['cache'] = [
                'status' => 'unhealthy',
                'error' => $e->getMessage(),
            ];
        }

        // FastAPI service check
        $fastapiStart = microtime(true);
        try {
            $fastapiUrl = config('services.fastapi.url', 'http://127.0.0.1:8001');
            $response = Http::timeout(5)->get("{$fastapiUrl}/health");

            $checks['fastapi'] = [
                'status' => $response->successful() ? 'healthy' : 'degraded',
                'latency_ms' => round((microtime(true) - $fastapiStart) * 1000, 2),
                'http_code' => $response->status(),
            ];
        } catch (\Exception $e) {
            $checks['fastapi'] = [
                'status' => 'unhealthy',
                'error' => $e->getMessage(),
            ];
        }

        // Price cache file check
        try {
            $cacheFile = config('services.fastapi.cache_file');
            $exists = file_exists($cacheFile);
            $age = $exists ? time() - filemtime($cacheFile) : null;

            $checks['price_cache'] = [
                'status' => $exists && $age < 600 ? 'healthy' : 'degraded', // Stale if >10 min
                'exists' => $exists,
                'age_seconds' => $age,
            ];
        } catch (\Exception $e) {
            $checks['price_cache'] = [
                'status' => 'unhealthy',
                'error' => $e->getMessage(),
            ];
        }

        // Overall status
        $allHealthy = collect($checks)->every(fn($check) => $check['status'] === 'healthy');
        $anyUnhealthy = collect($checks)->contains(fn($check) => $check['status'] === 'unhealthy');

        $overallStatus = $anyUnhealthy ? 'unhealthy' : ($allHealthy ? 'healthy' : 'degraded');
        $httpStatus = $anyUnhealthy ? 503 : 200;

        return response()->json([
            'status' => $overallStatus,
            'timestamp' => now()->toIso8601String(),
            'service' => 'tradewise-api',
            'checks' => $checks,
            'total_latency_ms' => round((microtime(true) - $startTime) * 1000, 2),
        ], $httpStatus);
    }

    /**
     * Readiness check (for k8s/load balancers).
     */
    public function ready(): JsonResponse
    {
        try {
            // Quick DB check
            DB::connection()->getPdo();

            return response()->json([
                'status' => 'ready',
                'timestamp' => now()->toIso8601String(),
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'not_ready',
                'error' => $e->getMessage(),
            ], 503);
        }
    }

    /**
     * Liveness check (for k8s).
     */
    public function live(): JsonResponse
    {
        return response()->json([
            'status' => 'alive',
            'timestamp' => now()->toIso8601String(),
        ]);
    }
}
