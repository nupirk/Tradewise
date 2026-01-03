import TradingChatInterface from '@/components/trading/TradingChatInterface';
import TradingLayout from '@/layouts/trading-layout';
import { apiService } from '@/lib/api-service';
import { useEffect, useState } from 'react';

interface ChatProps {
    activeSessions?: any[];
}

export default function Chat({ activeSessions }: ChatProps) {
    const [selectedSessionId, setSelectedSessionId] = useState<
        string | undefined
    >();
    const [sessions, setSessions] = useState<any[]>([]);

    useEffect(() => {
        // Load user's active sessions
        loadSessions();
    }, []);

    const loadSessions = async () => {
        try {
            const data = await apiService.get('/api/trading/sessions');
            setSessions(data.sessions || []);

            // Auto-select first active session
            const activeSession = data.sessions?.find(
                (s: any) => s.status === 'active',
            );
            if (activeSession) {
                setSelectedSessionId(activeSession.id.toString());
            }
        } catch (error) {
            console.error('Failed to load sessions:', error);
        }
    };

    return (
        <TradingLayout title="AI Trading Chat - TradeWise">
            <div className="flex h-full">
                {/* Session Selector Sidebar */}
                <div className="w-64 border-r bg-gray-50 p-4 dark:bg-gray-900">
                    <h3 className="mb-4 text-lg font-semibold">Bot Sessions</h3>

                    {sessions.length === 0 ? (
                        <div className="text-center text-gray-500">
                            <p className="mb-4">No active sessions</p>
                            <a
                                href="/trading/bot-management"
                                className="text-blue-600 underline hover:text-blue-800"
                            >
                                Create a session
                            </a>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {sessions.map((session) => (
                                <div
                                    key={session.id}
                                    onClick={() =>
                                        setSelectedSessionId(
                                            session.id.toString(),
                                        )
                                    }
                                    className={`cursor-pointer rounded-lg p-3 transition-colors ${
                                        selectedSessionId ===
                                        session.id.toString()
                                            ? 'border-2 border-blue-300 bg-blue-100'
                                            : 'border border-gray-200 bg-white hover:bg-gray-50 dark:bg-gray-800'
                                    }`}
                                >
                                    <div className="text-sm font-medium">
                                        Session #{session.id}
                                    </div>
                                    <div className="text-xs text-gray-500">
                                        {session.trading_account
                                            ?.account_name || 'Unnamed'}
                                    </div>
                                    <div
                                        className={`text-xs font-medium ${
                                            session.status === 'active'
                                                ? 'text-green-600'
                                                : 'text-gray-500'
                                        }`}
                                    >
                                        {session.status.toUpperCase()}
                                        {session.is_logged_in && ' • Logged In'}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    <button
                        onClick={loadSessions}
                        className="mt-4 w-full rounded-lg bg-blue-600 px-3 py-2 text-sm text-white transition-colors hover:bg-blue-700"
                    >
                        Refresh Sessions
                    </button>
                </div>

                {/* Chat Interface */}
                <div className="flex-1">
                    <TradingChatInterface
                        activeSessionId={selectedSessionId}
                        className="h-full"
                    />
                </div>
            </div>
        </TradingLayout>
    );
}
