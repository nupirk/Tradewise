import { cn } from '@/lib/utils';

interface MarketTrendCardProps {
    title: string;
    value: string;
    change: string;
    period: string;
    trend: 'up' | 'down';
    chartType: 'line' | 'bar';
    className?: string;
}

export function MarketTrendCard({
    title,
    value,
    change,
    period,
    trend,
    chartType,
    className,
}: MarketTrendCardProps) {
    const trendColor = trend === 'up' ? 'text-green-500' : 'text-red-500';
    const strokeColor = trend === 'up' ? '#22c55e' : '#ef4444';

    return (
        <div
            className={cn(
                'bg-background-light dark:bg-background-dark/50 rounded-xl border border-gray-200 p-6 dark:border-gray-800',
                className,
            )}
        >
            <p className="text-base font-medium text-gray-800 dark:text-gray-200">
                {title}
            </p>
            <p className={cn('mt-1 text-4xl font-bold', trendColor)}>{value}</p>
            <div className="mt-1 flex items-center gap-1 text-sm">
                <p className="text-gray-500 dark:text-gray-400">{period}</p>
                <p className={cn('font-medium', trendColor)}>{change}</p>
            </div>
            <div className="mt-4 h-48">
                {chartType === 'line' ? (
                    <LineChart trend={trend} strokeColor={strokeColor} />
                ) : (
                    <BarChart />
                )}
            </div>
        </div>
    );
}

interface LineChartProps {
    trend: 'up' | 'down';
    strokeColor: string;
}

function LineChart({ trend, strokeColor }: LineChartProps) {
    const gradientId = `paint0_linear_${trend}`;

    return (
        <svg
            fill="none"
            height="100%"
            preserveAspectRatio="none"
            viewBox="-3 0 478 150"
            width="100%"
            xmlns="http://www.w3.org/2000/svg"
        >
            <path
                d="M0 109C18.1538 109 18.1538 21 36.3077 21C54.4615 21 54.4615 41 72.6154 41C90.7692 41 90.7692 93 108.923 93C127.077 93 127.077 33 145.231 33C163.385 33 163.385 101 181.538 101C199.692 101 199.692 61 217.846 61C236 61 236 45 254.154 45C272.308 45 272.308 121 290.462 121C308.615 121 308.615 149 326.769 149C344.923 149 344.923 1 363.077 1C381.231 1 381.231 81 399.385 81C417.538 81 417.538 129 435.692 129C453.846 129 453.846 25 472 25V149H326.769H0V109Z"
                fill={`url(#${gradientId})`}
            />
            <path
                d="M0 109C18.1538 109 18.1538 21 36.3077 21C54.4615 21 54.4615 41 72.6154 41C90.7692 41 90.7692 93 108.923 93C127.077 93 127.077 33 145.231 33C163.385 33 163.385 101 181.538 101C199.692 101 199.692 61 217.846 61C236 61 236 45 254.154 45C272.308 45 272.308 121 290.462 121C308.615 121 308.615 149 326.769 149C344.923 149 344.923 1 363.077 1C381.231 1 381.231 81 399.385 81C417.538 81 417.538 129 435.692 129C453.846 129 453.846 25 472 25"
                stroke={strokeColor}
                strokeLinecap="round"
                strokeWidth="3"
            />
            <defs>
                <linearGradient
                    gradientUnits="userSpaceOnUse"
                    id={gradientId}
                    x1="236"
                    x2="236"
                    y1="1"
                    y2="149"
                >
                    <stop stopColor={strokeColor} stopOpacity="0.2" />
                    <stop offset="1" stopColor={strokeColor} stopOpacity="0" />
                </linearGradient>
            </defs>
        </svg>
    );
}

function BarChart() {
    const bars = [100, 70, 70, 40, 70, 60, 90];

    return (
        <div className="mt-4 grid h-48 grid-cols-7 items-end gap-3">
            {bars.map((height, index) => (
                <div
                    key={index}
                    className="w-full rounded-t bg-primary/20"
                    style={{ height: `${height}%` }}
                />
            ))}
        </div>
    );
}

interface NewsArticleProps {
    category: string;
    title: string;
    description: string;
    imageUrl: string;
    className?: string;
}

export function NewsArticle({
    category,
    title,
    description,
    imageUrl,
    className,
}: NewsArticleProps) {
    return (
        <div
            className={cn(
                'bg-background-light dark:bg-background-dark/50 flex flex-col items-start gap-6 rounded-xl border border-gray-200 p-6 sm:flex-row dark:border-gray-800',
                className,
            )}
        >
            <div className="flex-1">
                <p className="text-sm font-medium text-primary">{category}</p>
                <p className="mt-2 text-lg font-bold text-gray-900 dark:text-white">
                    {title}
                </p>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                    {description}
                </p>
            </div>
            <div
                className="h-40 w-full rounded-lg bg-cover bg-center sm:w-1/3"
                style={{ backgroundImage: `url("${imageUrl}")` }}
            />
        </div>
    );
}

interface TabNavigationProps {
    activeTab: string;
    onTabChange: (tab: string) => void;
    className?: string;
}

export function TabNavigation({
    activeTab,
    onTabChange,
    className,
}: TabNavigationProps) {
    const tabs = [
        { id: 'screener', label: 'Stock Screener' },
        { id: 'charts', label: 'Charts' },
        { id: 'overview', label: 'Overview' },
        { id: 'news', label: 'News' },
        { id: 'ai-predictions', label: 'AI Predictions' },
    ];

    return (
        <div
            className={cn(
                'mt-6 border-b border-gray-200 dark:border-gray-700',
                className,
            )}
        >
            <nav aria-label="Tabs" className="-mb-px flex gap-8">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => onTabChange(tab.id)}
                        className={cn(
                            'border-b-2 px-1 pt-1 pb-4 text-sm font-bold transition-colors',
                            activeTab === tab.id
                                ? 'border-primary text-primary'
                                : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 dark:text-gray-400 dark:hover:border-gray-600 dark:hover:text-gray-300',
                        )}
                    >
                        {tab.label}
                    </button>
                ))}
            </nav>
        </div>
    );
}

interface AIPredictionProps {
    title: string;
    description: string;
    imageUrl: string;
    className?: string;
}

export function AIPrediction({
    title,
    description,
    imageUrl,
    className,
}: AIPredictionProps) {
    return (
        <div
            className={cn(
                'bg-background-light dark:bg-background-dark/50 flex flex-col items-start gap-6 rounded-xl border border-gray-200 p-6 sm:flex-row dark:border-gray-800',
                className,
            )}
        >
            <div className="flex-1">
                <p className="text-sm font-medium text-primary">
                    AI Prediction
                </p>
                <p className="mt-2 text-lg font-bold text-gray-900 dark:text-white">
                    {title}
                </p>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                    {description}
                </p>
            </div>
            <div
                className="h-40 w-full rounded-lg bg-cover bg-center sm:w-1/3"
                style={{ backgroundImage: `url("${imageUrl}")` }}
            />
        </div>
    );
}
