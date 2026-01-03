import { cn } from '@/lib/utils';

interface PortfolioChartProps {
    className?: string;
}

export function PortfolioPerformanceChart({ className }: PortfolioChartProps) {
    return (
        <div
            className={cn(
                'rounded-lg bg-gray-100 p-6 dark:bg-gray-900/50',
                className,
            )}
        >
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                Portfolio Performance
            </h3>
            <div className="mt-4 h-80">
                <svg
                    fill="none"
                    height="100%"
                    preserveAspectRatio="none"
                    viewBox="0 0 700 320"
                    width="100%"
                    xmlns="http://www.w3.org/2000/svg"
                >
                    <defs>
                        <linearGradient
                            id="portfolioGradient"
                            x1="0"
                            x2="0"
                            y1="0"
                            y2="100%"
                        >
                            <stop
                                offset="0%"
                                stopColor="#137fec"
                                stopOpacity="0.3"
                            />
                            <stop
                                offset="100%"
                                stopColor="#137fec"
                                stopOpacity="0"
                            />
                        </linearGradient>
                    </defs>
                    <path
                        d="M0 250 C 50 200, 100 150, 150 180 S 250 250, 300 220 S 400 120, 450 150 S 550 250, 600 200 S 700 100, 700 100"
                        fill="url(#portfolioGradient)"
                        stroke="#137fec"
                        strokeWidth="2"
                    />
                </svg>
            </div>
        </div>
    );
}

interface RiskAnalysisProps {
    riskLevel: string;
    riskPercentage: number;
    className?: string;
}

export function RiskAnalysis({
    riskLevel,
    riskPercentage,
    className,
}: RiskAnalysisProps) {
    return (
        <div
            className={cn(
                'rounded-lg bg-gray-100 p-6 dark:bg-gray-900/50',
                className,
            )}
        >
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                Risk Analysis
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
                {riskLevel}
            </p>
            <div className="mt-4 h-2.5 w-full rounded-full bg-gray-200 dark:bg-gray-700">
                <div
                    className="h-2.5 rounded-full bg-primary transition-all duration-300"
                    style={{ width: `${riskPercentage}%` }}
                />
            </div>
        </div>
    );
}

interface AssetAllocationProps {
    totalValue: string;
    className?: string;
}

export function AssetAllocation({
    totalValue,
    className,
}: AssetAllocationProps) {
    return (
        <div
            className={cn(
                'rounded-lg bg-gray-100 p-6 dark:bg-gray-900/50',
                className,
            )}
        >
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                Asset Allocation
            </h3>
            <div className="mt-4 flex justify-center">
                <div className="relative h-40 w-40">
                    <svg
                        className="h-full w-full"
                        viewBox="0 0 36 36"
                        xmlns="http://www.w3.org/2000/svg"
                    >
                        <circle
                            className="stroke-current text-primary/30"
                            cx="18"
                            cy="18"
                            fill="transparent"
                            r="15.9155"
                            strokeWidth="3"
                        />
                        <circle
                            className="stroke-current text-primary"
                            cx="18"
                            cy="18"
                            fill="transparent"
                            r="15.9155"
                            strokeDasharray="60, 40"
                            strokeDashoffset="25"
                            strokeWidth="3"
                        />
                        <circle
                            className="stroke-current text-green-500"
                            cx="18"
                            cy="18"
                            fill="transparent"
                            r="15.9155"
                            strokeDasharray="30, 70"
                            strokeDashoffset="-15"
                            strokeWidth="3"
                        />
                        <circle
                            className="stroke-current text-yellow-500"
                            cx="18"
                            cy="18"
                            fill="transparent"
                            r="15.9155"
                            strokeDasharray="10, 90"
                            strokeDashoffset="-45"
                            strokeWidth="3"
                        />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-xl font-bold text-gray-900 dark:text-white">
                            {totalValue}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}

interface Investment {
    symbol: string;
    name: string;
    quantity: number;
    price: number;
    value: number;
    change: number;
    changePercent: number;
}

interface InvestmentTableProps {
    investments: Investment[];
    className?: string;
}

export function InvestmentTable({
    investments,
    className,
}: InvestmentTableProps) {
    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
        }).format(amount);
    };

    const formatPercent = (percent: number) => {
        const sign = percent >= 0 ? '+' : '';
        return `${sign}${percent.toFixed(1)}%`;
    };

    return (
        <div className={cn('mt-8', className)}>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                My Investments
            </h3>
            <div className="mt-4 flow-root">
                <div className="-mx-4 -my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
                    <div className="inline-block min-w-full py-2 align-middle sm:px-6 lg:px-8">
                        <div className="ring-opacity-5 overflow-hidden shadow ring-1 ring-black sm:rounded-lg dark:ring-gray-800">
                            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
                                <thead className="bg-gray-100 dark:bg-gray-900/50">
                                    <tr>
                                        <th
                                            className="py-3.5 pr-3 pl-4 text-left text-sm font-semibold text-gray-900 sm:pl-6 dark:text-white"
                                            scope="col"
                                        >
                                            Asset
                                        </th>
                                        <th
                                            className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-white"
                                            scope="col"
                                        >
                                            Quantity
                                        </th>
                                        <th
                                            className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-white"
                                            scope="col"
                                        >
                                            Price
                                        </th>
                                        <th
                                            className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-white"
                                            scope="col"
                                        >
                                            Value
                                        </th>
                                        <th
                                            className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-white"
                                            scope="col"
                                        >
                                            24h Change
                                        </th>
                                        <th
                                            className="relative py-3.5 pr-4 pl-3 sm:pr-6"
                                            scope="col"
                                        >
                                            <span className="sr-only">
                                                Actions
                                            </span>
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200 bg-gray-100/50 dark:divide-gray-700 dark:bg-gray-900/20">
                                    {investments.map((investment, index) => (
                                        <tr key={index}>
                                            <td className="py-4 pr-3 pl-4 text-sm font-medium whitespace-nowrap text-gray-900 sm:pl-6 dark:text-white">
                                                {investment.name} (
                                                {investment.symbol})
                                            </td>
                                            <td className="px-3 py-4 text-sm whitespace-nowrap text-gray-500 dark:text-gray-400">
                                                {investment.quantity}
                                            </td>
                                            <td className="px-3 py-4 text-sm whitespace-nowrap text-gray-500 dark:text-gray-400">
                                                {formatCurrency(
                                                    investment.price,
                                                )}
                                            </td>
                                            <td className="px-3 py-4 text-sm whitespace-nowrap text-gray-500 dark:text-gray-400">
                                                {formatCurrency(
                                                    investment.value,
                                                )}
                                            </td>
                                            <td
                                                className={cn(
                                                    'px-3 py-4 text-sm whitespace-nowrap',
                                                    investment.changePercent >=
                                                        0
                                                        ? 'text-green-500'
                                                        : 'text-red-500',
                                                )}
                                            >
                                                {formatPercent(
                                                    investment.changePercent,
                                                )}
                                            </td>
                                            <td className="relative py-4 pr-4 pl-3 text-right text-sm font-medium whitespace-nowrap sm:pr-6">
                                                <button className="text-primary transition-colors hover:text-primary/80">
                                                    Trade
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
