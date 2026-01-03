import AppearanceTabs from '@/components/appearance-tabs';
import HeadingSmall from '@/components/heading-small';
import TradingLayout from '@/layouts/trading-layout';
import { Head } from '@inertiajs/react';

export default function Appearance() {
    return (
        <TradingLayout title="Appearance Settings - TradeWise">
            <Head title="Appearance settings" />
            <div className="p-8">
                <div className="space-y-6">
                    <HeadingSmall
                        title="Appearance settings"
                        description="Update your account's appearance settings"
                    />
                    <AppearanceTabs />
                </div>
            </div>
        </TradingLayout>
    );
}
