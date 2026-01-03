<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\HistoricalPrice;
use App\Models\Stock;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class PopulateHistoricalPrices extends Command
{
    protected $signature = 'populate:historical-prices {--symbol= : Specific symbol to import} {--limit=100 : Limit rows per file for testing}';
    protected $description = 'Populate historical_prices table from CSV files';

    public function handle()
    {
        $this->info('📈 Populating historical prices from CSV files...');

        $dataDir = base_path('../data/historic');

        if (!is_dir($dataDir)) {
            $this->error("Data directory not found: {$dataDir}");
            return 1;
        }

        $specificSymbol = $this->option('symbol');
        $limit = (int) $this->option('limit');

        if ($specificSymbol) {
            $files = ["{$dataDir}/{$specificSymbol}.csv"];
            $this->info("Processing only: {$specificSymbol}");
        } else {
            $files = glob("{$dataDir}/*.csv");
            $files = array_filter($files, function ($file) {
                return basename($file) !== 'all_price_history_reverse.csv';
            });
        }

        $totalFiles = count($files);
        $this->info("Found {$totalFiles} CSV files to process");

        $bar = $this->output->createProgressBar($totalFiles);
        $bar->start();

        $totalInserted = 0;
        $totalSkipped = 0;
        $totalErrors = 0;

        foreach ($files as $file) {
            $symbol = pathinfo($file, PATHINFO_FILENAME);

            try {
                $result = $this->processFile($file, $symbol, $limit);
                $totalInserted += $result['inserted'];
                $totalSkipped += $result['skipped'];
                $totalErrors += $result['errors'];
            } catch (\Exception $e) {
                $this->newLine();
                $this->warn("Error processing {$symbol}: " . $e->getMessage());
                $totalErrors++;
            }

            $bar->advance();
        }

        $bar->finish();
        $this->newLine(2);

        $this->info("✅ Import completed!");
        $this->table(
            ['Metric', 'Count'],
            [
                ['Files Processed', $totalFiles],
                ['Records Inserted', number_format($totalInserted)],
                ['Records Skipped', number_format($totalSkipped)],
                ['Errors', $totalErrors],
            ]
        );

        return 0;
    }

    private function processFile($file, $symbol, $limit = 0)
    {
        $handle = fopen($file, 'r');
        $header = fgetcsv($handle); // Skip header
        // Symbol,S.N.,Date,Open,High,Low,Ltp,% Change,Qty,Turnover

        $inserted = 0;
        $skipped = 0;
        $errors = 0;
        $batch = [];
        $batchSize = 500;
        $rowCount = 0;

        while (($row = fgetcsv($handle)) !== false) {
            if ($limit > 0 && $rowCount >= $limit) {
                break;
            }
            $rowCount++;

            try {
                $date = $this->parseDate($row[2]);
                if (!$date) {
                    $skipped++;
                    continue;
                }

                $open = $this->parseNumber($row[3]);
                $high = $this->parseNumber($row[4]);
                $low = $this->parseNumber($row[5]);
                $close = $this->parseNumber($row[6]); // Ltp
                $changePercent = $this->parseNumber($row[7]);
                $volume = $this->parseNumber($row[8]);
                $turnover = $this->parseNumber($row[9]);

                // Calculate change
                $change = null;
                if ($open && $close) {
                    $change = $close - $open;
                }

                $batch[] = [
                    'symbol' => $symbol,
                    'date' => $date,
                    'open' => $open,
                    'high' => $high,
                    'low' => $low,
                    'close' => $close,
                    'volume' => (int) $volume,
                    'turnover' => $turnover,
                    'change' => $change,
                    'change_percent' => $changePercent,
                    'created_at' => now(),
                    'updated_at' => now(),
                ];

                // Insert in batches
                if (count($batch) >= $batchSize) {
                    $this->insertBatch($batch);
                    $inserted += count($batch);
                    $batch = [];
                }
            } catch (\Exception $e) {
                $errors++;
            }
        }

        // Insert remaining batch
        if (!empty($batch)) {
            $this->insertBatch($batch);
            $inserted += count($batch);
        }

        fclose($handle);

        return [
            'inserted' => $inserted,
            'skipped' => $skipped,
            'errors' => $errors,
        ];
    }

    private function insertBatch($batch)
    {
        // Use insert ignore to skip duplicates
        foreach ($batch as $record) {
            try {
                HistoricalPrice::updateOrCreate(
                    [
                        'symbol' => $record['symbol'],
                        'date' => $record['date'],
                    ],
                    $record
                );
            } catch (\Exception $e) {
                // Skip duplicates silently
            }
        }
    }

    private function parseDate($dateString)
    {
        try {
            return Carbon::parse($dateString)->format('Y-m-d');
        } catch (\Exception $e) {
            return null;
        }
    }

    private function parseNumber($value)
    {
        if (empty($value)) {
            return null;
        }
        // Remove commas and quotes
        $value = str_replace([',', '"'], '', trim($value));
        return (float) $value;
    }
}
