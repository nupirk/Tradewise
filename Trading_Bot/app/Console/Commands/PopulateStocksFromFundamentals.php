<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Stock;
use Illuminate\Support\Facades\DB;

class PopulateStocksFromFundamentals extends Command
{
    protected $signature = 'populate:stocks';
    protected $description = 'Populate stocks table from fundamentals CSV';

    public function handle()
    {
        $this->info('📊 Populating stocks table from fundamentals data...');

        $csvFile = base_path('../data/fundamentals/fundamentals_data_complete.csv');

        if (!file_exists($csvFile)) {
            $this->error("CSV file not found: {$csvFile}");
            return 1;
        }

        $handle = fopen($csvFile, 'r');
        $header = fgetcsv($handle); // Skip header

        $inserted = 0;
        $updated = 0;
        $errors = 0;

        DB::beginTransaction();

        try {
            while (($row = fgetcsv($handle)) !== false) {
                try {
                    $symbol = trim($row[0]);
                    $companyName = trim($row[1]);
                    $sector = trim($row[2]);
                    $sharesOutstanding = $this->parseNumber($row[3]);
                    $marketPrice = $this->parseNumber($row[4]);
                    $week52High = $this->parseNumber($row[7]);
                    $week52Low = $this->parseNumber($row[8]);
                    $day120Avg = $this->parseNumber($row[9]);
                    $day180Avg = $this->parseNumber($row[10]);
                    $year1Yield = $this->parseNumber($row[11]);
                    $eps = $this->parseNumber($row[12]);
                    $epsFY = trim($row[13] ?? '');
                    $peRatio = $this->parseNumber($row[14]);
                    $bookValue = $this->parseNumber($row[15]);
                    $pbv = $this->parseNumber($row[16]);
                    $dividendPercent = $this->parseNumber($row[17]);
                    $dividendFY = trim($row[18] ?? '');
                    $bonusPercent = $this->parseNumber($row[19]);
                    $rightShare = $this->parseNumber($row[20]);
                    $day30AvgVolume = $this->parseNumber($row[21]);
                    $marketCap = $this->parseNumber($row[22]);

                    if (empty($symbol)) {
                        continue;
                    }

                    // Clean company name (remove extra details)
                    $companyName = preg_replace('/\s*\(.*?\)\s*Detail.*$/', '', $companyName);

                    $stock = Stock::updateOrCreate(
                        ['symbol' => $symbol],
                        [
                            'name' => $companyName,
                            'sector' => !empty($sector) ? $sector : null,
                            'shares_outstanding' => $sharesOutstanding ? (int) $sharesOutstanding : null,
                            'market_cap' => $marketCap,
                            'market_price' => $marketPrice,
                            'week_52_high' => $week52High,
                            'week_52_low' => $week52Low,
                            'day_120_average' => $day120Avg,
                            'day_180_average' => $day180Avg,
                            'year_1_yield' => $year1Yield,
                            'eps' => $eps,
                            'eps_fy' => !empty($epsFY) ? $epsFY : null,
                            'pe_ratio' => $peRatio,
                            'book_value' => $bookValue,
                            'pbv' => $pbv,
                            'dividend_percent' => $dividendPercent,
                            'dividend_fy' => !empty($dividendFY) ? $dividendFY : null,
                            'bonus_percent' => $bonusPercent,
                            'right_share' => $rightShare,
                            'day_30_avg_volume' => $day30AvgVolume,
                            'is_active' => true,
                            'exchange' => 'NEPSE',
                        ]
                    );

                    if ($stock->wasRecentlyCreated) {
                        $inserted++;
                    } else {
                        $updated++;
                    }

                    if (($inserted + $updated) % 50 == 0) {
                        $this->info("Processed: {$inserted} inserted, {$updated} updated");
                    }
                } catch (\Exception $e) {
                    $errors++;
                    $this->warn("Error processing row: " . $e->getMessage());
                }
            }

            DB::commit();
            fclose($handle);

            $this->newLine();
            $this->info("✅ Completed!");
            $this->table(
                ['Metric', 'Count'],
                [
                    ['Inserted', $inserted],
                    ['Updated', $updated],
                    ['Errors', $errors],
                    ['Total', $inserted + $updated],
                ]
            );

            return 0;
        } catch (\Exception $e) {
            DB::rollBack();
            fclose($handle);
            $this->error("Fatal error: " . $e->getMessage());
            return 1;
        }
    }

    private function parseNumber($value)
    {
        if (empty($value)) {
            return null;
        }
        // Remove commas and convert to float
        return (float) str_replace(',', '', $value);
    }
}
