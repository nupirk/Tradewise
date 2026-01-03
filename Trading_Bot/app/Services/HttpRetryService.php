<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class HttpRetryService
{
    /**
     * Make HTTP request with retry logic and exponential backoff.
     *
     * @param callable $httpCall The HTTP call to make (e.g., fn() => Http::get(...))
     * @param int $maxRetries Maximum number of retry attempts
     * @param int $initialDelayMs Initial delay in milliseconds
     * @param float $backoffMultiplier Multiplier for exponential backoff
     * @return \Illuminate\Http\Client\Response
     * @throws \Exception
     */
    public static function retry(
        callable $httpCall,
        int $maxRetries = 3,
        int $initialDelayMs = 100,
        float $backoffMultiplier = 2.0
    ) {
        $attempt = 0;
        $delay = $initialDelayMs;

        while ($attempt <= $maxRetries) {
            try {
                $response = $httpCall();

                // Success
                if ($response->successful()) {
                    if ($attempt > 0) {
                        Log::info('HTTP retry succeeded', [
                            'attempt' => $attempt + 1,
                            'total_attempts' => $maxRetries + 1,
                        ]);
                    }
                    return $response;
                }

                // Server error (5xx) - retry
                if ($response->serverError()) {
                    throw new \Exception("Server error: {$response->status()}");
                }

                // Client error (4xx) - don't retry
                if ($response->clientError()) {
                    Log::warning('HTTP client error, not retrying', [
                        'status' => $response->status(),
                        'body' => $response->body(),
                    ]);
                    return $response;
                }
            } catch (\Illuminate\Http\Client\ConnectionException $e) {
                // Network/connection errors - retry
                if ($attempt >= $maxRetries) {
                    Log::error('HTTP retry exhausted', [
                        'error' => $e->getMessage(),
                        'attempts' => $attempt + 1,
                    ]);
                    throw $e;
                }

                Log::warning('HTTP connection failed, retrying', [
                    'attempt' => $attempt + 1,
                    'max_retries' => $maxRetries,
                    'delay_ms' => $delay,
                    'error' => $e->getMessage(),
                ]);

                // Exponential backoff with jitter
                $jitter = rand(0, (int)($delay * 0.1));
                usleep(($delay + $jitter) * 1000);
                $delay = (int)($delay * $backoffMultiplier);
                $attempt++;
                continue;
            } catch (\Exception $e) {
                // Other errors - retry with backoff
                if ($attempt >= $maxRetries) {
                    Log::error('HTTP retry exhausted', [
                        'error' => $e->getMessage(),
                        'attempts' => $attempt + 1,
                    ]);
                    throw $e;
                }

                Log::warning('HTTP request failed, retrying', [
                    'attempt' => $attempt + 1,
                    'max_retries' => $maxRetries,
                    'delay_ms' => $delay,
                    'error' => $e->getMessage(),
                ]);

                $jitter = rand(0, (int)($delay * 0.1));
                usleep(($delay + $jitter) * 1000);
                $delay = (int)($delay * $backoffMultiplier);
                $attempt++;
                continue;
            }

            // For non-2xx responses that aren't 4xx
            if ($attempt >= $maxRetries) {
                Log::error('HTTP retry exhausted', [
                    'status' => $response->status(),
                    'attempts' => $attempt + 1,
                ]);
                return $response;
            }

            Log::warning('HTTP non-success response, retrying', [
                'status' => $response->status(),
                'attempt' => $attempt + 1,
                'max_retries' => $maxRetries,
                'delay_ms' => $delay,
            ]);

            $jitter = rand(0, (int)($delay * 0.1));
            usleep(($delay + $jitter) * 1000);
            $delay = (int)($delay * $backoffMultiplier);
            $attempt++;
        }

        throw new \Exception('HTTP retry logic failed unexpectedly');
    }

    /**
     * Make HTTP request with circuit breaker pattern.
     *
     * @param string $serviceName Name of the service for logging
     * @param callable $httpCall The HTTP call to make
     * @param int $maxRetries Maximum retry attempts
     * @return \Illuminate\Http\Client\Response
     */
    public static function withCircuitBreaker(
        string $serviceName,
        callable $httpCall,
        int $maxRetries = 3
    ) {
        $cacheKey = "circuit_breaker:{$serviceName}";
        $failureCount = cache()->get($cacheKey, 0);

        // Circuit is open - reject immediately
        if ($failureCount >= 5) {
            $ttl = cache()->get("{$cacheKey}:ttl", now()->addMinutes(5));

            if (now()->lessThan($ttl)) {
                Log::warning('Circuit breaker open', [
                    'service' => $serviceName,
                    'failures' => $failureCount,
                    'retry_after' => $ttl->toIso8601String(),
                ]);

                throw new \Exception("Circuit breaker open for {$serviceName}");
            } else {
                // Reset after timeout
                cache()->forget($cacheKey);
                cache()->forget("{$cacheKey}:ttl");
            }
        }

        try {
            $response = self::retry($httpCall, $maxRetries);

            if ($response->successful()) {
                // Reset failure count on success
                cache()->forget($cacheKey);
                return $response;
            }

            // Increment failure count
            cache()->put($cacheKey, $failureCount + 1, now()->addMinutes(10));
            return $response;
        } catch (\Exception $e) {
            // Increment failure count and set timeout
            $newCount = $failureCount + 1;
            cache()->put($cacheKey, $newCount, now()->addMinutes(10));

            if ($newCount >= 5) {
                cache()->put("{$cacheKey}:ttl", now()->addMinutes(5), now()->addMinutes(10));
                Log::error('Circuit breaker opened', [
                    'service' => $serviceName,
                    'failures' => $newCount,
                ]);
            }

            throw $e;
        }
    }
}
