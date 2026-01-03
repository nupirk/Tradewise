<?php

namespace App\Services;

use App\Models\BotSession;
// DEPRECATED: use App\Models\TradingAccount; - No longer storing credentials server-side
use App\Models\TradeOrder;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class TradingBotService
{
    private string $fastapiUrl;

    public function __construct()
    {
        $this->fastapiUrl = config('services.fastapi.url', 'http://127.0.0.1:8001');
    }

    /**
     * Create a new FastAPI session for bot operations.
     * This creates a SEPARATE session from TMS login.
     */
    public function createFastApiSession(string $username, string $password): array
    {
        try {
            $response = Http::timeout(30)->post("{$this->fastapiUrl}/sessions", [
                'username' => $username,
                'password' => $password,
            ]);

            if ($response->successful()) {
                $data = $response->json();
                $sessionId = $data['session_id'] ?? null;

                if (!$sessionId) {
                    Log::error('FastAPI response missing session_id', ['response' => $data]);
                    return [
                        'success' => false,
                        'error' => 'FastAPI response missing session_id',
                    ];
                }

                return [
                    'success' => true,
                    'session_id' => $sessionId,
                    'message' => $data['message'] ?? 'Session created successfully',
                ];
            }

            return [
                'success' => false,
                'error' => $response->json()['detail'] ?? 'Failed to create session',
            ];
        } catch (\Exception $e) {
            Log::error('Failed to create FastAPI session', [
                'error' => $e->getMessage(),
                'username' => $username,
            ]);

            return [
                'success' => false,
                'error' => 'Connection failed: ' . $e->getMessage(),
            ];
        }
    }

    /**
     * DEPRECATED: Create a new bot session for a trading account.
     *
     * This method is no longer used. Bot sessions are now created directly via the controller
     * using TMS session IDs from the client. Credentials are stored client-side only.
     *
     * @deprecated Since Phase 2 - Server-side credential storage removed
     */
    /*
    public function createSession(TradingAccount $tradingAccount): array
    {
        try {
            $response = Http::timeout(30)->post("{$this->fastapiUrl}/sessions", [
                'username' => $tradingAccount->tms_username,
                'password' => $tradingAccount->getTmsPasswordAttribute(),
            ]);

            if ($response->successful()) {
                $data = $response->json();

                // FastAPI returns: {"success": true, "session_id": "...", "message": "...", "result": "..."}
                $sessionId = $data['session_id'] ?? null;

                if (!$sessionId) {
                    Log::error('FastAPI response missing session_id', ['response' => $data]);
                    return [
                        'success' => false,
                        'error' => 'FastAPI response missing session_id',
                    ];
                }

                // Create Laravel session record
                $botSession = BotSession::create([
                    'user_id' => $tradingAccount->user_id,
                    'trading_account_id' => $tradingAccount->id,
                    'fastapi_session_id' => $sessionId,
                    'status' => 'active', // Set to active since TMS login already happened
                    'is_logged_in' => true, // Mark as logged in
                ]);

                return [
                    'success' => true,
                    'session' => $botSession,
                    'fastapi_session_id' => $sessionId,
                ];
            }

            return [
                'success' => false,
                'error' => $response->json()['detail'] ?? 'Failed to create session',
            ];
        } catch (\Exception $e) {
            Log::error('Failed to create trading bot session', [
                'error' => $e->getMessage(),
                'trading_account_id' => $tradingAccount->id,
            ]);

            return [
                'success' => false,
                'error' => 'Connection failed: ' . $e->getMessage(),
            ];
        }
    }
    */

    /**
     * Get session status from FastAPI.
     */
    public function getSessionStatus(BotSession $session): array
    {
        try {
            $response = Http::timeout(10)->get("{$this->fastapiUrl}/sessions/{$session->fastapi_session_id}/status");

            if ($response->successful()) {
                $data = $response->json();

                // Update local session data
                $session->update([
                    'is_logged_in' => $data['is_logged_in'],
                    'last_activity' => $data['last_activity'],
                    'current_symbol' => $data['symbol'] ?? $session->current_symbol,
                ]);

                return [
                    'success' => true,
                    'data' => $data,
                ];
            }

            return [
                'success' => false,
                'error' => $response->json()['detail'] ?? 'Failed to get status',
            ];
        } catch (\Exception $e) {
            Log::error('Failed to get session status', [
                'error' => $e->getMessage(),
                'session_id' => $session->id,
            ]);

            return [
                'success' => false,
                'error' => 'Connection failed: ' . $e->getMessage(),
            ];
        }
    }

    /**
     * Control bot actions (login, logout, start, stop).
     */
    public function controlBot(BotSession $session, string $action): array
    {
        try {
            $response = Http::timeout(60)->post("{$this->fastapiUrl}/sessions/{$session->fastapi_session_id}/control", [
                'action' => $action,
            ]);

            if ($response->successful()) {
                $data = $response->json();

                // Update session status based on action
                switch ($action) {
                    case 'login':
                        $session->update(['status' => 'starting']);
                        // DEPRECATED: $session->tradingAccount->updateLoginAttempt();
                        break;
                    case 'logout':
                        $session->updateLoginStatus(false);
                        $session->stop();
                        break;
                    case 'start':
                        $session->activate();
                        break;
                    case 'stop':
                        $session->stop();
                        break;
                }

                return [
                    'success' => true,
                    'message' => $data['message'],
                ];
            }

            return [
                'success' => false,
                'error' => $response->json()['detail'] ?? 'Control action failed',
            ];
        } catch (\Exception $e) {
            Log::error('Failed to control bot', [
                'error' => $e->getMessage(),
                'session_id' => $session->id,
                'action' => $action,
            ]);

            $session->markAsError($e->getMessage());

            return [
                'success' => false,
                'error' => 'Connection failed: ' . $e->getMessage(),
            ];
        }
    }

    /**
     * Execute a trade order.
     */
    public function executeTrade(BotSession $session, string $action, string $symbol, int $quantity): array
    {
        try {
            // Create pending order record
            $tradeOrder = TradeOrder::create([
                'user_id' => $session->user_id,
                'bot_session_id' => $session->id,
                'symbol' => strtoupper($symbol),
                'action' => strtolower($action),
                'quantity' => $quantity,
                'status' => 'pending',
            ]);

            $response = Http::timeout(60)->post("{$this->fastapiUrl}/sessions/{$session->fastapi_session_id}/trade", [
                'action' => $action,
                'symbol' => $symbol,
                'quantity' => $quantity,
            ]);

            if ($response->successful()) {
                $data = $response->json();

                $tradeOrder->markAsExecuted($data);
                $session->updateActivity();

                return [
                    'success' => true,
                    'order' => $tradeOrder,
                    'message' => $data['message'],
                ];
            } else {
                $error = $response->json()['detail'] ?? 'Trade execution failed';
                $tradeOrder->markAsFailed($error);

                return [
                    'success' => false,
                    'error' => $error,
                    'order' => $tradeOrder,
                ];
            }
        } catch (\Exception $e) {
            Log::error('Failed to execute trade', [
                'error' => $e->getMessage(),
                'session_id' => $session->id,
                'action' => $action,
                'symbol' => $symbol,
                'quantity' => $quantity,
            ]);

            if (isset($tradeOrder)) {
                $tradeOrder->markAsFailed($e->getMessage());
            }

            return [
                'success' => false,
                'error' => 'Connection failed: ' . $e->getMessage(),
            ];
        }
    }

    /**
     * Trigger data scraping.
     */
    public function scrapeData(BotSession $session): array
    {
        try {
            $response = Http::timeout(120)->post("{$this->fastapiUrl}/sessions/{$session->fastapi_session_id}/scrape");

            if ($response->successful()) {
                $data = $response->json();
                $session->updateActivity();

                return [
                    'success' => true,
                    'message' => $data['message'],
                ];
            }

            return [
                'success' => false,
                'error' => $response->json()['detail'] ?? 'Scraping failed',
            ];
        } catch (\Exception $e) {
            Log::error('Failed to scrape data', [
                'error' => $e->getMessage(),
                'session_id' => $session->id,
            ]);

            return [
                'success' => false,
                'error' => 'Connection failed: ' . $e->getMessage(),
            ];
        }
    }

    /**
     * Get stock price.
     */
    public function getStockPrice(BotSession $session, string $symbol): array
    {
        try {
            $response = Http::timeout(30)->get("{$this->fastapiUrl}/sessions/{$session->fastapi_session_id}/price/{$symbol}");

            if ($response->successful()) {
                $data = $response->json();
                $session->updateActivity();

                return [
                    'success' => true,
                    'data' => $data,
                ];
            }

            return [
                'success' => false,
                'error' => $response->json()['detail'] ?? 'Failed to get price',
            ];
        } catch (\Exception $e) {
            Log::error('Failed to get stock price', [
                'error' => $e->getMessage(),
                'session_id' => $session->id,
                'symbol' => $symbol,
            ]);

            return [
                'success' => false,
                'error' => 'Connection failed: ' . $e->getMessage(),
            ];
        }
    }

    /**
     * Delete a session.
     */
    public function deleteSession(BotSession $session): array
    {
        try {
            $response = Http::timeout(30)->delete("{$this->fastapiUrl}/sessions/{$session->fastapi_session_id}");

            // Always delete the local session record, even if FastAPI call fails
            $session->delete();

            if ($response->successful()) {
                return [
                    'success' => true,
                    'message' => 'Session deleted successfully',
                ];
            }

            return [
                'success' => true, // Still success since local deletion worked
                'message' => 'Session deleted locally (FastAPI cleanup may have failed)',
            ];
        } catch (\Exception $e) {
            Log::error('Failed to delete session', [
                'error' => $e->getMessage(),
                'session_id' => $session->id,
            ]);

            // Still delete locally
            $session->delete();

            return [
                'success' => true,
                'message' => 'Session deleted locally',
            ];
        }
    }

    /**
     * List all active sessions from FastAPI.
     */
    public function listAllSessions(): array
    {
        try {
            $response = Http::timeout(10)->get("{$this->fastapiUrl}/sessions/list");

            if ($response->successful()) {
                return [
                    'success' => true,
                    'data' => $response->json(),
                ];
            }

            return [
                'success' => false,
                'error' => $response->json()['detail'] ?? 'Failed to list sessions',
            ];
        } catch (\Exception $e) {
            Log::error('Failed to list sessions', [
                'error' => $e->getMessage(),
            ]);

            return [
                'success' => false,
                'error' => 'Connection failed: ' . $e->getMessage(),
            ];
        }
    }

    /**
     * Check if FastAPI service is running.
     */
    public function isServiceRunning(): bool
    {
        try {
            $response = Http::timeout(5)->get($this->fastapiUrl);
            return $response->successful();
        } catch (\Exception $e) {
            return false;
        }
    }
}
