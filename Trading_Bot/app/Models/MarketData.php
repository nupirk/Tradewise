<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;

class MarketData extends Model
{
    use HasFactory;

    protected $fillable = [
        'symbol',
        'price',
        'open_price',
        'high_price',
        'low_price',
        'close_price',
        'change_percent',
        'volume',
        'turnover',
        'total_trades',
        'source',
        'market_date',
    ];

    protected $casts = [
        'price' => 'decimal:2',
        'open_price' => 'decimal:2',
        'high_price' => 'decimal:2',
        'low_price' => 'decimal:2',
        'close_price' => 'decimal:2',
        'change_percent' => 'decimal:2',
        'volume' => 'integer',
        'turnover' => 'decimal:2',
        'total_trades' => 'integer',
        'market_date' => 'datetime',
    ];

    /**
     * Get the latest price for a symbol.
     */
    public static function getLatestPrice(string $symbol): ?float
    {
        $latest = static::where('symbol', strtoupper($symbol))
            ->latest('market_date')
            ->first();

        return $latest?->price;
    }

    /**
     * Get historical data for a symbol.
     */
    public static function getHistoricalData(string $symbol, int $days = 30): \Illuminate\Database\Eloquent\Collection
    {
        $startDate = Carbon::now()->subDays($days);

        return static::where('symbol', strtoupper($symbol))
            ->where('market_date', '>=', $startDate)
            ->orderBy('market_date', 'desc')
            ->get();
    }

    /**
     * Get top movers (by change percent).
     */
    public static function getTopMovers(int $limit = 10): \Illuminate\Database\Eloquent\Collection
    {
        return static::whereDate('market_date', Carbon::today())
            ->whereNotNull('change_percent')
            ->orderBy('change_percent', 'desc')
            ->limit($limit)
            ->get();
    }

    /**
     * Get most active stocks (by volume).
     */
    public static function getMostActive(int $limit = 10): \Illuminate\Database\Eloquent\Collection
    {
        return static::whereDate('market_date', Carbon::today())
            ->whereNotNull('volume')
            ->orderBy('volume', 'desc')
            ->limit($limit)
            ->get();
    }

    /**
     * Import data from CSV files.
     */
    public static function importFromCsv(string $csvPath, string $source = 'csv'): int
    {
        if (!file_exists($csvPath)) {
            throw new \Exception("CSV file not found: {$csvPath}");
        }

        $imported = 0;
        $csvData = array_map('str_getcsv', file($csvPath));
        $headers = array_shift($csvData);

        foreach ($csvData as $row) {
            try {
                $data = array_combine($headers, $row);

                // Handle different CSV formats
                if (isset($data['Symbol']) && isset($data['LTP'])) {
                    // Merolagani format
                    static::storeFromArray([
                        'symbol' => $data['Symbol'],
                        'price' => (float) str_replace([',', '"'], '', $data['LTP']),
                        'open_price' => isset($data['Open']) ? (float) str_replace([',', '"'], '', $data['Open']) : null,
                        'high_price' => isset($data['High']) ? (float) str_replace([',', '"'], '', $data['High']) : null,
                        'low_price' => isset($data['Low']) ? (float) str_replace([',', '"'], '', $data['Low']) : null,
                        'change_percent' => isset($data['% Change']) ? (float) $data['% Change'] : null,
                        'volume' => isset($data['Qty.']) ? (int) str_replace([',', '"'], '', $data['Qty.']) : null,
                        'turnover' => isset($data['Turnover']) ? (float) str_replace([',', '"'], '', $data['Turnover']) : null,
                        'source' => $source,
                        'market_date' => Carbon::today(),
                    ]);
                    $imported++;
                } elseif (isset($data['Symbol']) && isset($data['Close Price* (Rs)'])) {
                    // Nepalstock format
                    static::storeFromArray([
                        'symbol' => $data['Symbol'],
                        'price' => (float) str_replace([',', '"'], '', $data['Close Price* (Rs)']),
                        'open_price' => isset($data['Open Price (Rs)']) ? (float) str_replace([',', '"'], '', $data['Open Price (Rs)']) : null,
                        'high_price' => isset($data['High Price (Rs)']) ? (float) str_replace([',', '"'], '', $data['High Price (Rs)']) : null,
                        'low_price' => isset($data['Low Price (Rs)']) ? (float) str_replace([',', '"'], '', $data['Low Price (Rs)']) : null,
                        'volume' => isset($data['Total Traded Quantity']) ? (int) str_replace([',', '"'], '', $data['Total Traded Quantity']) : null,
                        'turnover' => isset($data['Total Traded Value']) ? (float) str_replace([',', '"'], '', $data['Total Traded Value']) : null,
                        'total_trades' => isset($data['Total Trades']) ? (int) str_replace([',', '"'], '', $data['Total Trades']) : null,
                        'source' => $source,
                        'market_date' => Carbon::today(),
                    ]);
                    $imported++;
                }
            } catch (\Exception $e) {
                Log::warning("Failed to import row from CSV: " . $e->getMessage());
                continue;
            }
        }

        return $imported;
    }

    /**
     * Store market data from CSV or scraper.
     */
    public static function storeFromArray(array $data): self
    {
        return static::updateOrCreate(
            [
                'symbol' => strtoupper($data['symbol']),
                'market_date' => $data['market_date'] ?? Carbon::today(),
                'source' => $data['source'] ?? 'scraper',
            ],
            [
                'price' => $data['price'],
                'open_price' => $data['open_price'] ?? null,
                'high_price' => $data['high_price'] ?? null,
                'low_price' => $data['low_price'] ?? null,
                'close_price' => $data['close_price'] ?? null,
                'change_percent' => $data['change_percent'] ?? null,
                'volume' => $data['volume'] ?? null,
                'turnover' => $data['turnover'] ?? null,
                'total_trades' => $data['total_trades'] ?? null,
            ]
        );
    }

    /**
     * Calculate price change.
     */
    public function getPriceChange(): float
    {
        if (!$this->open_price || !$this->price) {
            return 0;
        }

        return $this->price - $this->open_price;
    }

    /**
     * Check if price is up.
     */
    public function isPriceUp(): bool
    {
        return $this->getPriceChange() > 0;
    }

    /**
     * Check if price is down.
     */
    public function isPriceDown(): bool
    {
        return $this->getPriceChange() < 0;
    }

    /**
     * Scope for today's data.
     */
    public function scopeToday($query)
    {
        return $query->whereDate('market_date', Carbon::today());
    }

    /**
     * Scope for specific symbol.
     */
    public function scopeForSymbol($query, $symbol)
    {
        return $query->where('symbol', strtoupper($symbol));
    }

    /**
     * Scope for specific source.
     */
    public function scopeFromSource($query, $source)
    {
        return $query->where('source', $source);
    }
}
