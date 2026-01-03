<?php

namespace App\Services;

use App\Models\BotSession;
use App\Models\User;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class TradingChatService
{
    private string $fastapiUrl;
    private TradingBotService $tradingBotService;
    private PriceCacheService $priceCacheService;

    public function __construct(TradingBotService $tradingBotService, PriceCacheService $priceCacheService)
    {
        $this->fastapiUrl = config('services.fastapi.url', 'http://127.0.0.1:8001');
        $this->tradingBotService = $tradingBotService;
        $this->priceCacheService = $priceCacheService;
    }

    /**
     * Process a chat message with 3-tier hybrid approach:
     * TIER 1: Ultra-fast cached responses (50ms, free)
     * TIER 2: Pattern-matched commands with AI hints (200ms, cheap)
     * TIER 3: Full AI processing (1000ms, full context)
     */
    public function processMessage(string $message, User $user, ?BotSession $session = null): array
    {
        try {
            $message = trim($message);

            // TIER 1A: Ultra-fast price queries with cached data (50ms, free)
            if ($this->isExactPriceQuery($message)) {
                $symbol = $this->extractSymbolFromMessage($message);
                if ($symbol) {
                    return $this->handleCachedPriceQuery($symbol, $user);
                }
            }

            // TIER 1B: Ultra-fast market queries (50ms, free, no AI needed)
            $marketQuery = $this->isMarketQuery($message);
            if ($marketQuery) {
                return $this->handleMarketQuery($marketQuery, $user);
            }

            // TIER 2: Quick pattern matching for common commands (100-200ms)
            $quickCommand = $this->tryQuickCommandMatch($message, $session);
            if ($quickCommand) {
                return $this->executeQuickCommand($quickCommand, $message, $user, $session);
            }

            // TIER 3: Full AI processing for complex queries
            return $this->handleAICommand($message, $user, $session);
        } catch (\Exception $e) {
            Log::error('Chat processing failed', [
                'error' => $e->getMessage(),
                'user_id' => $user->id,
                'message' => $message,
            ]);

            return [
                'success' => false,
                'error' => 'Connection failed: ' . $e->getMessage(),
                'response' => 'Sorry, I\'m having trouble connecting right now. Please try again.',
            ];
        }
    }

    /**
     * TIER 1: Check if message is a market query (no AI needed)
     */
    private function isMarketQuery(string $message): ?string
    {
        $message = strtolower(trim($message));

        // Top losers patterns
        if (
            preg_match('/(?:show|get|what|top|worst).*(?:loser|losing|down|declining)/i', $message) ||
            preg_match('/top.*\d+.*loser/i', $message)
        ) {
            return 'top_losers';
        }

        // Top gainers patterns
        if (
            preg_match('/(?:show|get|what|top|best).*(?:gainer|gaining|up|rising|winner)/i', $message) ||
            preg_match('/top.*\d+.*gainer/i', $message)
        ) {
            return 'top_gainers';
        }

        // Market movers
        if (
            preg_match('/market.*mover/i', $message) ||
            preg_match('/biggest.*(?:change|move)/i', $message)
        ) {
            return 'market_movers';
        }

        return null;
    }

    /**
     * TIER 1: Handle market query by reading cache file directly (ultra-fast, no API call)
     */
    private function handleMarketQuery(string $queryType, User $user): array
    {
        try {
            // Use PriceCacheService for robust cache reading
            $allPrices = $this->priceCacheService->getPriceCache();

            if (empty($allPrices)) {
                Log::warning('Market query cache is empty', ['query_type' => $queryType]);
                return [
                    'success' => true,
                    'response' => "❌ **No Market Data Available**\n\nPrice data is currently empty. Please try again later.",
                    'command' => [
                        'command_type' => $queryType,
                        'confidence' => 0.95,
                    ],
                    'executed' => false,
                    'processing_tier' => 'tier1_market_query_cached',
                ];
            }

            $stocks = [];

            // Parse stocks with valid change
            foreach ($allPrices as $symbol => $data) {
                $changeStr = str_replace(['%', ','], '', trim($data['change'] ?? '0'));
                $ltpStr = str_replace(',', '', trim($data['ltp'] ?? '0'));

                if ($changeStr === 'N/A' || $ltpStr === 'N/A') {
                    continue;
                }

                $change = (float)$changeStr;
                $ltp = (float)$ltpStr;

                if ($ltp <= 0) {
                    continue;
                }

                // Filter based on query type
                if ($queryType === 'top_losers' && $change >= 0) {
                    continue;
                }
                if ($queryType === 'top_gainers' && $change <= 0) {
                    continue;
                }

                $stocks[] = [
                    'symbol' => $symbol,
                    'ltp' => $ltp,
                    'change' => $change,
                    'volume' => $data['volume'] ?? 'N/A',
                    'turnover' => $data['turnover'] ?? 'N/A',
                ];
            }

            if (empty($stocks)) {
                return [
                    'success' => true,
                    'response' => "❌ **No Data Found**\n\nNo stocks found for this query. Market might be closed.",
                    'command' => [
                        'command_type' => $queryType,
                        'confidence' => 0.95,
                    ],
                    'executed' => false,
                    'processing_tier' => 'tier1_market_query_cached',
                ];
            }

            // Sort based on query type
            if ($queryType === 'top_losers') {
                usort($stocks, function ($a, $b) {
                    return $a['change'] <=> $b['change']; // Ascending (most negative first)
                });
            } elseif ($queryType === 'top_gainers') {
                usort($stocks, function ($a, $b) {
                    return $b['change'] <=> $a['change']; // Descending (most positive first)
                });
            } else {
                // market_movers - sort by absolute change
                usort($stocks, function ($a, $b) {
                    return abs($b['change']) <=> abs($a['change']);
                });
            }

            // Take top 10
            $stocks = array_slice($stocks, 0, 10);

            // Format response
            $titles = [
                'top_losers' => '📉 **Top 10 Losing Stocks**',
                'top_gainers' => '📈 **Top 10 Gaining Stocks**',
                'market_movers' => '🔥 **Top 10 Market Movers**',
            ];

            $responseText = $titles[$queryType] . "\n\n";

            foreach ($stocks as $index => $stock) {
                $rank = $index + 1;
                $symbol = $stock['symbol'];
                $price = number_format($stock['ltp'], 2);
                $change = $stock['change'];
                $changeEmoji = $change > 0 ? '📈' : ($change < 0 ? '📉' : '➡️');
                $sign = $change > 0 ? '+' : '';

                $responseText .= "{$rank}. **{$symbol}** - Rs. {$price} ";
                $responseText .= "{$changeEmoji} {$sign}" . number_format($change, 2) . "%\n";
            }

            $lastUpdated = $cacheData['timestamp'] ?? 'Unknown';
            $responseText .= "\n⏰ **Last Updated**: " . date('Y-m-d H:i:s', strtotime($lastUpdated));
            $responseText .= "\n\n💡 **Want to trade?** Try:\n";
            if (!empty($stocks)) {
                $topSymbol = $stocks[0]['symbol'];
                $responseText .= "• `buy 100 {$topSymbol}`\n";
                $responseText .= "• `what's the price of {$topSymbol}?`";
            }

            return [
                'success' => true,
                'response' => $responseText,
                'command' => [
                    'command_type' => $queryType,
                    'confidence' => 0.95,
                ],
                'executed' => true,
                'execution_result' => [
                    'count' => count($stocks),
                    'stocks' => $stocks,
                ],
                'processing_tier' => 'tier1_market_query_cached',
            ];
        } catch (\Exception $e) {
            Log::error('Market query failed', [
                'error' => $e->getMessage(),
                'query_type' => $queryType,
            ]);

            return [
                'success' => false,
                'error' => 'Failed to read cache: ' . $e->getMessage(),
                'response' => 'Sorry, I couldn\'t fetch market data right now.',
            ];
        }
    }

    /**
     * TIER 1: Check if message is an exact price query (no ambiguity)
     */
    private function isExactPriceQuery(string $message): bool
    {
        $message = strtolower(trim($message));

        // Exact patterns only
        $patterns = [
            '/^(?:what\'?s? (?:the )?)?price (?:of )?([A-Z]{2,6})\??$/i',
            '/^([A-Z]{2,6}) price\??$/i',
            '/^price (?:of )?([A-Z]{2,6})\??$/i',
            '/^how much is ([A-Z]{2,6})\??$/i',
            '/^([A-Z]{2,6})\??$/i', // Just symbol name
        ];

        foreach ($patterns as $pattern) {
            if (preg_match($pattern, $message)) {
                return true;
            }
        }

        return false;
    }

    /**
     * TIER 2: Try to match common command patterns
     */
    private function tryQuickCommandMatch(string $message, ?BotSession $session): ?array
    {
        $message = trim($message);

        // Buy command: "buy 100 NABIL"
        if (preg_match('/^(buy|purchase)\s+(\d+)\s+([A-Z]{2,6})$/i', $message, $matches)) {
            return [
                'type' => 'trade',
                'action' => 'buy',
                'quantity' => (int)$matches[2],
                'symbol' => strtoupper($matches[3]),
                'pattern' => 'exact_buy',
            ];
        }

        // Sell command: "sell 50 ADBL"
        if (preg_match('/^sell\s+(\d+)\s+([A-Z]{2,6})$/i', $message, $matches)) {
            return [
                'type' => 'trade',
                'action' => 'sell',
                'quantity' => (int)$matches[1],
                'symbol' => strtoupper($matches[2]),
                'pattern' => 'exact_sell',
            ];
        }

        // Portfolio query: "show my portfolio", "portfolio", "my holdings"
        if (preg_match('/^(?:show (?:me )?(?:my )?)?(?:portfolio|holdings)$/i', $message)) {
            return [
                'type' => 'portfolio',
                'pattern' => 'exact_portfolio',
            ];
        }

        // Login/Logout
        if (preg_match('/^(login|logout)(?:\s+to\s+trading)?$/i', $message, $matches)) {
            return [
                'type' => 'session',
                'action' => strtolower($matches[1]),
                'pattern' => 'exact_session',
            ];
        }

        // Stop loss: "set stop loss at 1200 for NABIL"
        if (preg_match('/^set stop loss (?:at|for) ([\d.]+)%? (?:for|on) ([A-Z]{2,6})$/i', $message, $matches)) {
            return [
                'type' => 'stop_loss',
                'action' => 'set',
                'value' => (float)$matches[1],
                'symbol' => strtoupper($matches[2]),
                'pattern' => 'exact_stop_loss',
            ];
        }

        return null;
    }

    /**
     * TIER 2: Execute quick command with hint to AI
     */
    private function executeQuickCommand(array $quickCommand, string $originalMessage, User $user, ?BotSession $session): array
    {
        $userContext = $this->buildUserContext($user, $session);

        // Add command hint to help AI process faster
        $userContext['quick_command_hint'] = $quickCommand;

        $response = Http::timeout(30)->post("{$this->fastapiUrl}/chat", [
            'message' => $originalMessage,
            'session_id' => $session?->fastapi_session_id,
            'user_context' => $userContext,
            'command_hint' => $quickCommand, // Hint to AI about detected pattern
        ]);

        if ($response->successful()) {
            $data = $response->json();
            $this->logChatInteraction($user, $originalMessage, $data, $session);

            return [
                'success' => true,
                'response' => $data['response'] ?? 'No response from AI',
                'command' => $data['command'] ?? null,
                'executed' => $data['executed'] ?? false,
                'execution_result' => $data['execution_result'] ?? null,
                'validation' => $data['validation'] ?? null,
                'processing_tier' => 'tier2_quick_match',
            ];
        }

        return [
            'success' => false,
            'error' => $response->json()['detail'] ?? 'Command execution failed',
            'response' => 'Sorry, I encountered an error processing your command.',
        ];
    }

    /**
     * TIER 3: Full AI processing for complex queries
     */
    private function handleAICommand(string $message, User $user, ?BotSession $session): array
    {
        $userContext = $this->buildUserContext($user, $session);

        $response = Http::timeout(30)->post("{$this->fastapiUrl}/chat", [
            'message' => $message,
            'session_id' => $session?->fastapi_session_id,
            'user_context' => $userContext,
        ]);

        if ($response->successful()) {
            $data = $response->json();
            $this->logChatInteraction($user, $message, $data, $session);

            return [
                'success' => true,
                'response' => $data['response'] ?? 'No response from AI',
                'command' => $data['command'] ?? null,
                'executed' => $data['executed'] ?? false,
                'execution_result' => $data['execution_result'] ?? null,
                'validation' => $data['validation'] ?? null,
                'processing_tier' => 'tier3_full_ai',
            ];
        }

        return [
            'success' => false,
            'error' => $response->json()['detail'] ?? 'Chat processing failed',
            'response' => 'Sorry, I encountered an error processing your message.',
        ];
    }

    /**
     * TIER 1: Handle cached price query (ultra-fast)
     */
    private function handleCachedPriceQuery(string $symbol, User $user): array
    {
        try {
            $response = Http::timeout(5)->get("{$this->fastapiUrl}/price/{$symbol}");

            if ($response->successful()) {
                $result = $response->json();

                // FastAPI returns {success: true, data: {...}} format
                $priceData = $result['data'] ?? $result;

                if (isset($priceData['error'])) {
                    Log::info('Price not found in cache', ['symbol' => $symbol]);
                    return [
                        'success' => true,
                        'response' => "❌ **Price Not Found**\n\n" .
                            "I couldn't find price data for **{$symbol}**.\n\n" .
                            "💡 **Try these symbols:**\n" .
                            implode(', ', array_slice($priceData['available_symbols'] ?? [], 0, 10)),
                        'command' => [
                            'command_type' => 'price_not_found',
                            'symbol' => $symbol,
                        ],
                        'executed' => false,
                        'processing_tier' => 'tier1_cached',
                    ];
                }

                $price = $priceData['price'] ?? 'N/A';
                $change = $priceData['change'] ?? 'N/A';
                $volume = $priceData['volume'] ?? 'N/A';
                $lastUpdated = $priceData['last_updated'] ?? 'Unknown';
                $dataAge = $priceData['data_age_minutes'] ?? null;

                // Log if price is N/A to help debug
                if ($price === 'N/A') {
                    Log::warning('Price returned as N/A from FastAPI', [
                        'symbol' => $symbol,
                        'raw_data' => $priceData
                    ]);
                }

                $changeEmoji = 'N/A';
                if ($change !== 'N/A' && is_numeric($change)) {
                    $changeEmoji = $change > 0 ? '📈' : ($change < 0 ? '📉' : '➡️');
                }

                $ageText = $dataAge !== null ? "\n🕐 **Data Age**: " . round($dataAge, 1) . " minutes ago" : '';

                return [
                    'success' => true,
                    'response' => "{$changeEmoji} **{$symbol} Stock Price**\n\n" .
                        "💰 **Current Price**: Rs. {$price}\n" .
                        "📊 **Change**: {$change}\n" .
                        "📈 **Volume**: {$volume}\n\n" .
                        "⏰ **Last Updated**: {$lastUpdated}" . $ageText,
                    'command' => [
                        'command_type' => 'price',
                        'symbol' => $symbol,
                        'confidence' => 0.95,
                    ],
                    'executed' => true,
                    'processing_tier' => 'tier1_cached',
                ];
            }

            Log::warning('FastAPI price endpoint returned non-success', [
                'symbol' => $symbol,
                'status' => $response->status()
            ]);

            return [
                'success' => false,
                'error' => 'Failed to fetch price',
                'response' => "Sorry, I couldn't fetch the price for {$symbol}. Please try again.",
            ];
        } catch (\Exception $e) {
            Log::error('Cached price query failed', [
                'error' => $e->getMessage(),
                'symbol' => $symbol,
                'fastapi_url' => $this->fastapiUrl,
            ]);

            return [
                'success' => false,
                'error' => 'Connection failed: ' . $e->getMessage(),
                'response' => "Sorry, I'm having trouble fetching the price right now. Is FastAPI running?",
            ];
        }
    }

    /**
     * Parse a message without executing (for preview).
     */
    public function parseMessage(string $message, User $user, ?BotSession $session = null): array
    {
        try {
            $userContext = $this->buildUserContext($user, $session);

            $response = Http::timeout(15)->post("{$this->fastapiUrl}/chat/parse-only", [
                'message' => $message,
                'user_context' => $userContext,
            ]);

            if ($response->successful()) {
                return [
                    'success' => true,
                    'command' => $response->json()['command'],
                    'validation' => $response->json()['validation'],
                    'preview_message' => $response->json()['preview_message'],
                ];
            }

            return [
                'success' => false,
                'error' => $response->json()['detail'] ?? 'Parsing failed',
            ];
        } catch (\Exception $e) {
            Log::error('Message parsing failed', [
                'error' => $e->getMessage(),
                'user_id' => $user->id,
                'message' => $message,
            ]);

            return [
                'success' => false,
                'error' => 'Connection failed: ' . $e->getMessage(),
            ];
        }
    }

    /**
     * Execute a previously parsed command.
     */
    public function executeCommand(array $command, BotSession $session): array
    {
        try {
            // Use the main chat endpoint with a command execution message
            $message = $this->formatCommandAsMessage($command);

            $response = Http::timeout(60)->post("{$this->fastapiUrl}/chat/process", [
                'session_id' => $session->fastapi_session_id,
                'message' => $message,
            ]);

            if ($response->successful()) {
                $data = $response->json();
                $responseData = $data['data'] ?? [];

                // Update session activity
                $session->updateActivity();

                return [
                    'success' => true,
                    'response' => $this->generateResponseMessage(
                        $responseData['command'] ?? null,
                        $responseData['executed'] ?? false,
                        $responseData['execution_result'] ?? null
                    ),
                    'execution_result' => $responseData['execution_result'] ?? null,
                ];
            }

            return [
                'success' => false,
                'error' => $response->json()['detail'] ?? 'Command execution failed',
            ];
        } catch (\Exception $e) {
            Log::error('Command execution failed', [
                'error' => $e->getMessage(),
                'session_id' => $session->id,
                'command' => $command,
            ]);

            return [
                'success' => false,
                'error' => 'Connection failed: ' . $e->getMessage(),
            ];
        }
    }

    /**
     * Get help message.
     */
    public function getHelp(): array
    {
        try {
            $response = Http::timeout(10)->get("{$this->fastapiUrl}/chat/help");

            if ($response->successful()) {
                return [
                    'success' => true,
                    'help_message' => $response->json()['help_message'],
                ];
            }

            return [
                'success' => false,
                'error' => 'Failed to get help',
            ];
        } catch (\Exception $e) {
            return [
                'success' => false,
                'error' => 'Connection failed: ' . $e->getMessage(),
            ];
        }
    }

    /**
     * Build user context for AI processing.
     */
    private function buildUserContext(User $user, ?BotSession $session = null): array
    {
        $context = [
            'user_id' => $user->id,
            'user_name' => $user->name,
            'has_active_session' => $user->hasActiveBotSession(),
        ];

        if ($session) {
            $context['session'] = [
                'id' => $session->id,
                'is_logged_in' => $session->is_logged_in,
                'is_active' => $session->isActive(),
                'current_symbol' => $session->current_symbol,
                'tms_username' => $session->tms_username, // Now stored directly on bot_sessions
            ];

            // Add recent orders context
            $recentOrders = $session->tradeOrders()
                ->latest()
                ->limit(5)
                ->get(['symbol', 'action', 'quantity', 'status', 'created_at']);

            $context['recent_orders'] = $recentOrders->toArray();
        }

        // DEPRECATED: Trading accounts removed - credentials stored client-side only
        // $tradingAccounts = $user->tradingAccounts()
        //     ->where('is_active', true)
        //     ->get(['id', 'account_name', 'tms_username']);
        // $context['trading_accounts'] = $tradingAccounts->toArray();

        return $context;
    }

    /**
     * Log chat interaction for analytics and debugging.
     */
    private function logChatInteraction(User $user, string $message, array $response, ?BotSession $session = null): void
    {
        Log::info('Chat interaction', [
            'user_id' => $user->id,
            'session_id' => $session?->id,
            'message' => $message,
            'command_type' => $response['command']['command_type'] ?? null,
            'executed' => $response['executed'] ?? false,
            'confidence' => $response['command']['confidence'] ?? null,
            'timestamp' => now(),
        ]);
    }

    /**
     * Get suggested commands based on user context.
     */
    public function getSuggestedCommands(User $user, ?BotSession $session = null): array
    {
        $suggestions = [];

        if (!$session) {
            $suggestions[] = [
                'text' => 'Login to start trading',
                'command' => 'login to trading',
                'type' => 'session_control',
                'icon' => 'login',
            ];
            $suggestions[] = [
                'text' => 'Check NABIL price',
                'command' => 'what\'s the price of NABIL?',
                'type' => 'price_query',
                'icon' => 'chart',
            ];
            $suggestions[] = [
                'text' => 'Check ADBL price',
                'command' => 'what\'s the price of ADBL?',
                'type' => 'price_query',
                'icon' => 'chart',
            ];
        } elseif (!$session->is_logged_in) {
            $suggestions[] = [
                'text' => 'Login to TMS',
                'command' => 'login to trading',
                'type' => 'session_control',
                'icon' => 'login',
            ];
            $suggestions[] = [
                'text' => 'View market prices',
                'command' => 'show me top gainers',
                'type' => 'market_data',
                'icon' => 'trending-up',
            ];
        } else {
            // Get top gainers for suggestions
            $topGainers = $this->getTopMovers('gainers', 3);

            if (!empty($topGainers)) {
                foreach ($topGainers as $stock) {
                    $suggestions[] = [
                        'text' => "Buy {$stock['symbol']} - ₹{$stock['price']} ({$stock['change']}%)",
                        'command' => "buy 100 {$stock['symbol']}",
                        'type' => 'trade',
                        'icon' => 'trending-up',
                    ];
                }
            } else {
                // Fallback suggestions
                $suggestions[] = [
                    'text' => 'Buy 100 NABIL',
                    'command' => 'buy 100 NABIL',
                    'type' => 'trade',
                    'icon' => 'shopping-cart',
                ];
            }

            $suggestions[] = [
                'text' => 'Check prices',
                'command' => 'show me current prices',
                'type' => 'price_query',
                'icon' => 'chart',
            ];

            $suggestions[] = [
                'text' => 'My portfolio',
                'command' => 'show my portfolio',
                'type' => 'portfolio_query',
                'icon' => 'briefcase',
            ];

            $suggestions[] = [
                'text' => 'Set stop loss',
                'command' => 'set stop loss at 10% for NABIL',
                'type' => 'risk_management',
                'icon' => 'shield',
            ];

            $suggestions[] = [
                'text' => 'Market movers',
                'command' => 'show me top gainers and losers',
                'type' => 'market_data',
                'icon' => 'activity',
            ];
        }

        return $suggestions;
    }

    /**
     * Get top movers (gainers/losers) from FastAPI cache
     */
    private function getTopMovers(string $type = 'gainers', int $limit = 5): array
    {
        try {
            $response = Http::timeout(5)->get("{$this->fastapiUrl}/prices/all");

            if (!$response->successful()) {
                return [];
            }

            $data = $response->json();
            $prices = $data['data'] ?? [];

            if (empty($prices)) {
                return [];
            }

            // Filter and sort
            $filtered = collect($prices)->filter(function ($stock) {
                $change = $this->parseNumber($stock['change'] ?? 'N/A');
                return $change !== null && $change != 0;
            })->map(function ($stock) {
                return [
                    'symbol' => $stock['symbol'],
                    'price' => $this->parseNumber($stock['ltp'] ?? 'N/A'),
                    'change' => $this->parseNumber($stock['change'] ?? 'N/A'),
                ];
            })->filter(function ($stock) {
                return $stock['price'] !== null && $stock['change'] !== null;
            });

            // Sort by change percentage
            if ($type === 'gainers') {
                $sorted = $filtered->sortByDesc('change');
            } else {
                $sorted = $filtered->sortBy('change');
            }

            return $sorted->take($limit)->values()->toArray();
        } catch (\Exception $e) {
            Log::error('Failed to fetch top movers', ['error' => $e->getMessage()]);
            return [];
        }
    }

    /**
     * Parse number from string (handles comma-separated values)
     */
    private function parseNumber($value): ?float
    {
        if ($value === 'N/A' || $value === null || $value === '') {
            return null;
        }

        $cleaned = str_replace(',', '', $value);
        return is_numeric($cleaned) ? (float)$cleaned : null;
    }

    /**
     * Validate if a session is ready for trading commands.
     */
    public function validateSessionForTrading(BotSession $session): array
    {
        if (!$session->isActive()) {
            return [
                'valid' => false,
                'message' => 'Bot session is not active. Please start the session first.',
                'suggested_action' => 'start bot',
            ];
        }

        if (!$session->is_logged_in) {
            return [
                'valid' => false,
                'message' => 'Bot is not logged in to TMS. Please login first.',
                'suggested_action' => 'login to trading',
            ];
        }

        return [
            'valid' => true,
            'message' => 'Session is ready for trading commands.',
        ];
    }

    /**
     * Generate a user-friendly response message based on command execution.
     */
    private function generateResponseMessage(?array $command, bool $executed, ?array $executionResult): string
    {
        if (!$command) {
            return "I couldn't understand your message. Please try asking for help or be more specific about what you want to do.";
        }

        $commandType = $command['command_type'] ?? 'unknown';
        $confidence = $command['confidence'] ?? 0;

        // Low confidence responses
        if ($confidence < 0.7) {
            return "I'm not entirely sure what you meant. Could you please rephrase your request? For example, try 'buy 100 NABIL' or 'check price of ADBL'.";
        }

        // Generate response based on command type and execution status
        switch ($commandType) {
            case 'trade':
                $action = $command['action'] ?? 'trade';
                $symbol = $command['symbol'] ?? '';
                $quantity = $command['quantity'] ?? 0;

                if ($executed && $executionResult && ($executionResult['success'] ?? false)) {
                    return "✅ Successfully executed {$action} order for {$quantity} shares of {$symbol}.";
                } elseif ($executed) {
                    $error = $executionResult['error'] ?? 'Unknown error';
                    return "❌ Failed to execute {$action} order for {$symbol}: {$error}";
                } else {
                    return "📋 Parsed {$action} command for {$quantity} shares of {$symbol}. Ready to execute when you confirm.";
                }

            case 'price_query':
                $symbol = $command['symbol'] ?? '';
                if ($executed && $executionResult) {
                    $price = $executionResult['price'] ?? 'N/A';
                    return "📊 Current price of {$symbol}: Rs. {$price}";
                } else {
                    return "📊 Looking up price for {$symbol}...";
                }

            case 'session_control':
                $action = $command['action'] ?? '';
                if ($executed && $executionResult && ($executionResult['success'] ?? false)) {
                    return "✅ Successfully {$action}ed the trading session.";
                } elseif ($executed) {
                    $error = $executionResult['error'] ?? 'Unknown error';
                    return "❌ Failed to {$action} session: {$error}";
                } else {
                    return "🔄 Preparing to {$action} trading session...";
                }

            case 'portfolio':
                if ($executed && $executionResult) {
                    return "📈 Here's your portfolio summary.";
                } else {
                    return "📈 Retrieving portfolio information...";
                }

            default:
                return "🤖 I understood your request and I'm processing it now.";
        }
    }

    /**
     * Format a command array as a natural language message.
     */
    private function formatCommandAsMessage(array $command): string
    {
        $commandType = $command['command_type'] ?? 'unknown';

        switch ($commandType) {
            case 'trade':
                $action = $command['action'] ?? 'trade';
                $symbol = $command['symbol'] ?? '';
                $quantity = $command['quantity'] ?? 0;
                $price = $command['price'] ?? null;

                if ($price) {
                    return "{$action} {$quantity} {$symbol} at {$price}";
                } else {
                    return "{$action} {$quantity} {$symbol}";
                }

            case 'price_query':
                $symbol = $command['symbol'] ?? '';
                return "what is the price of {$symbol}";

            case 'session_control':
                $action = $command['action'] ?? '';
                return "{$action} bot";

            case 'portfolio':
                return "show my portfolio";

            default:
                return "execute command";
        }
    }

    /**
     * Check if the message is a simple price query.
     */
    private function isSimplePriceQuery(string $message): bool
    {
        $message = strtolower(trim($message));

        // Common price query patterns
        $patterns = [
            '/price of \w+/',
            '/what.*price.*\w+/',
            '/\w+ price/',
            '/price \w+/',
            '/check \w+/',
            '/\w+ stock price/',
            '/current price of \w+/',
            '/how much.*\w+/',
        ];

        foreach ($patterns as $pattern) {
            if (preg_match($pattern, $message)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Handle price query locally using database.
     */
    private function handlePriceQuery(string $message, User $user): array
    {
        try {
            // Extract symbol from message
            $symbol = $this->extractSymbolFromMessage($message);

            if (!$symbol) {
                return [
                    'success' => true,
                    'response' => "I couldn't identify which stock you're asking about. Please specify a valid stock symbol like 'price of NABIL' or 'ADBL price'.",
                    'command' => [
                        'command_type' => 'price_query',
                        'confidence' => 0.3,
                    ],
                    'executed' => false,
                ];
            }

            // Get price from database
            $price = \App\Models\MarketData::getLatestPrice($symbol);

            if ($price === null) {
                return [
                    'success' => true,
                    'response' => "📊 Sorry, I couldn't find the current price for {$symbol}. The stock might not be available in our database.",
                    'command' => [
                        'command_type' => 'price_query',
                        'symbol' => $symbol,
                        'confidence' => 0.9,
                    ],
                    'executed' => false,
                ];
            }

            // Log the interaction
            $this->logChatInteraction($user, $message, [
                'command_type' => 'price_query',
                'symbol' => $symbol,
                'price' => $price,
            ], null);

            return [
                'success' => true,
                'response' => "📊 Current price of {$symbol}: Rs. " . number_format($price, 2),
                'command' => [
                    'command_type' => 'price_query',
                    'symbol' => $symbol,
                    'confidence' => 0.95,
                ],
                'executed' => true,
                'execution_result' => [
                    'price' => $price,
                    'symbol' => $symbol,
                    'formatted_price' => 'Rs. ' . number_format($price, 2),
                    'success' => true,
                ],
            ];
        } catch (\Exception $e) {
            Log::error('Price query processing failed', [
                'error' => $e->getMessage(),
                'message' => $message,
                'user_id' => $user->id,
            ]);

            return [
                'success' => false,
                'error' => 'Failed to process price query: ' . $e->getMessage(),
                'response' => 'Sorry, I encountered an error while looking up the stock price. Please try again.',
            ];
        }
    }

    /**
     * Extract stock symbol from message.
     */
    private function extractSymbolFromMessage(string $message): ?string
    {
        $message = strtoupper(trim($message));

        // Common NEPSE stock symbols (add more as needed)
        $commonSymbols = [
            'NABIL',
            'ADBL',
            'EBL',
            'SBI',
            'SANIMA',
            'NIC',
            'SCB',
            'HBL',
            'KBL',
            'MBL',
            'PRVU',
            'GBIME',
            'CBL',
            'LBL',
            'NBL',
            'NIB',
            'SBL',
            'NICA',
            'BOKL',
            'MEGA',
            'HIDCL',
            'NHPC',
            'UPPER',
            'CHCL',
            'SHPC',
            'NRIC',
            'NICL',
            'NLICL',
            'SLICL',
            'UGICL',
            'LICN',
            'PICL',
            'IGI',
            'API',
            'NIFRA',
            'NLIC',
            'NLG',
            'NICLBSL'
        ];

        // Try to extract from common patterns first (more specific)
        $patterns = [
            '/(?:price of|check|what.*price.*|current price of|rate of|cost of)\s+([A-Z]{2,6})\b/i',
            '/\b([A-Z]{2,6})\s+(?:price|stock|share|rate|cost)\b/i',
            '/(?:how much.*|what.*)\s+([A-Z]{2,6})\b/i',
        ];

        foreach ($patterns as $pattern) {
            if (preg_match($pattern, $message, $matches)) {
                $symbol = strtoupper((string) $matches[1]);

                // Check if it's a common symbol or exists in database
                if (in_array($symbol, $commonSymbols)) {
                    return $symbol;
                }

                // Check database
                $exists = \App\Models\Stock::where('symbol', $symbol)->exists();
                if ($exists) {
                    return $symbol;
                }
            }
        }

        // Fallback: Look for any uppercase word that matches common symbols
        if (preg_match_all('/\b([A-Z]{2,6})\b/', $message, $matches)) {
            foreach ($matches[1] as $potentialSymbol) {
                if (in_array($potentialSymbol, $commonSymbols)) {
                    return $potentialSymbol;
                }
            }
        }

        return null;
    }

    /**
     * Check if the message is a confirmation command.
     */
    private function isConfirmationCommand(string $message): bool
    {
        $message = strtolower(trim($message));

        $confirmationWords = [
            'yes',
            'y',
            'confirm',
            'execute',
            'do it',
            'proceed',
            'go ahead',
            'ok',
            'okay',
            'sure',
            'confirm trade',
            'execute trade',
            'place order'
        ];

        foreach ($confirmationWords as $word) {
            if ($message === $word || strpos($message, $word) !== false) {
                return true;
            }
        }

        return false;
    }

    /**
     * Handle confirmation commands.
     */
    private function handleConfirmation(string $message, User $user, ?BotSession $session): array
    {
        if (!$session) {
            return [
                'success' => true,
                'response' => "⚠️ You need an active bot session to execute trades. Please create and start a session first.",
                'command' => [
                    'command_type' => 'confirmation',
                    'confidence' => 0.9,
                ],
                'executed' => false,
            ];
        }

        // Provide clear guidance on the trade confirmation workflow
        return [
            'success' => true,
            'response' => "🤖 **Trade Confirmation Guide**\n\n" .
                "📋 **How to Execute Trades:**\n" .
                "1. **Type your command**: \"buy 100 NABIL\" or \"sell 50 ADBL\"\n" .
                "2. **Review the details**: The bot will show trade preview\n" .
                "3. **Automatic execution**: If everything looks good, trade executes immediately\n\n" .
                "� **Example Commands:**\n" .
                "• `buy 100 NABIL` - Purchase 100 shares of NABIL\n" .
                "• `sell 200 ADBL` - Sell 200 shares of ADBL\n" .
                "• `check price NABIL` - Get current market price\n" .
                "• `portfolio status` - View your current holdings\n\n" .
                "⚡ **Quick Tip**: Make sure your bot session is logged in to TMS first! " .
                "Type `login status` to check your connection.",
            'command' => [
                'command_type' => 'help',
                'confidence' => 0.9,
            ],
            'executed' => true,
        ];
    }

    /**
     * OLD METHODS REMOVED - Now using improved 3-tier hybrid system:
     * TIER 1: isExactPriceQuery() + handleCachedPriceQuery() - Ultra-fast (50ms)
     * TIER 2: tryQuickCommandMatch() + executeQuickCommand() - Fast with AI hints (200ms)
     * TIER 3: handleAICommand() - Full AI processing (1000ms)
     */
}
