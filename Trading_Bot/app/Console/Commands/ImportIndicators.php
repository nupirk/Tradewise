<?php

namespace App\Console\Commands;

use App\Models\StockIndicator;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class ImportIndicators extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'import:indicators {symbol?}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Import stock indicators from CSV files';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $symbol = $this->argument('symbol');
        $dataPath = base_path('../data/historic_with_indicators/');

        if ($symbol) {
            $this->importSymbol($symbol, $dataPath);
        } else {
            $this->info('Importing indicators for all symbols from CSV files...');
            $files = glob($dataPath . '*.csv');

            $symbolsToImport = [];
            foreach ($files as $file) {
                $symbolName = pathinfo($file, PATHINFO_FILENAME);
                // Skip files that are too long or aggregated files
                if (strlen($symbolName) <= 20 && $symbolName !== 'all_price_history_reverse') {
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

        $this->info("  Importing indicators for $symbol...");

        $handle = fopen($file, 'r');
        $header = fgetcsv($handle); // Skip header

        $batch = [];
        $seenDates = []; // Track dates to avoid duplicates
        $count = 0;
        $skipped = 0;

        while (($row = fgetcsv($handle)) !== false) {
            // CSV columns: Symbol,S.N.,Date,Open,High,Low,Close,% Change,Volume,Turnover,
            //              RSI_14,MACD,MACD_Signal,MACD_Histogram,Stochastic_K,Stochastic_D,Williams_R,
            //              SMA_20,SMA_50,SMA_200,EMA_12,EMA_26,BB_Upper,BB_Middle,BB_Lower,ATR_14,OBV,ADX_14,Plus_DI,Minus_DI

            $date = $row[2]; // Date column

            // Skip if we've already seen this date
            if (isset($seenDates[$date])) {
                $skipped++;
                continue;
            }

            $seenDates[$date] = true;

            // Skip if no indicator data
            if (empty($row[10]) || $row[10] === '') {
                continue;
            }

            $batch[] = [
                'symbol' => $symbol,
                'date' => $date,
                'rsi_14' => !empty($row[10]) ? (float) str_replace(',', '', $row[10]) : null,
                'macd' => !empty($row[11]) ? (float) str_replace(',', '', $row[11]) : null,
                'macd_signal' => !empty($row[12]) ? (float) str_replace(',', '', $row[12]) : null,
                'macd_histogram' => !empty($row[13]) ? (float) str_replace(',', '', $row[13]) : null,
                'sma_20' => !empty($row[17]) ? (float) str_replace(',', '', $row[17]) : null,
                'sma_50' => !empty($row[18]) ? (float) str_replace(',', '', $row[18]) : null,
                'sma_200' => !empty($row[19]) ? (float) str_replace(',', '', $row[19]) : null,
                'ema_12' => !empty($row[20]) ? (float) str_replace(',', '', $row[20]) : null,
                'ema_26' => !empty($row[21]) ? (float) str_replace(',', '', $row[21]) : null,
                'bb_upper' => !empty($row[22]) ? (float) str_replace(',', '', $row[22]) : null,
                'bb_middle' => !empty($row[23]) ? (float) str_replace(',', '', $row[23]) : null,
                'bb_lower' => !empty($row[24]) ? (float) str_replace(',', '', $row[24]) : null,
                'obv' => !empty($row[26]) ? (float) str_replace(',', '', $row[26]) : null,
                'created_at' => now(),
                'updated_at' => now(),
            ];

            $count++;

            // Insert in batches of 1000 using upsert
            if (count($batch) >= 1000) {
                DB::table('stock_indicators')->upsert(
                    $batch,
                    ['symbol', 'date'], // Unique keys
                    [
                        'rsi_14',
                        'macd',
                        'macd_signal',
                        'macd_histogram',
                        'sma_20',
                        'sma_50',
                        'sma_200',
                        'ema_12',
                        'ema_26',
                        'bb_upper',
                        'bb_middle',
                        'bb_lower',
                        'obv',
                        'updated_at'
                    ]
                );
                $batch = [];
                $this->info("    Processed $count records...");
            }
        }

        // Insert remaining records
        if (count($batch) > 0) {
            DB::table('stock_indicators')->upsert(
                $batch,
                ['symbol', 'date'],
                [
                    'rsi_14',
                    'macd',
                    'macd_signal',
                    'macd_histogram',
                    'sma_20',
                    'sma_50',
                    'sma_200',
                    'ema_12',
                    'ema_26',
                    'bb_upper',
                    'bb_middle',
                    'bb_lower',
                    'obv',
                    'updated_at'
                ]
            );
        }

        fclose($handle);
        $this->info("  ✓ Imported $count indicator records for $symbol (skipped $skipped duplicates)");
    }
}
