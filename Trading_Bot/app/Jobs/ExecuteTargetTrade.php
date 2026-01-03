<?php

namespace App\Jobs;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;

class ExecuteTargetTrade implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $timeout = 60;
    public int $tries = 3;
    public int $backoff = 10;

    /**
     * Create a new job instance.
     */
    public function __construct(
        public int $userId,
        public int $portfolioId,
        public int $stockId,
        public string $symbol,
        public string $action, // 'buy' or 'sell'
        public float $currentPrice,
        public float $targetPrice,
        public int $quantity,
        public ?int $sessionId = null
    ) {}

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        try {
            $user = User::find($this->userId);

            if (!$user) {
                Log::error('ExecuteTargetTrade: User not found', ['user_id' => $this->userId]);
                return;
            }

            // Get session if not provided
            if (!$this->sessionId) {
                $session = $user->botSessions()
                    ->where('status', 'active')
                    ->latest()
                    ->first();

                if (!$session) {
                    Log::warning('ExecuteTargetTrade: No active session', [
                        'user_id' => $this->userId,
                        'symbol' => $this->symbol
                    ]);
                    $this->sendNotificationOnly($user);
                    return;
                }

                $this->sessionId = $session->id;
            }

            // Execute trade via FastAPI
            $fastapiUrl = config('services.fastapi.url', 'http://127.0.0.1:8001');

            $response = Http::timeout(30)->post("{$fastapiUrl}/trading/execute-command", [
                'user_id' => $this->userId,
                'session_id' => $this->sessionId,
                'message' => "{$this->action} {$this->quantity} {$this->symbol}",
                'auto_execute' => true,
                'source' => 'portfolio_target_queue'
            ]);

            if ($response->successful()) {
                $result = $response->json();

                Log::info('✅ Target trade executed (queued)', [
                    'symbol' => $this->symbol,
                    'action' => $this->action,
                    'quantity' => $this->quantity,
                    'price' => $this->currentPrice,
                    'user_id' => $this->userId
                ]);

                // Disable watch after successful execution
                $watchField = $this->action === 'sell' ? 'watch_for_sell' : 'watch_for_buy';

                DB::table('portfolio_stocks')
                    ->where('portfolio_id', $this->portfolioId)
                    ->where('stock_id', $this->stockId)
                    ->update([
                        $watchField => false,
                        'updated_at' => now()
                    ]);

                // Send success notification
                $this->sendSuccessNotification($user);
            } else {
                Log::error('ExecuteTargetTrade: Failed to execute', [
                    'symbol' => $this->symbol,
                    'status' => $response->status(),
                    'response' => $response->body()
                ]);

                throw new \Exception("Trade execution failed: " . $response->body());
            }
        } catch (\Exception $e) {
            Log::error('ExecuteTargetTrade: Exception', [
                'symbol' => $this->symbol,
                'error' => $e->getMessage(),
                'attempt' => $this->attempts()
            ]);

            // Retry if not max attempts
            if ($this->attempts() < $this->tries) {
                throw $e; // Will trigger retry
            }
        }
    }

    /**
     * Send notification when no session available.
     */
    private function sendNotificationOnly(User $user): void
    {
        $fastapiUrl = config('services.fastapi.url', 'http://127.0.0.1:8001');

        try {
            Http::timeout(5)->post("{$fastapiUrl}/notifications/send", [
                'user_id' => $user->id,
                'type' => 'target_price_no_session',
                'data' => [
                    'symbol' => $this->symbol,
                    'action' => $this->action,
                    'target_price' => $this->targetPrice,
                    'current_price' => $this->currentPrice,
                    'message' => "Target {$this->action} price reached for {$this->symbol} but no active trading session found.",
                ]
            ]);
        } catch (\Exception $e) {
            Log::warning('Failed to send notification', ['error' => $e->getMessage()]);
        }
    }

    /**
     * Send success notification.
     */
    private function sendSuccessNotification(User $user): void
    {
        $fastapiUrl = config('services.fastapi.url', 'http://127.0.0.1:8001');

        try {
            Http::timeout(5)->post("{$fastapiUrl}/notifications/send", [
                'user_id' => $user->id,
                'type' => 'target_price_executed',
                'data' => [
                    'symbol' => $this->symbol,
                    'action' => $this->action,
                    'target_price' => $this->targetPrice,
                    'current_price' => $this->currentPrice,
                    'quantity' => $this->quantity,
                    'message' => "✅ Target {$this->action} order executed: {$this->quantity} {$this->symbol} @ Rs. {$this->currentPrice}",
                ]
            ]);
        } catch (\Exception $e) {
            Log::warning('Failed to send notification', ['error' => $e->getMessage()]);
        }
    }
}
