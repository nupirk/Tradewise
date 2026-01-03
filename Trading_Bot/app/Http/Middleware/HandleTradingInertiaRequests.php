<?php

namespace App\Http\Middleware;

use Inertia\Middleware;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class HandleTradingInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     */
    public function rootView(Request $request): string
    {
        return 'app';
    }

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default with trading pages.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return array_merge(parent::share($request), [
            'navigation' => $this->getNavigationItems($request),
            'marketStatus' => $this->getMarketStatus(),
        ]);
    }

    /**
     * Get navigation items based on user permissions
     */
    protected function getNavigationItems(Request $request): array
    {
        $user = $request->user();

        $items = [
            ['name' => 'Dashboard', 'href' => '/trading', 'icon' => 'dashboard'],
            ['name' => 'Portfolio', 'href' => '/trading/portfolio', 'icon' => 'work'],
            ['name' => 'Trade', 'href' => '/trading/trade', 'icon' => 'trending_up'],
            ['name' => 'Bot Management', 'href' => '/trading/bot-management', 'icon' => 'smart_toy'],
            ['name' => 'Watchlist', 'href' => '/trading/watchlist', 'icon' => 'star'],
            ['name' => 'Journal', 'href' => '/trading/journal', 'icon' => 'book'],
            ['name' => 'Research', 'href' => '/trading/research', 'icon' => 'search'],
            ['name' => 'Chat', 'href' => '/trading/chat', 'icon' => 'chat'],
        ];

        // Future: Filter based on user subscriptions, permissions, etc.
        // if (!$user->hasActiveSubscription()) {
        //     $items = array_filter($items, fn($item) => !in_array($item['name'], ['Bot Management', 'Advanced Analytics']));
        // }

        return $items;
    }

    /**
     * Get current market status from FastAPI or cache
     */
    protected function getMarketStatus(): array
    {
        try {
            $cachePath = config('services.fastapi.cache_file');

            if (!$cachePath || !file_exists($cachePath)) {
                return [
                    'is_open' => false,
                    'status' => 'Unknown',
                    'last_update' => null,
                ];
            }

            $cacheContent = file_get_contents($cachePath);
            $cacheData = json_decode($cacheContent, true);

            if (!$cacheData || !isset($cacheData['timestamp'])) {
                return [
                    'is_open' => false,
                    'status' => 'Unknown',
                    'last_update' => null,
                ];
            }

            // Check if cache is fresh (< 10 minutes old)
            $cacheTime = new \DateTime($cacheData['timestamp']);
            $now = new \DateTime();
            $ageMinutes = ($now->getTimestamp() - $cacheTime->getTimestamp()) / 60;

            // NEPSE trading hours: Sunday-Thursday 11:00-15:00 (Nepal Time)
            $nepaliTime = new \DateTime('now', new \DateTimeZone('Asia/Kathmandu'));
            $hour = (int) $nepaliTime->format('H');
            $dayOfWeek = (int) $nepaliTime->format('w'); // 0=Sunday, 6=Saturday

            // Market is open Sun-Thu (0-4), 11:00-15:00
            $isDuringTradingHours = ($dayOfWeek >= 0 && $dayOfWeek <= 4) && ($hour >= 11 && $hour < 15);
            $isFreshCache = $ageMinutes < 10;

            if ($isDuringTradingHours && $isFreshCache) {
                return [
                    'is_open' => true,
                    'status' => 'Open',
                    'last_update' => $cacheData['timestamp'],
                    'cache_age_minutes' => round($ageMinutes, 1),
                ];
            } else if ($isDuringTradingHours && !$isFreshCache) {
                return [
                    'is_open' => false,
                    'status' => 'Stale Data',
                    'last_update' => $cacheData['timestamp'],
                    'cache_age_minutes' => round($ageMinutes, 1),
                ];
            } else {
                return [
                    'is_open' => false,
                    'status' => 'Closed',
                    'last_update' => $cacheData['timestamp'],
                    'cache_age_minutes' => round($ageMinutes, 1),
                ];
            }
        } catch (\Exception $e) {
            Log::error('Market status check failed', ['error' => $e->getMessage()]);

            return [
                'is_open' => false,
                'status' => 'Unknown',
                'last_update' => null,
            ];
        }
    }
}
