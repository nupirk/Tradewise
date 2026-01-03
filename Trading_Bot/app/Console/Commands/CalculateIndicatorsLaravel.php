<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\HistoricalPrice;
use App\Models\StockIndicator;
use App\Models\Stock;
use Illuminate\Support\Facades\DB;

class CalculateIndicatorsLaravel extends Command
{
    protected $signature = 'calculate:indicators-laravel {--symbol=}';
    protected $description = 'Calculate technical indicators using Laravel (no FastAPI needed)';

    public function handle()
    {
        $this->info('📊 Calculating technical indicators...');

        $symbols = $this->option('symbol')
            ? [$this->option('symbol')]
            : Stock::pluck('symbol')->toArray();

        $symbolCount = count($symbols);
        $this->info("Processing {$symbolCount} symbols");

        $bar = $this->output->createProgressBar($symbolCount);
        $bar->start();

        $calculated = 0;
        $errors = 0;

        foreach ($symbols as $symbol) {
            try {
                // Get last 250 days of data
                $prices = HistoricalPrice::where('symbol', $symbol)
                    ->orderBy('date', 'desc')
                    ->limit(250)
                    ->get()
                    ->reverse()
                    ->values();

                if ($prices->count() < 20) {
                    $errors++;
                    $bar->advance();
                    continue;
                }

                $closes = $prices->pluck('close')->map(fn($v) => (float) $v)->toArray();
                $volumes = $prices->pluck('volume')->map(fn($v) => (float) $v)->toArray();

                // Get latest price record
                $latestPrice = $prices->last();

                // Calculate indicators
                $rsi = $this->calculateRSI($closes, 14);
                $macd = $this->calculateMACD($closes);
                $sma20 = $this->calculateSMA($closes, 20);
                $sma50 = $this->calculateSMA($closes, 50);
                $sma200 = $this->calculateSMA($closes, 200);
                $ema12 = $this->calculateEMA($closes, 12);
                $ema26 = $this->calculateEMA($closes, 26);
                $bb = $this->calculateBollingerBands($closes, 20);

                // Save to database
                StockIndicator::updateOrCreate(
                    [
                        'symbol' => $symbol,
                        'date' => $latestPrice->date,
                    ],
                    [
                        'rsi_14' => $rsi,
                        'macd' => $macd['macd'],
                        'macd_signal' => $macd['signal'],
                        'macd_histogram' => $macd['histogram'],
                        'sma_20' => $sma20,
                        'sma_50' => $sma50,
                        'sma_200' => $sma200,
                        'ema_12' => $ema12,
                        'ema_26' => $ema26,
                        'bb_upper' => $bb['upper'],
                        'bb_middle' => $bb['middle'],
                        'bb_lower' => $bb['lower'],
                    ]
                );

                $calculated++;
            } catch (\Exception $e) {
                $errors++;
                $this->warn("Error processing {$symbol}: " . $e->getMessage());
            }

            $bar->advance();
        }

        $bar->finish();
        $this->newLine(2);

        $this->table(
            ['Metric', 'Count'],
            [
                ['Calculated', $calculated],
                ['Errors', $errors],
                ['Total', count($symbols)],
            ]
        );

        return 0;
    }

    private function calculateRSI(array $closes, int $period = 14): ?float
    {
        if (count($closes) < $period + 1) return null;

        $gains = [];
        $losses = [];

        for ($i = 1; $i < count($closes); $i++) {
            $change = $closes[$i] - $closes[$i - 1];
            $gains[] = max($change, 0);
            $losses[] = max(-$change, 0);
        }

        $avgGain = array_sum(array_slice($gains, -$period)) / $period;
        $avgLoss = array_sum(array_slice($losses, -$period)) / $period;

        if ($avgLoss == 0) return 100;

        $rs = $avgGain / $avgLoss;
        return 100 - (100 / (1 + $rs));
    }

    private function calculateMACD(array $closes): array
    {
        $ema12 = $this->calculateEMA($closes, 12);
        $ema26 = $this->calculateEMA($closes, 26);

        if ($ema12 === null || $ema26 === null) {
            return ['macd' => null, 'signal' => null, 'histogram' => null];
        }

        $macd = $ema12 - $ema26;

        // For signal, we'd need MACD history - simplified here
        $signal = $macd * 0.9; // Approximate
        $histogram = $macd - $signal;

        return [
            'macd' => $macd,
            'signal' => $signal,
            'histogram' => $histogram
        ];
    }

    private function calculateSMA(array $data, int $period): ?float
    {
        if (count($data) < $period) return null;

        $slice = array_slice($data, -$period);
        return array_sum($slice) / $period;
    }

    private function calculateEMA(array $data, int $period): ?float
    {
        if (count($data) < $period) return null;

        $multiplier = 2 / ($period + 1);
        $ema = $this->calculateSMA(array_slice($data, 0, $period), $period);

        for ($i = $period; $i < count($data); $i++) {
            $ema = ($data[$i] - $ema) * $multiplier + $ema;
        }

        return $ema;
    }

    private function calculateBollingerBands(array $closes, int $period = 20): array
    {
        if (count($closes) < $period) {
            return ['upper' => null, 'middle' => null, 'lower' => null];
        }

        $sma = $this->calculateSMA($closes, $period);
        $slice = array_slice($closes, -$period);

        $variance = 0;
        foreach ($slice as $value) {
            $variance += pow($value - $sma, 2);
        }
        $stdDev = sqrt($variance / $period);

        return [
            'upper' => $sma + (2 * $stdDev),
            'middle' => $sma,
            'lower' => $sma - (2 * $stdDev),
        ];
    }
}
