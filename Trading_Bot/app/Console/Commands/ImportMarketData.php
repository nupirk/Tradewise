<?php

namespace App\Console\Commands;

use App\Models\MarketData;
use Illuminate\Console\Command;

class ImportMarketData extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'market:import {--source=all : Import from specific source (merolagani, nepalstock, or all)}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Import market data from CSV files into the database';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $source = $this->option('source');
        $basePath = base_path('../Order Placer');
        $totalImported = 0;

        $this->info('Starting market data import...');

        if ($source === 'all' || $source === 'merolagani') {
            $merolaganiPath = $basePath . '/merolagani_today_prices.csv';
            if (file_exists($merolaganiPath)) {
                try {
                    $imported = MarketData::importFromCsv($merolaganiPath, 'merolagani');
                    $this->info("Imported {$imported} records from Merolagani CSV");
                    $totalImported += $imported;
                } catch (\Exception $e) {
                    $this->error("Failed to import Merolagani data: " . $e->getMessage());
                }
            } else {
                $this->warn("Merolagani CSV file not found: {$merolaganiPath}");
            }
        }

        if ($source === 'all' || $source === 'nepalstock') {
            $nepalstockPath = $basePath . '/nepalstock.csv';
            if (file_exists($nepalstockPath)) {
                try {
                    $imported = MarketData::importFromCsv($nepalstockPath, 'nepalstock');
                    $this->info("Imported {$imported} records from Nepalstock CSV");
                    $totalImported += $imported;
                } catch (\Exception $e) {
                    $this->error("Failed to import Nepalstock data: " . $e->getMessage());
                }
            } else {
                $this->warn("Nepalstock CSV file not found: {$nepalstockPath}");
            }
        }

        $this->info("Total imported: {$totalImported} records");

        // Display sample of imported data
        $sampleData = MarketData::latest('updated_at')->limit(5)->get();

        if ($sampleData->count() > 0) {
            $this->info("\nSample of imported data:");
            $headers = ['Symbol', 'Price', 'Open', 'High', 'Low', 'Volume', 'Source'];
            $rows = [];

            foreach ($sampleData as $data) {
                $rows[] = [
                    $data->symbol,
                    number_format($data->price, 2),
                    $data->open_price ? number_format($data->open_price, 2) : 'N/A',
                    $data->high_price ? number_format($data->high_price, 2) : 'N/A',
                    $data->low_price ? number_format($data->low_price, 2) : 'N/A',
                    $data->volume ? number_format($data->volume) : 'N/A',
                    $data->source
                ];
            }

            $this->table($headers, $rows);
        }

        return 0;
    }
}
