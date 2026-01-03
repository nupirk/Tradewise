<?php

namespace App\Console\Commands;

use App\Models\HistoricalPrice;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class ImportHistoricalData extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'import:historical {symbol?}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Import historical price data from CSV files';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $symbol = $this->argument('symbol');
        $dataPath = base_path('../data/historic/');

        if ($symbol) {
            $this->importSymbol($symbol, $dataPath);
        } else {
            $this->info('Importing all symbols from CSV files...');
            $files = glob($dataPath . '*.csv');

            $symbolsToImport = [];
            foreach ($files as $file) {
                $symbolName = pathinfo($file, PATHINFO_FILENAME);
                // Skip the aggregate file
                if ($symbolName !== 'all_price_history_reverse') {
                    $symbolsToImport[] = $symbolName;
                }
            }

            $total = count($symbolsToImport);
            $this->info("Found $total symbols to import...");

            $processed = 0;
            foreach ($symbolsToImport as $symbolName) {
                $processed++;
                $this->info("[$processed/$total] Processing $symbolName...");
                $this->importSymbol($symbolName, $dataPath);
            }
        }

        $this->info('Import completed!');
    }

    private function importSymbol($symbol, $dataPath)
    {
        $file = $dataPath . $symbol . '.csv';

        if (!file_exists($file)) {
            $this->error("File not found: $file");
            return;
        }

        $this->info("Importing $symbol...");

        $handle = fopen($file, 'r');
        $header = fgetcsv($handle); // Skip header

        $batch = [];
        $seenDates = []; // Track dates to avoid duplicates
        $count = 0;
        $skipped = 0;

        while (($row = fgetcsv($handle)) !== false) {
            $date = $row[2]; // Date column

            // Skip if we've already seen this date
            if (isset($seenDates[$date])) {
                $skipped++;
                continue;
            }

            $seenDates[$date] = true;

            // CSV format: Symbol,S.N.,Date,Open,High,Low,Ltp,% Change,Qty,Turnover
            $batch[] = [
                'symbol' => $symbol,
                'date' => $date,
                'open' => (float) str_replace(',', '', $row[3]),
                'high' => (float) str_replace(',', '', $row[4]),
                'low' => (float) str_replace(',', '', $row[5]),
                'close' => (float) str_replace(',', '', $row[6]), // Ltp is close
                'volume' => (int) str_replace(',', '', $row[8]),
                'created_at' => now(),
                'updated_at' => now(),
            ];

            $count++;

            // Insert in batches of 1000 using upsert to handle duplicates
            if (count($batch) >= 1000) {
                DB::table('historical_prices')->upsert(
                    $batch,
                    ['symbol', 'date'], // Unique keys
                    ['open', 'high', 'low', 'close', 'volume', 'updated_at'] // Update these on conflict
                );
                $batch = [];
                $this->info("  Processed $count records...");
            }
        }

        // Insert remaining records
        if (count($batch) > 0) {
            DB::table('historical_prices')->upsert(
                $batch,
                ['symbol', 'date'],
                ['open', 'high', 'low', 'close', 'volume', 'updated_at']
            );
        }

        fclose($handle);
        $this->info("✓ Imported $count records for $symbol (skipped $skipped duplicates)");
    }
}
