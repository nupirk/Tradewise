import { dashboard, login, register } from '@/routes';
import { type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';

export default function Welcome() {
    const { auth } = usePage<SharedData>().props;

    return (
        <>
            <Head title="Tradewise - Master the NEPSE">
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link
                    rel="preconnect"
                    href="https://fonts.gstatic.com"
                    crossOrigin=""
                />
                <link
                    href="https://fonts.googleapis.com/css2?family=Manrope:wght@200..800&display=swap"
                    rel="stylesheet"
                />
                <link
                    href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
                    rel="stylesheet"
                />
            </Head>

            <div className="flex min-h-screen flex-col bg-[#f6f8f7] font-[Manrope] text-[#111814] dark:bg-[#102219] dark:text-white">
                {/* Navbar */}
                <header className="sticky top-0 z-50 w-full border-b border-gray-200 bg-[#f6f8f7]/80 backdrop-blur-md dark:border-[#283930] dark:bg-[#102219]/80">
                    <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="flex h-16 items-center justify-between">
                            {/* Logo */}
                            <div className="flex items-center gap-2">
                                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#13ec80] text-[#102219]">
                                    <span className="material-symbols-outlined text-2xl">
                                        candlestick_chart
                                    </span>
                                </div>
                                <span className="text-xl font-bold tracking-tight">
                                    Tradewise
                                </span>
                            </div>
                            {/* Auth Buttons */}
                            <div className="flex items-center gap-3">
                                {auth.user ? (
                                    <Link
                                        href={dashboard()}
                                        className="flex h-9 items-center justify-center rounded-lg bg-[#13ec80] px-4 text-sm font-bold text-[#102219] shadow-lg shadow-[#13ec80]/20 transition-all hover:bg-[#13ec80]/90 hover:shadow-[#13ec80]/30"
                                    >
                                        Dashboard
                                    </Link>
                                ) : (
                                    <>
                                        <Link
                                            href={login()}
                                            className="hidden h-9 items-center justify-center rounded-lg px-4 text-sm font-bold text-gray-700 transition-colors hover:bg-gray-200 sm:flex dark:text-white dark:hover:bg-white/10"
                                        >
                                            Log In
                                        </Link>
                                        <Link
                                            href={register()}
                                            className="flex h-9 items-center justify-center rounded-lg bg-[#13ec80] px-4 text-sm font-bold text-[#102219] shadow-lg shadow-[#13ec80]/20 transition-all hover:bg-[#13ec80]/90 hover:shadow-[#13ec80]/30"
                                        >
                                            Sign Up
                                        </Link>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </header>

                {/* Hero Section */}
                <section className="relative overflow-hidden pt-12 pb-20 lg:pt-24 lg:pb-32">
                    {/* Background Glow Effect */}
                    <div className="pointer-events-none absolute top-0 left-1/2 aspect-square w-full max-w-[1000px] -translate-x-1/2 rounded-full bg-[#13ec80]/5 blur-[120px]"></div>

                    <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-8">
                            {/* Hero Content */}
                            <div className="flex max-w-2xl flex-col items-start gap-6">
                                <div className="inline-flex items-center gap-2 rounded-full border border-[#13ec80]/20 bg-[#13ec80]/10 px-3 py-1 text-xs font-medium text-[#13ec80]">
                                    <span className="relative flex h-2 w-2">
                                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#13ec80] opacity-75"></span>
                                        <span className="relative inline-flex h-2 w-2 rounded-full bg-[#13ec80]"></span>
                                    </span>
                                    Live NEPSE Trading Platform
                                </div>

                                <h1 className="text-4xl leading-tight font-black tracking-tight sm:text-5xl lg:text-6xl">
                                    Master the NEPSE. <br />
                                    <span className="bg-gradient-to-r from-[#13ec80] to-[#0ba858] bg-clip-text text-transparent">
                                        Trade Smarter.
                                    </span>
                                </h1>

                                <p className="max-w-lg text-lg leading-relaxed text-gray-600 dark:text-gray-300">
                                    Real-time analytics, instant execution, and
                                    comprehensive portfolio management built
                                    specifically for the Nepali stock market.
                                </p>

                                <div className="flex w-full flex-wrap gap-4 sm:w-auto">
                                    {auth.user ? (
                                        <Link
                                            href={dashboard()}
                                            className="flex h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-[#13ec80] px-6 text-base font-bold text-[#102219] shadow-lg shadow-[#13ec80]/25 transition-transform hover:scale-[1.02] active:scale-[0.98] sm:flex-none"
                                        >
                                            Go to Dashboard
                                            <span className="material-symbols-outlined text-sm">
                                                arrow_forward
                                            </span>
                                        </Link>
                                    ) : (
                                        <>
                                            <Link
                                                href={register()}
                                                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-[#13ec80] px-6 text-base font-bold text-[#102219] shadow-lg shadow-[#13ec80]/25 transition-transform hover:scale-[1.02] active:scale-[0.98] sm:flex-none"
                                            >
                                                Start Trading for Free
                                                <span className="material-symbols-outlined text-sm">
                                                    arrow_forward
                                                </span>
                                            </Link>
                                            <Link
                                                href={login()}
                                                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-transparent px-6 text-base font-bold text-gray-900 transition-colors hover:bg-gray-100 sm:flex-none dark:border-[#283930] dark:text-white dark:hover:bg-white/5"
                                            >
                                                Log In
                                            </Link>
                                        </>
                                    )}
                                </div>

                                <div className="mt-4 flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
                                    <div className="flex -space-x-2">
                                        <div className="h-8 w-8 rounded-full border-2 border-white bg-gradient-to-br from-blue-400 to-blue-600 dark:border-[#102219]"></div>
                                        <div className="h-8 w-8 rounded-full border-2 border-white bg-gradient-to-br from-green-400 to-green-600 dark:border-[#102219]"></div>
                                        <div className="h-8 w-8 rounded-full border-2 border-white bg-gradient-to-br from-purple-400 to-purple-600 dark:border-[#102219]"></div>
                                    </div>
                                    <p>
                                        Trusted by{' '}
                                        <span className="font-bold text-gray-900 dark:text-white">
                                            10,000+
                                        </span>{' '}
                                        investors
                                    </p>
                                </div>
                            </div>

                            {/* Hero Visual */}
                            <div className="relative mt-8 lg:mt-0 lg:ml-8">
                                {/* Decorative elements */}
                                <div className="absolute -top-12 -right-12 h-64 w-64 rounded-full bg-[#13ec80]/20 opacity-50 blur-3xl"></div>
                                <div className="absolute -bottom-12 -left-12 h-64 w-64 rounded-full bg-blue-500/20 opacity-50 blur-3xl"></div>

                                {/* Main Dashboard Card */}
                                <div className="relative overflow-hidden rounded-xl border border-[#283930] bg-[#141e18] shadow-2xl">
                                    {/* Header Bar */}
                                    <div className="flex items-center justify-between border-b border-[#283930] bg-[#1c2721] px-4 py-3">
                                        <div className="flex items-center gap-2">
                                            <div className="h-3 w-3 rounded-full bg-red-500"></div>
                                            <div className="h-3 w-3 rounded-full bg-yellow-500"></div>
                                            <div className="h-3 w-3 rounded-full bg-green-500"></div>
                                        </div>
                                        <div className="font-mono text-xs text-gray-400">
                                            NABIL • NICA • HIDCL
                                        </div>
                                    </div>

                                    {/* Dashboard Content */}
                                    <div className="grid grid-cols-3 gap-4 p-6">
                                        {/* Chart Area */}
                                        <div className="col-span-2 space-y-4">
                                            <div className="flex items-end justify-between">
                                                <div>
                                                    <div className="text-xs text-gray-400">
                                                        Nabil Bank Ltd.
                                                    </div>
                                                    <div className="text-2xl font-bold text-white">
                                                        Rs. 485.20
                                                    </div>
                                                    <div className="flex items-center gap-1 text-sm text-[#13ec80]">
                                                        <span className="material-symbols-outlined text-sm">
                                                            trending_up
                                                        </span>
                                                        +1.45%
                                                    </div>
                                                </div>
                                                <div className="flex gap-2">
                                                    <span className="rounded bg-[#1c2721] px-2 py-1 text-xs text-gray-400">
                                                        1D
                                                    </span>
                                                    <span className="rounded bg-[#13ec80]/20 px-2 py-1 text-xs font-bold text-[#13ec80]">
                                                        1W
                                                    </span>
                                                    <span className="rounded bg-[#1c2721] px-2 py-1 text-xs text-gray-400">
                                                        1M
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Chart Visual */}
                                            <div className="relative h-40 w-full rounded border border-[#283930]/50 bg-gradient-to-t from-[#13ec80]/10 to-transparent">
                                                <svg
                                                    className="absolute bottom-0 left-0 h-full w-full text-[#13ec80]"
                                                    preserveAspectRatio="none"
                                                    viewBox="0 0 100 50"
                                                >
                                                    <path
                                                        d="M0 45 L10 42 L20 44 L30 35 L40 38 L50 25 L60 28 L70 15 L80 18 L90 5 L100 8 V50 H0 Z"
                                                        fill="currentColor"
                                                        opacity="0.2"
                                                    ></path>
                                                    <path
                                                        d="M0 45 L10 42 L20 44 L30 35 L40 38 L50 25 L60 28 L70 15 L80 18 L90 5 L100 8"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="2"
                                                    ></path>
                                                </svg>
                                            </div>
                                        </div>

                                        {/* Side Panel */}
                                        <div className="col-span-1 space-y-3">
                                            <div className="rounded border border-[#283930] bg-[#1c2721] p-3">
                                                <div className="text-[10px] text-gray-400 uppercase">
                                                    Market Depth
                                                </div>
                                                <div className="mt-2 space-y-1">
                                                    <div className="flex justify-between text-xs">
                                                        <span className="text-red-400">
                                                            486.0
                                                        </span>
                                                        <span className="text-gray-500">
                                                            500
                                                        </span>
                                                    </div>
                                                    <div className="flex justify-between text-xs">
                                                        <span className="text-red-400">
                                                            485.9
                                                        </span>
                                                        <span className="text-gray-500">
                                                            120
                                                        </span>
                                                    </div>
                                                    <div className="my-1 h-px bg-[#283930]"></div>
                                                    <div className="flex justify-between text-xs">
                                                        <span className="text-[#13ec80]">
                                                            485.2
                                                        </span>
                                                        <span className="text-gray-500">
                                                            2K
                                                        </span>
                                                    </div>
                                                    <div className="flex justify-between text-xs">
                                                        <span className="text-[#13ec80]">
                                                            485.0
                                                        </span>
                                                        <span className="text-gray-500">
                                                            150
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                            <button className="w-full rounded bg-[#13ec80] py-2 text-xs font-bold text-[#102219] transition-colors hover:bg-white">
                                                BUY NABIL
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Stats Ticker */}
                <div className="w-full overflow-hidden border-y border-[#283930] bg-[#1c2721] py-3">
                    <div className="animate-marquee flex gap-12 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                            <span className="text-sm font-bold text-gray-400">
                                NEPSE
                            </span>
                            <span className="text-base font-bold text-white">
                                2,045.30
                            </span>
                            <span className="flex items-center text-sm font-medium text-[#13ec80]">
                                <span className="material-symbols-outlined mr-0.5 text-sm">
                                    arrow_drop_up
                                </span>
                                1.2%
                            </span>
                        </div>
                        <div className="flex items-center gap-3">
                            <span className="text-sm font-bold text-gray-400">
                                SENSITIVE
                            </span>
                            <span className="text-base font-bold text-white">
                                390.12
                            </span>
                            <span className="flex items-center text-sm font-medium text-red-500">
                                <span className="material-symbols-outlined mr-0.5 text-sm">
                                    arrow_drop_down
                                </span>
                                0.5%
                            </span>
                        </div>
                        <div className="flex items-center gap-3">
                            <span className="text-sm font-bold text-gray-400">
                                FLOAT
                            </span>
                            <span className="text-base font-bold text-white">
                                145.60
                            </span>
                            <span className="flex items-center text-sm font-medium text-[#13ec80]">
                                <span className="material-symbols-outlined mr-0.5 text-sm">
                                    arrow_drop_up
                                </span>
                                0.8%
                            </span>
                        </div>
                        <div className="flex items-center gap-3">
                            <span className="text-sm font-bold text-gray-400">
                                BANKING
                            </span>
                            <span className="text-base font-bold text-white">
                                1,200.50
                            </span>
                            <span className="flex items-center text-sm font-medium text-[#13ec80]">
                                <span className="material-symbols-outlined mr-0.5 text-sm">
                                    arrow_drop_up
                                </span>
                                0.2%
                            </span>
                        </div>
                        <div className="flex items-center gap-3">
                            <span className="text-sm font-bold text-gray-400">
                                HYDRO
                            </span>
                            <span className="text-base font-bold text-white">
                                2,410.00
                            </span>
                            <span className="flex items-center text-sm font-medium text-red-500">
                                <span className="material-symbols-outlined mr-0.5 text-sm">
                                    arrow_drop_down
                                </span>
                                1.1%
                            </span>
                        </div>
                    </div>
                </div>

                {/* Features Section */}
                <section className="relative bg-[#f6f8f7] py-20 lg:py-24 dark:bg-[#102219]">
                    <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="mb-16 max-w-3xl">
                            <h2 className="mb-4 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl dark:text-white">
                                Everything you need to <br /> trade with
                                confidence
                            </h2>
                            <p className="text-lg text-gray-600 dark:text-gray-400">
                                Built for both beginners taking their first
                                steps in the share market and institutional
                                investors managing large portfolios in Nepal.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                            {/* Feature 1 */}
                            <div className="group relative rounded-2xl border border-gray-200 bg-white p-8 transition-all hover:border-[#13ec80]/50 hover:shadow-lg hover:shadow-[#13ec80]/5 dark:border-[#283930] dark:bg-[#1c2721]">
                                <div className="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#13ec80]/10 text-[#13ec80]">
                                    <span className="material-symbols-outlined text-2xl">
                                        trending_up
                                    </span>
                                </div>
                                <h3 className="mb-3 text-xl font-bold text-gray-900 transition-colors group-hover:text-[#13ec80] dark:text-white">
                                    Live NEPSE Data
                                </h3>
                                <p className="leading-relaxed text-gray-600 dark:text-gray-400">
                                    Stay ahead with millisecond updates,
                                    real-time market depth, and instant
                                    notifications on price movements.
                                </p>
                            </div>

                            {/* Feature 2 */}
                            <div className="group relative rounded-2xl border border-gray-200 bg-white p-8 transition-all hover:border-[#13ec80]/50 hover:shadow-lg hover:shadow-[#13ec80]/5 dark:border-[#283930] dark:bg-[#1c2721]">
                                <div className="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#13ec80]/10 text-[#13ec80]">
                                    <span className="material-symbols-outlined text-2xl">
                                        security
                                    </span>
                                </div>
                                <h3 className="mb-3 text-xl font-bold text-gray-900 transition-colors group-hover:text-[#13ec80] dark:text-white">
                                    Secure TMS Integration
                                </h3>
                                <p className="leading-relaxed text-gray-600 dark:text-gray-400">
                                    Direct connection to Trade Management System
                                    (TMS) for instant order execution without
                                    leaving the app.
                                </p>
                            </div>

                            {/* Feature 3 */}
                            <div className="group relative rounded-2xl border border-gray-200 bg-white p-8 transition-all hover:border-[#13ec80]/50 hover:shadow-lg hover:shadow-[#13ec80]/5 dark:border-[#283930] dark:bg-[#1c2721]">
                                <div className="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#13ec80]/10 text-[#13ec80]">
                                    <span className="material-symbols-outlined text-2xl">
                                        pie_chart
                                    </span>
                                </div>
                                <h3 className="mb-3 text-xl font-bold text-gray-900 transition-colors group-hover:text-[#13ec80] dark:text-white">
                                    Smart Portfolio
                                </h3>
                                <p className="leading-relaxed text-gray-600 dark:text-gray-400">
                                    Track your realized and unrealized
                                    profit/loss in real-time with advanced
                                    analytics and tax calculations.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Footer */}
                <footer className="mt-auto border-t border-gray-200 bg-white pt-16 pb-8 dark:border-[#283930] dark:bg-[#0c1a13]">
                    <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="mb-12 flex flex-col items-center justify-between gap-8 md:flex-row">
                            <div className="flex items-center gap-2">
                                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#13ec80] text-[#102219]">
                                    <span className="material-symbols-outlined text-2xl">
                                        candlestick_chart
                                    </span>
                                </div>
                                <span className="text-xl font-bold tracking-tight dark:text-white">
                                    Tradewise
                                </span>
                            </div>
                            <p className="text-center text-sm text-gray-600 dark:text-gray-400">
                                Advanced trading analytics and portfolio
                                management for the modern Nepali investor.
                            </p>
                        </div>

                        <div className="flex flex-col items-center justify-between gap-4 border-t border-gray-200 pt-8 md:flex-row dark:border-[#283930]">
                            <p className="text-center text-xs text-gray-500 md:text-left">
                                © 2026 Tradewise Nepal. All rights reserved.
                                Trading in financial markets involves risk.
                            </p>
                        </div>
                    </div>
                </footer>
            </div>

            <style>{`
                @keyframes marquee {
                    0% { transform: translateX(0); }
                    100% { transform: translateX(-50%); }
                }
                .animate-marquee {
                    animation: marquee 30s linear infinite;
                }
                .font-\\[Manrope\\] {
                    font-family: 'Manrope', sans-serif;
                }
            `}</style>
        </>
    );
}
