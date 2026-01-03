import { cn } from '@/lib/utils';
import { ReactNode } from 'react';

interface StatCardProps {
    title: string;
    value: string;
    change?: string;
    trend?: 'up' | 'down' | 'neutral';
    className?: string;
}

export function StatCard({
    title,
    value,
    change,
    trend = 'neutral',
    className,
}: StatCardProps) {
    const getTrendColor = () => {
        switch (trend) {
            case 'up':
                return 'text-green-500';
            case 'down':
                return 'text-red-500';
            default:
                return 'text-gray-500 dark:text-gray-400';
        }
    };

    return (
        <div
            className={cn(
                'rounded-lg bg-gray-100 p-6 dark:bg-gray-900/50',
                className,
            )}
        >
            <p className="text-sm text-gray-500 dark:text-gray-400">{title}</p>
            <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                {value}
            </p>
            {change && (
                <p className={cn('mt-1 text-sm', getTrendColor())}>{change}</p>
            )}
        </div>
    );
}

interface ChartCardProps {
    title: string;
    value: string;
    change: string;
    trend: 'up' | 'down';
    children: ReactNode;
    className?: string;
}

export function ChartCard({
    title,
    value,
    change,
    trend,
    children,
    className,
}: ChartCardProps) {
    return (
        <div
            className={cn(
                'rounded-lg bg-gray-100 p-6 dark:bg-gray-900/50',
                className,
            )}
        >
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        {title}
                    </p>
                    <p className="mt-1 text-3xl font-bold text-gray-900 dark:text-white">
                        {value}
                    </p>
                </div>
                <div
                    className={cn(
                        'text-sm',
                        trend === 'up' ? 'text-green-500' : 'text-red-500',
                    )}
                >
                    <span className="font-medium">Today</span>
                    <span> {change}</span>
                </div>
            </div>
            <div className="mt-4 h-48">{children}</div>
        </div>
    );
}

export function LineChart() {
    return (
        <svg
            fill="none"
            height="100%"
            preserveAspectRatio="none"
            viewBox="0 0 472 150"
            width="100%"
            xmlns="http://www.w3.org/2000/svg"
        >
            <defs>
                <linearGradient
                    id="chartGradient"
                    x1="0"
                    x2="0"
                    y1="0"
                    y2="100%"
                >
                    <stop offset="0%" stopColor="#137fec" stopOpacity="0.3" />
                    <stop offset="100%" stopColor="#137fec" stopOpacity="0" />
                </linearGradient>
            </defs>
            <path
                d="M0 109C18.1538 109 18.1538 21 36.3077 21C54.4615 21 54.4615 41 72.6154 41C90.7692 41 90.7692 93 108.923 93C127.077 93 127.077 33 145.231 33C163.385 33 163.385 101 181.538 101C199.692 101 199.692 61 217.846 61C236 61 236 45 254.154 45C272.308 45 272.308 121 290.462 121C308.615 121 308.615 149 326.769 149C344.923 149 344.923 1 363.077 1C381.231 1 381.231 81 399.385 81C417.538 81 417.538 129 435.692 129C453.846 129 453.846 25 472 25"
                fill="url(#chartGradient)"
                stroke="#137fec"
                strokeWidth="2"
            />
        </svg>
    );
}

export function BarChart() {
    const bars = [
        { height: 40, color: 'bg-primary/40' },
        { height: 30, color: 'bg-red-500/40' },
        { height: 30, color: 'bg-primary/40' },
        { height: 10, color: 'bg-red-500/40' },
        { height: 70, color: 'bg-primary/40' },
        { height: 20, color: 'bg-red-500/40' },
        { height: 100, color: 'bg-primary/40' },
    ];

    return (
        <div className="flex h-full items-end justify-between px-2">
            {bars.map((bar, index) => (
                <div
                    key={index}
                    className={cn('w-6 rounded-t-sm', bar.color)}
                    style={{ height: `${bar.height}%` }}
                />
            ))}
        </div>
    );
}

interface AIInsightProps {
    message: string;
    timestamp: string;
    className?: string;
}

export function AIInsight({ message, timestamp, className }: AIInsightProps) {
    return (
        <div
            className={cn(
                'rounded-lg bg-gray-100 p-6 dark:bg-gray-900/50',
                className,
            )}
        >
            <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-blue-600">
                    <span className="material-symbols-outlined text-lg text-white">
                        smart_toy
                    </span>
                </div>
                <div>
                    <div className="flex items-center gap-2">
                        <p className="font-semibold text-gray-900 dark:text-white">
                            AI Assistant
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            {timestamp}
                        </p>
                    </div>
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                        {message}
                    </p>
                </div>
            </div>
        </div>
    );
}
