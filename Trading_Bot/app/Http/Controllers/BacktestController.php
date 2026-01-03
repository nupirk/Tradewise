<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;

class BacktestController extends Controller
{
    private string $fastApiUrl;

    public function __construct()
    {
        $this->fastApiUrl = config('services.fastapi.url', 'http://localhost:8001');
    }

    /**
     * Display the backtesting dashboard
     */
    public function index()
    {
        try {
            // Get available strategies from FastAPI
            $response = Http::timeout(5)
                ->acceptJson()
                ->get("{$this->fastApiUrl}/backtest/strategies");

            $strategies = $response->successful()
                ? $response->json('strategies', [])
                : $this->getDefaultStrategies();

            Log::info('Backtest page loaded', [
                'fastapi_connected' => $response->successful(),
                'strategies_count' => count($strategies)
            ]);

            return Inertia::render('trading/backtest/index', [
                'strategies' => $strategies,
                'fastApiConnected' => $response->successful(),
            ]);
        } catch (\Exception $e) {
            Log::error('Error loading backtest page: ' . $e->getMessage());

            return Inertia::render('trading/backtest/index', [
                'strategies' => $this->getDefaultStrategies(),
                'fastApiConnected' => false,
            ]);
        }
    }

    /**
     * Run a backtest
     */
    public function run(Request $request)
    {
        try {
            $validated = $request->validate([
                'symbol' => 'required|string',
                'strategy' => 'required|string',
                'start_date' => 'required|date',
                'end_date' => 'required|date|after:start_date',
                'initial_capital' => 'required|numeric|min:1000',
                'parameters' => 'nullable|array',
            ]);

            $backtestData = array_merge([
                'symbol' => strtoupper($validated['symbol']),
                'strategy' => $validated['strategy'],
                'start_date' => $validated['start_date'],
                'end_date' => $validated['end_date'],
                'initial_capital' => (float) $validated['initial_capital'],
            ], $validated['parameters'] ?? []);

            Log::info('Running backtest', ['data' => $backtestData]);

            $response = Http::timeout(30)
                ->acceptJson()
                ->post("{$this->fastApiUrl}/backtest/run", $backtestData);

            if ($response->successful()) {
                return response()->json([
                    'success' => true,
                    'result' => $response->json('result'),
                ]);
            }

            $error = $response->json('detail', 'Failed to run backtest');
            Log::error('Backtest failed', ['error' => $error, 'status' => $response->status()]);

            return response()->json([
                'success' => false,
                'error' => is_string($error) ? $error : 'Backtest execution failed',
            ], 400);
        } catch (\Illuminate\Validation\ValidationException $e) {
            Log::error('Validation error in backtest', ['errors' => $e->errors()]);

            return response()->json([
                'success' => false,
                'error' => 'Validation failed: ' . implode(', ', array_map(fn($err) => implode(', ', $err), $e->errors())),
            ], 422);
        } catch (\Illuminate\Http\Client\ConnectionException $e) {
            Log::error('Connection error to FastAPI: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'error' => 'Cannot connect to backtesting service. Please ensure FastAPI is running on ' . $this->fastApiUrl,
            ], 503);
        } catch (\Exception $e) {
            Log::error('Error running backtest: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'error' => 'Server error: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Compare multiple strategies
     */
    public function compare(Request $request)
    {
        $validated = $request->validate([
            'symbol' => 'required|string',
            'start_date' => 'required|date',
            'end_date' => 'required|date|after:start_date',
            'initial_capital' => 'required|numeric|min:1000',
            'strategies' => 'required|array|min:2',
            'strategies.*' => 'required|string',
        ]);

        try {
            $compareData = [
                'symbol' => strtoupper($validated['symbol']),
                'start_date' => $validated['start_date'],
                'end_date' => $validated['end_date'],
                'initial_capital' => $validated['initial_capital'],
                'strategies' => $validated['strategies'],
            ];

            Log::info('Comparing strategies', ['data' => $compareData]);

            $response = Http::timeout(60)
                ->post("{$this->fastApiUrl}/backtest/compare", $compareData);

            if ($response->successful()) {
                return response()->json([
                    'success' => true,
                    'results' => $response->json('results'),
                ]);
            }

            $error = $response->json('detail', 'Failed to compare strategies');
            Log::error('Strategy comparison failed', ['error' => $error]);

            return response()->json([
                'success' => false,
                'error' => $error,
            ], $response->status());
        } catch (\Exception $e) {
            Log::error('Error comparing strategies: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'error' => 'Failed to connect to backtesting service: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Get available stocks for backtesting
     */
    public function getStocks()
    {
        try {
            // Get list of available historical data files
            $historicPath = storage_path('../data/historic');

            if (!file_exists($historicPath)) {
                return response()->json([
                    'success' => true,
                    'stocks' => [],
                ]);
            }

            $files = scandir($historicPath);
            $stocks = [];

            foreach ($files as $file) {
                if (pathinfo($file, PATHINFO_EXTENSION) === 'csv') {
                    $symbol = pathinfo($file, PATHINFO_FILENAME);
                    $stocks[] = [
                        'symbol' => $symbol,
                        'name' => $symbol,
                    ];
                }
            }

            return response()->json([
                'success' => true,
                'stocks' => $stocks,
            ]);
        } catch (\Exception $e) {
            Log::error('Error getting stocks: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'error' => 'Failed to load stock list',
            ], 500);
        }
    }

    /**
     * Search stocks by symbol
     */
    public function searchStocks(Request $request)
    {
        try {
            $query = strtoupper($request->input('q', ''));

            if (strlen($query) < 1) {
                return response()->json([
                    'success' => true,
                    'stocks' => [],
                ]);
            }

            // Fix path to use base_path instead of storage_path
            $historicPath = base_path('../data/historic');

            Log::info('Searching stocks', [
                'query' => $query,
                'path' => $historicPath,
                'exists' => file_exists($historicPath)
            ]);

            if (!file_exists($historicPath)) {
                return response()->json([
                    'success' => true,
                    'stocks' => [],
                    'debug' => [
                        'path_checked' => $historicPath,
                        'path_exists' => false
                    ]
                ]);
            }

            $files = scandir($historicPath);
            $stocks = [];

            foreach ($files as $file) {
                if (pathinfo($file, PATHINFO_EXTENSION) === 'csv') {
                    $symbol = pathinfo($file, PATHINFO_FILENAME);

                    // Match symbols that start with or contain the query
                    if (stripos($symbol, $query) !== false) {
                        $stocks[] = [
                            'symbol' => $symbol,
                            'name' => $symbol,
                            'match' => stripos($symbol, $query) === 0 ? 'start' : 'contains'
                        ];
                    }
                }
            }

            // Sort: exact matches first, then starts with, then contains
            usort($stocks, function ($a, $b) use ($query) {
                if ($a['symbol'] === $query) return -1;
                if ($b['symbol'] === $query) return 1;
                if ($a['match'] === 'start' && $b['match'] !== 'start') return -1;
                if ($b['match'] === 'start' && $a['match'] !== 'start') return 1;
                return strcmp($a['symbol'], $b['symbol']);
            });

            return response()->json([
                'success' => true,
                'stocks' => array_slice($stocks, 0, 10), // Limit to 10 results
            ]);
        } catch (\Exception $e) {
            Log::error('Error searching stocks: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'error' => 'Failed to search stocks',
            ], 500);
        }
    }

    /**
     * Get default strategies when FastAPI is unavailable
     */
    private function getDefaultStrategies(): array
    {
        return [
            [
                'id' => 'sma_crossover',
                'name' => 'SMA Crossover',
                'description' => 'Buy when fast SMA crosses above slow SMA, sell on opposite crossover',
                'parameters' => [
                    [
                        'name' => 'sma_fast',
                        'label' => 'Fast SMA Period',
                        'description' => 'Short-term moving average (e.g., 10 days). Lower values = more responsive to price changes.',
                        'type' => 'number',
                        'default' => 10,
                        'min' => 5,
                        'max' => 50,
                    ],
                    [
                        'name' => 'sma_slow',
                        'label' => 'Slow SMA Period',
                        'description' => 'Long-term moving average (e.g., 30 days). Higher values = smoother trend line.',
                        'type' => 'number',
                        'default' => 30,
                        'min' => 20,
                        'max' => 200,
                    ],
                    [
                        'name' => 'quantity',
                        'label' => 'Quantity per Trade',
                        'description' => 'Number of shares to buy/sell in each trade. Adjust based on your capital.',
                        'type' => 'number',
                        'default' => 100,
                        'min' => 1,
                        'max' => 10000,
                    ],
                ],
            ],
            [
                'id' => 'rsi',
                'name' => 'RSI Strategy',
                'description' => 'Buy when RSI is oversold, sell when overbought',
                'parameters' => [
                    [
                        'name' => 'rsi_period',
                        'label' => 'RSI Period',
                        'description' => 'Number of days to calculate RSI. Standard is 14 days.',
                        'type' => 'number',
                        'default' => 14,
                        'min' => 5,
                        'max' => 30,
                    ],
                    [
                        'name' => 'rsi_oversold',
                        'label' => 'Oversold Threshold',
                        'description' => 'Buy signal when RSI drops below this level (typically 30). Lower = more extreme condition.',
                        'type' => 'number',
                        'default' => 30,
                        'min' => 10,
                        'max' => 40,
                    ],
                    [
                        'name' => 'rsi_overbought',
                        'label' => 'Overbought Threshold',
                        'description' => 'Sell signal when RSI rises above this level (typically 70). Higher = more extreme condition.',
                        'type' => 'number',
                        'default' => 70,
                        'min' => 60,
                        'max' => 90,
                    ],
                    [
                        'name' => 'quantity',
                        'label' => 'Quantity per Trade',
                        'description' => 'Number of shares to buy/sell in each trade.',
                        'type' => 'number',
                        'default' => 100,
                        'min' => 1,
                        'max' => 10000,
                    ],
                ],
            ],
            [
                'id' => 'buy_and_hold',
                'name' => 'Buy and Hold',
                'description' => 'Simple baseline strategy - buy at start and hold',
                'parameters' => [
                    [
                        'name' => 'quantity',
                        'label' => 'Quantity to Buy',
                        'description' => 'Total shares to purchase at the start of the backtest period.',
                        'type' => 'number',
                        'default' => 100,
                        'min' => 1,
                        'max' => 10000,
                    ],
                ],
            ],
            [
                'id' => 'bollinger_bands',
                'name' => 'Bollinger Bands',
                'description' => 'Buy when price touches lower band, sell at upper band',
                'parameters' => [
                    [
                        'name' => 'bb_period',
                        'label' => 'Period',
                        'description' => 'Number of days for moving average calculation. Standard is 20 days.',
                        'type' => 'number',
                        'default' => 20,
                        'min' => 10,
                        'max' => 50,
                    ],
                    [
                        'name' => 'bb_std_dev',
                        'label' => 'Standard Deviations',
                        'description' => 'Number of standard deviations for bands. Standard is 2.0.',
                        'type' => 'number',
                        'default' => 2.0,
                        'min' => 1.0,
                        'max' => 3.0,
                    ],
                    [
                        'name' => 'quantity',
                        'label' => 'Quantity per Trade',
                        'description' => 'Number of shares to buy/sell per signal.',
                        'type' => 'number',
                        'default' => 100,
                        'min' => 1,
                        'max' => 10000,
                    ],
                ],
            ],
        ];
    }
}
