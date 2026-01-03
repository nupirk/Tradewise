<?php

namespace App\Jobs;

use App\Services\PortfolioPriceService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;

class UpdateStockPrice implements ShouldQueue
{
    use Queueable;

    private string $symbol;

    /**
     * Create a new job instance.
     */
    public function __construct(string $symbol)
    {
        $this->symbol = $symbol;
    }

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        try {
            $priceService = new PortfolioPriceService();
            $result = $priceService->updateSymbolPrice($this->symbol);

            if ($result) {
                Log::info("Successfully updated price for {$this->symbol}");
            } else {
                Log::warning("Failed to update price for {$this->symbol}");
            }
        } catch (\Exception $e) {
            Log::error("Error in UpdateStockPrice job for {$this->symbol}", [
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
        return ['price-update', "symbol:{$this->symbol}"];
    }
}
