<?php

namespace App\Services;

use Illuminate\Support\Facades\Log;

/**
 * Thread-safe service for reading price cache with retry logic
 *
 * This service handles reading the price_cache.json file that is updated
 * by the FastAPI background scraper. It includes retry logic to handle
 * race conditions when the file is being written.
 */
class PriceCacheService
{
    private const MAX_RETRIES = 3;
    private const RETRY_DELAY_MS = 50;

    /**
     * Get all price data from cache with retry logic
     */
    public function getPriceCache(): array
    {
        $cachePath = config('services.fastapi.cache_file');

        if (!$cachePath) {
            Log::warning('PriceCache: Cache file path not configured');
            return [];
        }

        $attempt = 0;
        $lastError = null;

        while ($attempt < self::MAX_RETRIES) {
            try {
                if (!file_exists($cachePath)) {
                    Log::warning('PriceCache: Cache file not found', ['path' => $cachePath]);
                    return [];
                }

                // Read file content
                $cacheContent = file_get_contents($cachePath);

                if ($cacheContent === false) {
                    throw new \RuntimeException("Failed to read cache file");
                }

                if (empty($cacheContent)) {
                    Log::warning('PriceCache: Cache file is empty', ['path' => $cachePath]);
                    return [];
                }

                // Parse JSON
                $cacheData = json_decode($cacheContent, true);

                if (json_last_error() !== JSON_ERROR_NONE) {
                    throw new \RuntimeException('Invalid JSON: ' . json_last_error_msg());
                }

                // Validate structure
                if (!is_array($cacheData) || !isset($cacheData['data'])) {
                    Log::warning('PriceCache: Invalid cache structure', [
                        'path' => $cachePath,
                        'has_data_key' => isset($cacheData['data']) ? 'yes' : 'no'
                    ]);
                    return [];
                }

                // Success - return the price data
                return $cacheData['data'];
            } catch (\Exception $e) {
                $lastError = $e->getMessage();
                $attempt++;

                if ($attempt < self::MAX_RETRIES) {
                    // Exponential backoff: 50ms, 100ms, 200ms
                    $delayMs = self::RETRY_DELAY_MS * (2 ** ($attempt - 1));
                    usleep($delayMs * 1000);

                    Log::debug("PriceCache: Retry {$attempt} after {$delayMs}ms", [
                        'error' => $lastError
                    ]);
                }
            }
        }

        // All retries exhausted
        Log::error('PriceCache: Failed to read cache after retries', [
            'attempts' => self::MAX_RETRIES,
            'last_error' => $lastError,
            'path' => $cachePath
        ]);

        return [];
    }

    /**
     * Get current price for a specific symbol
     */
    public function getSymbolPrice(string $symbol): ?array
    {
        $priceCache = $this->getPriceCache();

        $symbol = strtoupper($symbol);

        if (!isset($priceCache[$symbol])) {
            return null;
        }

        return $priceCache[$symbol];
    }

    /**
     * Get current LTP (Last Traded Price) for a symbol
     */
    public function getLtp(string $symbol, ?float $fallback = null): ?float
    {
        $priceData = $this->getSymbolPrice($symbol);

        if (!$priceData) {
            return $fallback;
        }

        return $priceData['ltp'] ?? $fallback;
    }

    /**
     * Get cache metadata (timestamp, age, etc.)
     */
    public function getCacheMetadata(): array
    {
        $cachePath = config('services.fastapi.cache_file');

        if (!$cachePath || !file_exists($cachePath)) {
            return [
                'exists' => false,
                'timestamp' => null,
                'age_seconds' => null,
                'is_stale' => true
            ];
        }

        try {
            $cacheContent = file_get_contents($cachePath);
            $cacheData = json_decode($cacheContent, true);

            $timestamp = $cacheData['timestamp'] ?? null;

            if ($timestamp) {
                $cacheTime = new \DateTime($timestamp);
                $now = new \DateTime();
                $ageSeconds = $now->getTimestamp() - $cacheTime->getTimestamp();
                $isStale = $ageSeconds > 600; // Stale if older than 10 minutes

                return [
                    'exists' => true,
                    'timestamp' => $timestamp,
                    'age_seconds' => $ageSeconds,
                    'is_stale' => $isStale,
                    'symbol_count' => isset($cacheData['data']) ? count($cacheData['data']) : 0
                ];
            }
        } catch (\Exception $e) {
            Log::error('PriceCache: Failed to get metadata', ['error' => $e->getMessage()]);
        }

        return [
            'exists' => true,
            'timestamp' => null,
            'age_seconds' => null,
            'is_stale' => true
        ];
    }
}
