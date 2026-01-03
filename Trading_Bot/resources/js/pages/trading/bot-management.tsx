import TradingBotManager from '@/components/trading/TradingBotManager';
import TradingLayout from '@/layouts/trading-layout';

export default function BotManagement() {
    return (
        <TradingLayout title="Bot Management - TradeWise">
            <div className="p-8">
                <div className="mb-8">
                    <h2 className="text-3xl font-bold text-gray-900 dark:text-white">
                        Trading Bot Management
                    </h2>
                    <p className="mt-2 text-gray-600 dark:text-gray-300">
                        Manage your trading accounts, bot sessions, and execute
                        trades
                    </p>
                </div>

                <TradingBotManager />
            </div>
        </TradingLayout>
    );
}
