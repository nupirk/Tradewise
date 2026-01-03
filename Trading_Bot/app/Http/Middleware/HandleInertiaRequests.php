<?php

namespace App\Http\Middleware;

use Illuminate\Foundation\Inspiring;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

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
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        [$message, $author] = str(Inspiring::quotes()->random())->explode('-');

        $sharedData = [
            ...parent::share($request),
            'name' => config('app.name'),
            'quote' => ['message' => trim($message), 'author' => trim($author)],
            'auth' => [
                'user' => $request->user(),
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];

        // Add trading-specific data for trading routes
        if ($request->is('trading*')) {
            $sharedData['navigation'] = $this->getNavigationItems($request);
            $sharedData['marketStatus'] = $this->getMarketStatus();
        }

        return $sharedData;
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
            ['name' => 'Backtesting', 'href' => '/trading/backtest', 'icon' => 'science'],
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
            // NEPSE trading hours: Sunday-Thursday 11:00-15:00 (Nepal Time)
            $nepaliTime = new \DateTime('now', new \DateTimeZone('Asia/Kathmandu'));
            $hour = (int) $nepaliTime->format('H');
            $dayOfWeek = (int) $nepaliTime->format('w'); // 0=Sunday, 6=Saturday

            // Market is open Sun-Thu (0-4), 11:00-15:00
            $isOpen = ($dayOfWeek >= 0 && $dayOfWeek <= 4) && ($hour >= 11 && $hour < 15);

            return [
                'is_open' => $isOpen,
                'status' => $isOpen ? 'Open' : 'Closed',
            ];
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
