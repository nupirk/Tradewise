<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;
use App\Models\Stock;

class CalculateIndicators extends Command
{
    protected $signature = 'calculate:indicators {--symbol= : Specific symbol to calculate}';
    protected $description = 'Calculate technical indicators using Python FastAPI service';

    public function handle()
    {
        $this->info('🔬 Calculating technical indicators...');

        $fastApiUrl = env('FASTAPI_URL', 'http://127.0.0.1:8001');

        // Check if FastAPI is running
        try {
            $response = Http::timeout(5)->get("{$fastApiUrl}/health");
            if (!$response->successful()) {
                throw new \Exception('FastAPI not responding');
            }
        } catch (\Exception $e) {
            $this->error('❌ FastAPI service is not running!');
            $this->info('Please start FastAPI with: cd FastAPI_Service && uvicorn simple_main:app --reload --port 8001');
            return 1;
        }

        $specificSymbol = $this->option('symbol');

        if ($specificSymbol) {
            $symbols = [$specificSymbol];
        } else {
            $symbols = Stock::where('is_active', true)->pluck('symbol')->toArray();
        }

        $this->info("Processing " . count($symbols) . " symbols");
        $bar = $this->output->createProgressBar(count($symbols));
        $bar->start();

        $success = 0;
        $failed = 0;

        foreach ($symbols as $symbol) {
            try {
                $response = Http::timeout(30)->post("{$fastApiUrl}/calculate-indicators", [
                    'symbol' => $symbol
                ]);

                if ($response->successful()) {
                    $success++;
                } else {
                    $failed++;
                }
            } catch (\Exception $e) {
                $failed++;
            }

            $bar->advance();
        }

        $bar->finish();
        $this->newLine(2);

        $this->info("✅ Calculation completed!");
        $this->table(
            ['Metric', 'Count'],
            [
                ['Successful', $success],
                ['Failed', $failed],
                ['Total', count($symbols)],
            ]
        );

        return 0;
    }
}
