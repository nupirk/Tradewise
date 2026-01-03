<?php

namespace App\Jobs;

use App\Services\PortfolioPriceService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;

class UpdatePortfolioPrices implements ShouldQueue
{
    use Queueable;

    private bool $allSymbols;

    /**
     * Create a new job instance.
     */
    public function __construct(bool $allSymbols = true)
    {
        $this->allSymbols = $allSymbols;
    }

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        try {
            $priceService = new PortfolioPriceService();

            if ($this->allSymbols) {
                $results = $priceService->updateAllActivePrices();

                Log::info('Portfolio prices update completed', [
                    'successful_updates' => $results['success'],
                    'failed_updates' => $results['failed'],
                    'symbols_updated' => $results['symbols']
                ]);
            } else {
                // Get active symbols and queue individual jobs
                $symbols = $priceService->getActiveSymbols();

                foreach ($symbols as $symbol) {
                    UpdateStockPrice::dispatch($symbol);
                }

                Log::info('Queued individual price update jobs', [
                    'symbols_count' => count($symbols),
                    'symbols' => $symbols
                ]);
            }
        } catch (\Exception $e) {
            Log::error('Error in UpdatePortfolioPrices job', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            throw $e;
        }
    }

    /**
     * Get the tags that should be assigned to the job.
     */
    public function tags(): array
    {
        return ['portfolio-price-update', 'all-symbols:' . ($this->allSymbols ? 'true' : 'false')];
    }
}
