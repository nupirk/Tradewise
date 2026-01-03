<?php

namespace App\Console;

use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Console\Kernel as ConsoleKernel;

class Kernel extends ConsoleKernel
{
    /**
     * Define the application's command schedule.
     */
    protected function schedule(Schedule $schedule): void
    {
        // Monitor price alerts every minute
        $schedule->command('alerts:monitor')
            ->everyMinute()
            ->name('monitor-price-alerts')
            ->description('Check active price alerts and trigger notifications')
            ->onOneServer()
            ->runInBackground();

        // Monitor portfolio target prices and auto-execute trades
        $schedule->command('portfolio:monitor-targets')
            ->everyMinute()
            ->name('monitor-portfolio-targets')
            ->description('Monitor target buy/sell prices and auto-execute when reached')
            ->onOneServer()
            ->runInBackground();

        // Update portfolio prices every 5 minutes
        $schedule->command('portfolio:update-prices --async')
            ->everyFiveMinutes()
            ->name('update-portfolio-prices')
            ->description('Update prices for stocks in active portfolios')
            ->onOneServer()
            ->runInBackground();

        // Clean up old market data weekly (older than 30 days)
        $schedule->command('model:prune', ['--model' => 'App\\Models\\MarketData'])
            ->weekly()
            ->at('02:00')
            ->name('cleanup-old-market-data')
            ->description('Clean up old market data records');
    }

    /**
     * Register the commands for the application.
     */
    protected function commands(): void
    {
        $this->load(__DIR__ . '/Commands');

        require base_path('routes/console.php');
    }
}
