import { cn } from '@/lib/utils';
import { useState } from 'react';

interface Message {
    id: string;
    content: string;
    sender: 'user' | 'ai';
    timestamp: Date;
}

interface ChatMessageProps {
    message: Message;
    className?: string;
}

export function ChatMessage({ message, className }: ChatMessageProps) {
    const isUser = message.sender === 'user';

    return (
        <div
            className={cn(
                'flex items-start gap-4',
                isUser ? 'justify-end' : '',
                className,
            )}
        >
            {!isUser && (
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-blue-600">
                    <span className="material-symbols-outlined text-lg text-white">
                        smart_toy
                    </span>
                </div>
            )}

            {isUser && (
                <div className="order-2 flex size-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-gray-400 to-gray-600">
                    <span className="material-symbols-outlined text-lg text-white">
                        person
                    </span>
                </div>
            )}

            <div
                className={cn(
                    'max-w-2xl rounded-lg p-4',
                    isUser
                        ? 'rounded-br-none bg-blue-600 text-white'
                        : 'rounded-tl-none bg-white text-gray-800 dark:bg-gray-800 dark:text-gray-200',
                )}
            >
                <p>{message.content}</p>
            </div>
        </div>
    );
}

interface ChatHeaderProps {
    className?: string;
}

export function ChatHeader({ className }: ChatHeaderProps) {
    return (
        <header
            className={cn(
                'bg-background-light dark:bg-background-dark flex items-center justify-between border-b border-gray-200 p-4 dark:border-gray-800',
                className,
            )}
        >
            <div className="flex items-center gap-4">
                <span className="material-symbols-outlined text-3xl text-blue-600">
                    smart_toy
                </span>
                <div>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                        AI Assistant
                    </h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        Online
                    </p>
                </div>
            </div>
            <div className="flex items-center gap-2">
                <button className="rounded-lg p-2 transition-colors hover:bg-gray-200 dark:hover:bg-gray-800">
                    <span className="material-symbols-outlined">more_vert</span>
                </button>
            </div>
        </header>
    );
}

interface ChatInputProps {
    onSendMessage: (message: string) => void;
    className?: string;
}

export function ChatInput({ onSendMessage, className }: ChatInputProps) {
    const [message, setMessage] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (message.trim()) {
            onSendMessage(message.trim());
            setMessage('');
        }
    };

    return (
        <div
            className={cn(
                'bg-background-light/80 dark:bg-background-dark/80 border-t border-gray-200 p-4 backdrop-blur-sm dark:border-gray-800',
                className,
            )}
        >
            <div className="mx-auto max-w-4xl">
                <form onSubmit={handleSubmit} className="relative">
                    <input
                        type="text"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        className="form-input w-full rounded-lg border-transparent bg-gray-200 py-3 pr-12 pl-4 placeholder-gray-400 focus:border-blue-600 focus:ring-blue-600 dark:bg-gray-800 dark:placeholder-gray-500"
                        placeholder="Type your message..."
                    />
                    <button
                        type="submit"
                        className="absolute inset-y-0 right-0 flex items-center justify-center px-4 text-blue-600 transition-colors hover:text-blue-700"
                    >
                        <span className="material-symbols-outlined">send</span>
                    </button>
                </form>
            </div>
        </div>
    );
}

interface ChatMessagesProps {
    messages: Message[];
    className?: string;
}

export function ChatMessages({ messages, className }: ChatMessagesProps) {
    return (
        <div className={cn('flex-1 space-y-8 overflow-y-auto p-8', className)}>
            {messages.map((message) => (
                <ChatMessage key={message.id} message={message} />
            ))}
        </div>
    );
}
