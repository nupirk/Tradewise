<?php

namespace App\Console\Commands;

use App\Services\PortfolioTargetMonitorService;
use Illuminate\Console\Command;

class MonitorPortfolioTargets extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'portfolio:monitor-targets';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Monitor portfolio target prices and auto-execute trades when reached';

    /**
     * Execute the console command.
     */
    public function handle(PortfolioTargetMonitorService $monitor): int
    {
        $this->info('🎯 Checking portfolio target prices...');

        $results = $monitor->monitorTargets();

        $this->info(sprintf(
            '✅ Checked: %d | Sell: %d | Buy: %d | Errors: %d',
            $results['checked'],
            $results['sell_triggered'],
            $results['buy_triggered'],
            $results['errors']
        ));

        return Command::SUCCESS;
    }
}
