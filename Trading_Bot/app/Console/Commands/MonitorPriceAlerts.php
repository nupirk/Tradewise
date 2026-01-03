<?php

namespace App\Console\Commands;

use App\Services\AlertMonitorService;
use Illuminate\Console\Command;

class MonitorPriceAlerts extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'alerts:monitor';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Monitor price alerts and trigger notifications';

    /**
     * Execute the console command.
     */
    public function handle(AlertMonitorService $alertMonitor): int
    {
        $this->info('🔍 Checking price alerts...');

        $alertMonitor->checkAlerts();

        $this->info('✅ Alert check completed');

        return Command::SUCCESS;
    }
}
