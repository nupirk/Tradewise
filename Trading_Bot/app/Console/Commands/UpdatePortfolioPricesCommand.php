<?php

namespace App\Console\Commands;

use App\Jobs\UpdatePortfolioPrices;
use App\Services\PortfolioPriceService;
use Illuminate\Console\Command;

class UpdatePortfolioPricesCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'portfolio:update-prices {--async : Run as background job}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Update prices for all stocks in active portfolios';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        if ($this->option('async')) {
            // Run as background job
            UpdatePortfolioPrices::dispatch(true);
            $this->info('Portfolio price update job dispatched to queue.');
        } else {
            // Run synchronously
            $this->info('Starting portfolio price update...');

            $priceService = new PortfolioPriceService();
            $symbols = $priceService->getActiveSymbols();

            $this->info(sprintf('Found %d symbols to update', count($symbols)));

            $bar = $this->output->createProgressBar(count($symbols));
            $bar->start();

            $successful = 0;
            $failed = 0;

            foreach ($symbols as $symbol) {
                if ($priceService->updateSymbolPrice($symbol)) {
                    $successful++;
                } else {
                    $failed++;
                }
                $bar->advance();
            }

            $bar->finish();
            $this->newLine();

            $this->info(sprintf(
                'Portfolio price update completed: %d successful, %d failed',
                $successful,
                $failed
            ));
        }
    }
}
