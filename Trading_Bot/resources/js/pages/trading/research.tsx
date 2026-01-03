import { AdvancedChart } from '@/components/trading/advanced-chart';
import {
    AIPrediction,
    NewsArticle,
    TabNavigation,
} from '@/components/trading/research-components';
import { StockScreener } from '@/components/trading/stock-screener';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import TradingLayout from '@/layouts/trading-layout';
import { Search } from 'lucide-react';
import { useState } from 'react';

interface ResearchData {
    marketTrends?: Array<{
        title: string;
        value: string;
        change: string;
        period: string;
        trend: 'up' | 'down';
        chartType: 'line' | 'bar';
    }>;
    news?: Array<{
        category: string;
        title: string;
        description: string;
        imageUrl: string;
    }>;
    aiPredictions?: Array<{
        title: string;
        description: string;
        imageUrl: string;
    }>;
}

interface ResearchProps {
    topMovers?: any;
    sectors?: any;
}

export default function Research({ topMovers, sectors }: ResearchProps) {
    const [activeTab, setActiveTab] = useState('screener');
    const [chartSymbol, setChartSymbol] = useState('NABIL');
    const [searchInput, setSearchInput] = useState('');

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (searchInput.trim()) {
            setChartSymbol(searchInput.toUpperCase());
        }
    };

    // Mock data for news and AI predictions
    const researchData = {
        marketTrends: [
            {
                title: 'Stock Market Index',
                value: '+12.5%',
                change: '+12.5%',
                period: 'Past 30 Days',
                trend: 'up' as const,
                chartType: 'line' as const,
            },
            {
                title: 'Commodity Prices',
                value: '-3.2%',
                change: '-3.2%',
                period: 'Past 30 Days',
                trend: 'down' as const,
                chartType: 'bar' as const,
            },
        ],
        news: [
            {
                category: 'Market Update',
                title: 'Tech Stocks Surge Amidst New Innovations',
                description:
                    'The technology sector is experiencing a significant boost due to recent breakthroughs in AI and cloud computing. Investors are optimistic about future growth.',
                imageUrl:
                    'https://lh3.googleusercontent.com/aida-public/AB6AXuBo8eIXFMV799smitRN7yHoY0ZQmWjrkPBnffJ-fs0bFUjDy6nLeisoHF7mmn6wtuJluEtZrL-MUf1STVDx3yqii18YKFLnOIE4WE5Wn-rf989ORy3KQNb8-z2x07wfRhgvhBw0sRDhor6_nEQCLUqVHBykgq5HjUqdXVgGaf2tBWsl6GTKCerD6SIuZW4pT4CkUA7n0ECYFnXnOXXySn8w4hM4iujzERtFBTMcjuREG8zai8Am-TJbqDHyiu-xcUAOCCZOnB2exnY',
            },
            {
                category: 'Economic Report',
                title: 'Global Economy Shows Signs of Recovery',
                description:
                    'Recent economic data indicates a gradual recovery in the global economy, with increased consumer spending and improved manufacturing output.',
                imageUrl:
                    'https://lh3.googleusercontent.com/aida-public/AB6AXuDQsEqarRuSDDBUwkqN22VSYCTV4EwyZEWcZfuqzBQ3mZS8kagLXRGf1jo77L3-kuWzUNthoHf3m6vIIMxVCJrLfRXkGSmZX8AtTGzudZkA9LPmQR9hxwlZZXJ4zqDFH5HhxYVBcxuxEGLUGHF1i3XQgkMhM3r85mQvNLp3N75wK_GXrlkdZS7ZEv0OTdIkks0MrTSVMJnorj5sUbsOuOOglGumJ28CxuOn5gvgkP30WV2VOi4Qj0Q8SGQi9d3pzArkN0rkV5klabY',
            },
        ],
        aiPredictions: [
            {
                title: 'AI Predicts Strong Performance for Renewable Energy Stocks',
                description:
                    'Our AI model forecasts a positive outlook for renewable energy stocks, driven by increasing government support and growing environmental awareness.',
                imageUrl:
                    'https://lh3.googleusercontent.com/aida-public/AB6AXuDVyNIRoFGwglnfo_ITTNmXgH4R35OVxa2AF94ltvV2xDsUbBfw9vjZb65Zrj5hJND7Od9039_5rYg_gTXhap0O8sX_RT0fTdZFitifOgvqRdFGT5DN-XE0zs0fhWo-NtQ-GHdTu09qaDffuW1kMccvDXalsQPBv9RKfkKFMQxCNrAK3aG8ZUsxUPovbn0fucCAIhcQUpHryy0B-kiFNIv4SIhSNks5OLVf_vedtzU6qL-HghMOYfPlJEnqamaEZQVb7NzFSvTCRmQ',
            },
        ],
    };

    const renderTabContent = () => {
        switch (activeTab) {
            case 'screener':
                // Extract sector names from the sectors array
                const sectorNames = Array.isArray(sectors)
                    ? sectors.map((s: any) => s.name || s).filter(Boolean)
                    : [];

                return (
                    <section className="mt-8">
                        <StockScreener sectors={sectorNames} />
                    </section>
                );
            case 'charts':
                return (
                    <section className="mt-8 space-y-6">
                        <div className="flex items-center justify-between">
                            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                                Advanced Charts
                            </h2>
                            <form
                                onSubmit={handleSearch}
                                className="flex gap-2"
                            >
                                <Input
                                    type="text"
                                    placeholder="Enter Symbol (e.g. NABIL)"
                                    value={searchInput}
                                    onChange={(e) =>
                                        setSearchInput(e.target.value)
                                    }
                                    className="w-64"
                                />
                                <Button type="submit">
                                    <Search className="mr-2 h-4 w-4" />
                                    Search
                                </Button>
                            </form>
                        </div>
                        <AdvancedChart symbol={chartSymbol} />
                    </section>
                );
            case 'overview':
                return (
                    <section className="mt-8">
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                            Market Overview
                        </h2>
                        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
                            {/* Top Gainers */}
                            <div className="rounded-lg bg-white p-6 shadow dark:bg-gray-800">
                                <h3 className="mb-4 text-lg font-semibold text-green-600">
                                    Top Gainers
                                </h3>
                                <div className="space-y-2">
                                    {topMovers?.gainers
                                        ?.slice(0, 5)
                                        .map((stock: any) => (
                                            <div
                                                key={stock.symbol}
                                                className="flex justify-between"
                                            >
                                                <span className="font-semibold">
                                                    {stock.symbol}
                                                </span>
                                                <span className="text-green-600">
                                                    +
                                                    {stock.change_percent?.toFixed(
                                                        2,
                                                    )}
                                                    %
                                                </span>
                                            </div>
                                        ))}
                                </div>
                            </div>

                            {/* Top Losers */}
                            <div className="rounded-lg bg-white p-6 shadow dark:bg-gray-800">
                                <h3 className="mb-4 text-lg font-semibold text-red-600">
                                    Top Losers
                                </h3>
                                <div className="space-y-2">
                                    {topMovers?.losers
                                        ?.slice(0, 5)
                                        .map((stock: any) => (
                                            <div
                                                key={stock.symbol}
                                                className="flex justify-between"
                                            >
                                                <span className="font-semibold">
                                                    {stock.symbol}
                                                </span>
                                                <span className="text-red-600">
                                                    {stock.change_percent?.toFixed(
                                                        2,
                                                    )}
                                                    %
                                                </span>
                                            </div>
                                        ))}
                                </div>
                            </div>

                            {/* Sectors */}
                            <div className="rounded-lg bg-white p-6 shadow dark:bg-gray-800">
                                <h3 className="mb-4 text-lg font-semibold">
                                    Sectors
                                </h3>
                                <div className="space-y-2">
                                    {sectors?.slice(0, 5).map((sector: any) => (
                                        <div
                                            key={sector.name}
                                            className="flex justify-between"
                                        >
                                            <span>{sector.name}</span>
                                            <span className="text-gray-600">
                                                {sector.count}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </section>
                );
            default:
                return null;
        }
    };

    return (
        <TradingLayout title="Market Analysis - TradeWise">
            <div className="p-8">
                {/* Page Header */}
                <h1 className="text-4xl font-bold text-gray-900 dark:text-white">
                    Market Analysis
                </h1>

                {/* Tab Navigation */}
                <TabNavigation
                    activeTab={activeTab}
                    onTabChange={setActiveTab}
                />

                {/* Tab Content */}
                {renderTabContent()}

                {/* Show all sections when on overview tab */}
                {activeTab === 'overview' && (
                    <>
                        <section className="mt-10">
                            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                                Market News
                            </h2>
                            <div className="mt-6 space-y-6">
                                {researchData.news.map((article, index) => (
                                    <NewsArticle
                                        key={index}
                                        category={article.category}
                                        title={article.title}
                                        description={article.description}
                                        imageUrl={article.imageUrl}
                                    />
                                ))}
                            </div>
                        </section>

                        <section className="mt-10">
                            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                                AI-Powered Predictions
                            </h2>
                            <div className="mt-6">
                                {researchData.aiPredictions.map(
                                    (prediction, index) => (
                                        <AIPrediction
                                            key={index}
                                            title={prediction.title}
                                            description={prediction.description}
                                            imageUrl={prediction.imageUrl}
                                        />
                                    ),
                                )}
                            </div>
                        </section>
                    </>
                )}
            </div>
        </TradingLayout>
    );
}
