<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BotSession;
use App\Services\TradingChatService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class TradingChatController extends Controller
{
    use AuthorizesRequests;

    private TradingChatService $chatService;

    public function __construct(TradingChatService $chatService)
    {
        $this->chatService = $chatService;
    }

    /**
     * Process a chat message.
     */
    public function processMessage(Request $request): JsonResponse
    {
        $request->validate([
            'message' => 'required|string|max:1000',
            'session_id' => 'nullable|exists:bot_sessions,id',
            'execute' => 'boolean',
        ]);

        $user = Auth::user();
        $session = null;

        if ($request->session_id) {
            $session = BotSession::where('id', $request->session_id)
                ->where('user_id', $user->id)
                ->first();

            if (!$session) {
                return response()->json([
                    'success' => false,
                    'error' => 'Session not found or not accessible',
                ], 404);
            }
        }

        $execute = $request->boolean('execute', true);

        if ($execute) {
            $result = $this->chatService->processMessage(
                $request->message,
                $user,
                $session
            );
        } else {
            $result = $this->chatService->parseMessage(
                $request->message,
                $user,
                $session
            );
        }

        return response()->json($result);
    }

    /**
     * Parse a message without executing (preview mode).
     */
    public function parseMessage(Request $request): JsonResponse
    {
        $request->validate([
            'message' => 'required|string|max:1000',
            'session_id' => 'nullable|exists:bot_sessions,id',
        ]);

        $user = Auth::user();
        $session = null;

        if ($request->session_id) {
            $session = BotSession::where('id', $request->session_id)
                ->where('user_id', $user->id)
                ->first();
        }

        $result = $this->chatService->parseMessage(
            $request->message,
            $user,
            $session
        );

        return response()->json($result);
    }

    /**
     * Execute a previously parsed command.
     */
    public function executeCommand(Request $request): JsonResponse
    {
        $request->validate([
            'command' => 'required|array',
            'session_id' => 'required|exists:bot_sessions,id',
        ]);

        $session = BotSession::where('id', $request->session_id)
            ->where('user_id', Auth::id())
            ->firstOrFail();

        $result = $this->chatService->executeCommand(
            $request->command,
            $session
        );

        return response()->json($result);
    }

    /**
     * Get help message and available commands.
     */
    public function getHelp(): JsonResponse
    {
        $result = $this->chatService->getHelp();
        return response()->json($result);
    }

    /**
     * Get suggested commands based on user context.
     */
    public function getSuggestions(Request $request): JsonResponse
    {
        $request->validate([
            'session_id' => 'nullable|exists:bot_sessions,id',
        ]);

        $user = Auth::user();
        $session = null;

        if ($request->session_id) {
            $session = BotSession::where('id', $request->session_id)
                ->where('user_id', $user->id)
                ->first();
        }

        $suggestions = $this->chatService->getSuggestedCommands($user, $session);

        return response()->json([
            'success' => true,
            'suggestions' => $suggestions,
        ]);
    }

    /**
     * Validate session for trading commands.
     */
    public function validateSession(BotSession $session): JsonResponse
    {
        $this->authorize('view', $session);

        $validation = $this->chatService->validateSessionForTrading($session);

        return response()->json([
            'success' => true,
            'validation' => $validation,
        ]);
    }

    /**
     * Get chat conversation history (if implemented).
     */
    public function getChatHistory(Request $request): JsonResponse
    {
        $request->validate([
            'session_id' => 'nullable|exists:bot_sessions,id',
            'limit' => 'integer|min:1|max:100',
        ]);

        // This would require a chat_messages table to store conversation history
        // For now, return empty array
        return response()->json([
            'success' => true,
            'messages' => [],
            'message' => 'Chat history not implemented yet',
        ]);
    }

    /**
     * Get quick action buttons based on current context.
     */
    public function getQuickActions(Request $request): JsonResponse
    {
        $request->validate([
            'session_id' => 'nullable|exists:bot_sessions,id',
        ]);

        $user = Auth::user();
        $session = null;

        if ($request->session_id) {
            $session = BotSession::where('id', $request->session_id)
                ->where('user_id', $user->id)
                ->first();
        }

        $actions = [];

        if (!$session) {
            $actions[] = [
                'label' => 'Create Session',
                'action' => 'create_session',
                'type' => 'primary',
            ];
        } elseif (!$session->is_logged_in) {
            $actions[] = [
                'label' => 'Login',
                'command' => 'login to trading',
                'type' => 'primary',
            ];
        } else {
            $actions = [
                [
                    'label' => '📊 Top Gainers',
                    'command' => 'show me top gainers',
                    'type' => 'success',
                    'description' => 'View best performing stocks',
                ],
                [
                    'label' => '💰 Check Price',
                    'command' => 'what\'s the price of NABIL?',
                    'type' => 'info',
                    'description' => 'Quick price check',
                ],
                [
                    'label' => '🎯 Buy Stock',
                    'command' => 'buy 100 NABIL',
                    'type' => 'primary',
                    'description' => 'Place buy order',
                ],
                [
                    'label' => '📉 Top Losers',
                    'command' => 'show me top losers',
                    'type' => 'warning',
                    'description' => 'View declining stocks',
                ],
                [
                    'label' => '💼 Portfolio',
                    'command' => 'show my portfolio',
                    'type' => 'secondary',
                    'description' => 'View holdings',
                ],
                [
                    'label' => '🛡️ Stop Loss',
                    'command' => 'show my stop losses',
                    'type' => 'info',
                    'description' => 'Manage risk',
                ],
            ];
        }

        return response()->json([
            'success' => true,
            'actions' => $actions,
        ]);
    }

    /**
     * Process multiple commands at once (batch processing).
     */
    public function processBatch(Request $request): JsonResponse
    {
        $request->validate([
            'commands' => 'required|array|max:5',
            'commands.*' => 'string|max:1000',
            'session_id' => 'nullable|exists:bot_sessions,id',
        ]);

        $user = Auth::user();
        $session = null;

        if ($request->session_id) {
            $session = BotSession::where('id', $request->session_id)
                ->where('user_id', $user->id)
                ->first();

            if (!$session) {
                return response()->json([
                    'success' => false,
                    'error' => 'Session not found or not accessible',
                ], 404);
            }
        }

        $results = [];

        foreach ($request->commands as $index => $message) {
            $result = $this->chatService->processMessage(
                $message,
                $user,
                $session
            );

            $results[] = [
                'index' => $index,
                'message' => $message,
                'result' => $result,
            ];

            // Stop processing if there's an error
            if (!$result['success']) {
                break;
            }
        }

        return response()->json([
            'success' => true,
            'results' => $results,
            'total_processed' => count($results),
        ]);
    }
}
