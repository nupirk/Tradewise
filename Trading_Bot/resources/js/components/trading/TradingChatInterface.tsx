import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { apiService } from '@/lib/api-service';
import {
    AlertCircle,
    Bot,
    CheckCircle,
    HelpCircle,
    Lightbulb,
    Loader2,
    MessageSquare,
    Send,
    User,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface ChatMessage {
    id: string;
    type: 'user' | 'bot' | 'system';
    content: string;
    timestamp: Date;
    command?: any;
    executed?: boolean;
    execution_result?: any;
}

interface TradingChatInterfaceProps {
    activeSessionId?: string;
    className?: string;
}

export default function TradingChatInterface({
    activeSessionId,
    className = '',
}: TradingChatInterfaceProps) {
    const [messages, setMessages] = useState<ChatMessage[]>([
        {
            id: '1',
            type: 'bot',
            content:
                '👋 Hi! I\'m your AI trading assistant. You can ask me to buy/sell stocks, check prices, manage your portfolio, and more. Try saying something like "buy 100 NABIL" or "what\'s the price of ADBL?"',
            timestamp: new Date(),
        },
    ]);
    const [inputMessage, setInputMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [suggestions, setSuggestions] = useState<any[]>([]);
    const [quickActions, setQuickActions] = useState<any[]>([]);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    useEffect(() => {
        loadSuggestionsAndActions();
    }, [activeSessionId]);

    const loadSuggestionsAndActions = async () => {
        try {
            // Load suggestions
            const suggestionsData = await apiService.get(
                `/api/trading/chat/suggestions?session_id=${activeSessionId || ''}`,
            );
            setSuggestions(suggestionsData.suggestions || []);

            // Load quick actions
            const actionsData = await apiService.get(
                `/api/trading/chat/quick-actions?session_id=${activeSessionId || ''}`,
            );
            setQuickActions(actionsData.actions || []);
        } catch (error) {
            console.error('Failed to load suggestions and actions:', error);
        }
    };

    const sendMessage = async (message: string, execute: boolean = true) => {
        if (!message.trim()) return;

        const userMessage: ChatMessage = {
            id: Date.now().toString(),
            type: 'user',
            content: message.trim(),
            timestamp: new Date(),
        };

        setMessages((prev) => [...prev, userMessage]);
        setInputMessage('');
        setIsLoading(true);

        try {
            const data = await apiService.post('/api/trading/chat/process', {
                message: message.trim(),
                session_id: activeSessionId,
                execute,
            });

            if (data.success) {
                const botMessage: ChatMessage = {
                    id: (Date.now() + 1).toString(),
                    type: 'bot',
                    content: data.response,
                    timestamp: new Date(),
                    command: data.command,
                    executed: data.executed,
                    execution_result: data.execution_result,
                };

                setMessages((prev) => [...prev, botMessage]);

                // Reload suggestions after successful command
                if (data.executed) {
                    setTimeout(() => {
                        loadSuggestionsAndActions();
                    }, 1000);
                }
            } else {
                const errorMessage: ChatMessage = {
                    id: (Date.now() + 1).toString(),
                    type: 'system',
                    content: `❌ Error: ${data.error || 'Something went wrong'}`,
                    timestamp: new Date(),
                };

                setMessages((prev) => [...prev, errorMessage]);
            }
        } catch (error) {
            const errorMessage: ChatMessage = {
                id: (Date.now() + 1).toString(),
                type: 'system',
                content: '❌ Failed to send message. Please try again.',
                timestamp: new Date(),
            };

            setMessages((prev) => [...prev, errorMessage]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSuggestionClick = (suggestion: any) => {
        sendMessage(suggestion.command);
    };

    const handleQuickActionClick = (action: any) => {
        if (action.command) {
            sendMessage(action.command);
        } else if (action.action === 'create_session') {
            // Handle session creation
            window.location.href = '/trading/bot-management';
        }
    };

    const showHelp = async () => {
        try {
            const data = await apiService.get('/api/trading/chat/help');

            if (data.success) {
                const helpMessage: ChatMessage = {
                    id: Date.now().toString(),
                    type: 'bot',
                    content: data.help_message,
                    timestamp: new Date(),
                };

                setMessages((prev) => [...prev, helpMessage]);
            }
        } catch (error) {
            console.error('Failed to get help:', error);
        }
    };

    const getMessageIcon = (message: ChatMessage) => {
        switch (message.type) {
            case 'user':
                return <User className="h-4 w-4" />;
            case 'bot':
                return <Bot className="h-4 w-4" />;
            case 'system':
                return <AlertCircle className="h-4 w-4" />;
            default:
                return <MessageSquare className="h-4 w-4" />;
        }
    };

    const getMessageStyle = (message: ChatMessage) => {
        switch (message.type) {
            case 'user':
                return 'bg-blue-500 text-white ml-auto';
            case 'bot':
                return 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100';
            case 'system':
                return 'bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200 mx-auto';
            default:
                return 'bg-gray-100 dark:bg-gray-800';
        }
    };

    return (
        <div className={`flex h-full flex-col ${className}`}>
            {/* Chat Header */}
            <div className="flex items-center justify-between border-b p-4">
                <div className="flex items-center space-x-2">
                    <Bot className="h-6 w-6 text-blue-500" />
                    <h3 className="text-lg font-semibold">
                        AI Trading Assistant
                    </h3>
                    {activeSessionId && (
                        <Badge variant="outline" className="text-xs">
                            Session: {activeSessionId.slice(-8)}
                        </Badge>
                    )}
                </div>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={showHelp}
                    className="flex items-center space-x-1"
                >
                    <HelpCircle className="h-4 w-4" />
                    <span>Help</span>
                </Button>
            </div>

            {/* Quick Actions */}
            {quickActions.length > 0 && (
                <div className="border-b bg-gray-50 p-4 dark:bg-gray-900">
                    <p className="mb-2 text-sm text-gray-600 dark:text-gray-400">
                        Quick Actions:
                    </p>
                    <div className="flex flex-wrap gap-2">
                        {quickActions.map((action, index) => (
                            <Button
                                key={index}
                                variant={
                                    action.type === 'primary'
                                        ? 'default'
                                        : 'outline'
                                }
                                size="sm"
                                onClick={() => handleQuickActionClick(action)}
                                className="text-xs"
                            >
                                {action.label}
                            </Button>
                        ))}
                    </div>
                </div>
            )}

            {/* Messages */}
            <div className="flex-1 space-y-4 overflow-y-auto p-4">
                {messages.map((message) => (
                    <div
                        key={message.id}
                        className={`flex items-start space-x-2 ${
                            message.type === 'user'
                                ? 'flex-row-reverse space-x-reverse'
                                : ''
                        }`}
                    >
                        <div
                            className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${
                                message.type === 'user'
                                    ? 'bg-blue-500 text-white'
                                    : 'bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-400'
                            }`}
                        >
                            {getMessageIcon(message)}
                        </div>

                        <div
                            className={`max-w-xs rounded-lg p-3 lg:max-w-md ${getMessageStyle(message)}`}
                        >
                            <div className="text-sm whitespace-pre-wrap">
                                {message.content}
                            </div>

                            {message.command && (
                                <div className="bg-opacity-10 mt-2 rounded bg-black p-2 text-xs">
                                    <div className="flex items-center space-x-1">
                                        {message.executed ? (
                                            <CheckCircle className="h-3 w-3 text-green-500" />
                                        ) : (
                                            <AlertCircle className="h-3 w-3 text-yellow-500" />
                                        )}
                                        <span className="font-mono">
                                            Command:{' '}
                                            {message.command.command_type}
                                        </span>
                                    </div>
                                    {message.command.confidence && (
                                        <div className="text-xs opacity-75">
                                            Confidence:{' '}
                                            {(
                                                message.command.confidence * 100
                                            ).toFixed(1)}
                                            %
                                        </div>
                                    )}
                                </div>
                            )}

                            <div className="mt-1 text-xs opacity-50">
                                {message.timestamp.toLocaleTimeString()}
                            </div>
                        </div>
                    </div>
                ))}

                {isLoading && (
                    <div className="flex items-center space-x-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-200 dark:bg-gray-700">
                            <Bot className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                        </div>
                        <div className="rounded-lg bg-gray-100 p-3 dark:bg-gray-800">
                            <div className="flex items-center space-x-2">
                                <Loader2 className="h-4 w-4 animate-spin" />
                                <span className="text-sm">Processing...</span>
                            </div>
                        </div>
                    </div>
                )}

                <div ref={messagesEndRef} />
            </div>

            {/* Suggestions */}
            {suggestions.length > 0 && (
                <div className="border-t bg-gray-50 p-4 dark:bg-gray-900">
                    <div className="mb-2 flex items-center space-x-1">
                        <Lightbulb className="h-4 w-4 text-yellow-500" />
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                            Suggestions:
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {suggestions.slice(0, 3).map((suggestion, index) => (
                            <Button
                                key={index}
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                    handleSuggestionClick(suggestion)
                                }
                                className="border bg-white text-xs dark:bg-gray-800"
                            >
                                {suggestion.text}
                            </Button>
                        ))}
                    </div>
                </div>
            )}

            {/* Input */}
            <div className="border-t p-4">
                <div className="flex space-x-2">
                    <Input
                        ref={inputRef}
                        value={inputMessage}
                        onChange={(e) => setInputMessage(e.target.value)}
                        placeholder={
                            activeSessionId
                                ? "Type your trading command (e.g., 'buy 100 NABIL', 'price of ADBL')"
                                : 'Select an active session to start trading'
                        }
                        disabled={isLoading || !activeSessionId}
                        onKeyPress={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                sendMessage(inputMessage);
                            }
                        }}
                        className="flex-1"
                    />
                    <Button
                        onClick={() => sendMessage(inputMessage)}
                        disabled={
                            isLoading ||
                            !inputMessage.trim() ||
                            !activeSessionId
                        }
                        size="sm"
                    >
                        {isLoading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <Send className="h-4 w-4" />
                        )}
                    </Button>
                </div>

                {!activeSessionId && (
                    <p className="mt-2 text-xs text-gray-500">
                        Create and select an active bot session to start trading
                        with AI commands.
                    </p>
                )}
            </div>
        </div>
    );
}
