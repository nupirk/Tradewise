import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import type {
    IChartApi,
    ISeriesApi,
    MouseEventParams,
} from 'lightweight-charts';
import { ColorType, createChart, CrosshairMode } from 'lightweight-charts';
import {
    Activity,
    BarChart3,
    Layers,
    Loader2,
    Maximize2,
    Minimize2,
    Search,
    Star,
    TrendingUp,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface ChartData {
    time: string;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
    indicators?: {
        rsi: number;
        macd: number;
        macd_signal: number;
        macd_hist: number;
        sma_20: number;
        sma_50: number;
        sma_200: number;
        bb_upper: number;
        bb_lower: number;
    };
}

interface AdvancedChartProps {
    symbol: string;
    height?: number;
}

interface TooltipData {
    time: string;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
    change: number;
    changePercent: number;
}

export function AdvancedChart({ symbol, height = 500 }: AdvancedChartProps) {
    const chartContainerRef = useRef<HTMLDivElement>(null);
    const chartRef = useRef<IChartApi | null>(null);
    const candlestickSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
    const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null);
    const rsiChartRef = useRef<IChartApi | null>(null);
    const macdChartRef = useRef<IChartApi | null>(null);
    const rsiContainerRef = useRef<HTMLDivElement>(null);
    const macdContainerRef = useRef<HTMLDivElement>(null);

    const [data, setData] = useState<ChartData[]>([]);
    const [loading, setLoading] = useState(false);
    const [timeframe, setTimeframe] = useState('365'); // Days
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [showVolume, setShowVolume] = useState(true);
    const [showSMA20, setShowSMA20] = useState(false);
    const [showSMA50, setShowSMA50] = useState(false);
    const [showSMA200, setShowSMA200] = useState(false);
    const [showRSI, setShowRSI] = useState(false);
    const [showMACD, setShowMACD] = useState(false);
    const [showBB, setShowBB] = useState(false);
    const [legendData, setLegendData] = useState<TooltipData | null>(null);
    const [showIndicatorDialog, setShowIndicatorDialog] = useState(false);
    const [indicatorSearch, setIndicatorSearch] = useState('');
    const [favoriteIndicators, setFavoriteIndicators] = useState<string[]>([]);

    // Available indicators
    const allIndicators = [
        { id: 'volume', name: 'Volume', category: 'Volume' },
        { id: 'sma-20', name: 'SMA 20', category: 'Moving Average' },
        { id: 'sma-50', name: 'SMA 50', category: 'Moving Average' },
        { id: 'sma-200', name: 'SMA 200', category: 'Moving Average' },
        {
            id: 'bollinger-bands',
            name: 'Bollinger Bands',
            category: 'Volatility',
        },
        { id: 'rsi', name: 'RSI', category: 'Momentum' },
        { id: 'macd', name: 'MACD', category: 'Momentum' },
    ];

    const filteredIndicators = allIndicators.filter((indicator) =>
        indicator.name.toLowerCase().includes(indicatorSearch.toLowerCase()),
    );

    const toggleFavorite = (indicatorId: string) => {
        setFavoriteIndicators((prev) =>
            prev.includes(indicatorId)
                ? prev.filter((id) => id !== indicatorId)
                : [...prev, indicatorId],
        );
    };

    const handleIndicatorClick = (indicatorId: string) => {
        // Handle all implemented indicators
        switch (indicatorId) {
            case 'volume':
                setShowVolume(!showVolume);
                break;
            case 'sma-20':
                setShowSMA20(!showSMA20);
                break;
            case 'sma-50':
                setShowSMA50(!showSMA50);
                break;
            case 'sma-200':
                setShowSMA200(!showSMA200);
                break;
            case 'bollinger-bands':
                setShowBB(!showBB);
                break;
            case 'rsi':
                setShowRSI(!showRSI);
                break;
            case 'macd':
                setShowMACD(!showMACD);
                break;
            default:
                console.log(`Indicator selected: ${indicatorId}`);
        }
    };

    // Fetch data
    useEffect(() => {
        const fetchData = async () => {
            if (!symbol) return;

            setLoading(true);
            try {
                const response = await fetch(
                    `/trading/research/chart/${symbol}?days=${timeframe}`,
                );
                const result = await response.json();

                if (result.data && result.data.length > 0) {
                    const firstDate = result.data[0].time;
                    const lastDate = result.data[result.data.length - 1].time;
                    console.log(
                        `Fetched ${result.data.length} data points for ${timeframe} days. Date range: ${firstDate} to ${lastDate}`,
                    );

                    // Check if indicators are present
                    const withIndicators = result.data.filter(
                        (d) => d.indicators,
                    ).length;
                    console.log(
                        `${withIndicators} records have indicators data`,
                    );
                    if (withIndicators > 0) {
                        const sample = result.data.find(
                            (d) => d.indicators?.rsi,
                        );
                        if (sample) {
                            console.log(
                                'Sample indicator data:',
                                sample.indicators,
                            );
                        }
                    }

                    setData(result.data);
                } else {
                    console.warn('No data received from API');
                    setData([]);
                }
            } catch (error) {
                console.error('Error fetching chart data:', error);
                setData([]);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [symbol, timeframe]);

    // Initialize and update chart
    useEffect(() => {
        if (!chartContainerRef.current || data.length === 0) return;

        // Clean up previous chart safely
        if (chartRef.current) {
            try {
                chartRef.current.remove();
            } catch (error) {
                // Chart already removed, ignore error
            }
            chartRef.current = null;
        }

        const chart = createChart(chartContainerRef.current, {
            layout: {
                background: { type: ColorType.Solid, color: 'transparent' },
                textColor: '#9CA3AF',
            },
            grid: {
                vertLines: { color: '#374151' },
                horzLines: { color: '#374151' },
            },
            width: chartContainerRef.current.clientWidth,
            height: isFullscreen ? window.innerHeight - 100 : height,
            crosshair: {
                mode: CrosshairMode.Normal,
                vertLine: {
                    width: 1,
                    color: '#9CA3AF',
                    style: 1, // LineStyle.Dashed
                    labelBackgroundColor: '#3B82F6',
                },
                horzLine: {
                    width: 1,
                    color: '#9CA3AF',
                    style: 1,
                    labelBackgroundColor: '#3B82F6',
                },
            },
            timeScale: {
                borderColor: '#4B5563',
                timeVisible: true,
                secondsVisible: false,
            },
            rightPriceScale: {
                borderColor: '#4B5563',
                scaleMargins: {
                    top: 0.1,
                    bottom: showVolume ? 0.3 : 0.1,
                },
            },
            handleScale: {
                axisPressedMouseMove: {
                    time: true,
                    price: true,
                },
                mouseWheel: true,
                pinch: true,
            },
            handleScroll: {
                mouseWheel: true,
                pressedMouseMove: true,
                horzTouchDrag: true,
                vertTouchDrag: true,
            },
        });

        chartRef.current = chart;

        // Candlestick Series
        const candlestickSeries = chart.addCandlestickSeries({
            upColor: '#22C55E',
            downColor: '#EF4444',
            borderVisible: false,
            wickUpColor: '#22C55E',
            wickDownColor: '#EF4444',
        });
        candlestickSeriesRef.current = candlestickSeries;

        candlestickSeries.setData(
            data.map((d) => ({
                time: d.time,
                open: d.open,
                high: d.high,
                low: d.low,
                close: d.close,
            })),
        );

        // Volume Series
        if (showVolume) {
            const volumeSeries = chart.addHistogramSeries({
                color: '#60A5FA',
                priceFormat: {
                    type: 'volume',
                },
                priceScaleId: '', // Set as an overlay by setting a separate scale id
            });
            volumeSeriesRef.current = volumeSeries;

            volumeSeries.priceScale().applyOptions({
                scaleMargins: {
                    top: 0.8, // Highest volume bar will be 80% down (at the bottom)
                    bottom: 0,
                },
            });

            volumeSeries.setData(
                data.map((d) => ({
                    time: d.time,
                    value: d.volume,
                    color:
                        d.close >= d.open
                            ? 'rgba(34, 197, 94, 0.3)'
                            : 'rgba(239, 68, 68, 0.3)',
                })),
            );
        }

        // Indicators (Overlays)
        if (showSMA20) {
            const sma20Series = chart.addLineSeries({
                color: '#F59E0B',
                lineWidth: 2,
                title: 'SMA 20',
            });
            sma20Series.setData(
                data
                    .filter((d) => d.indicators?.sma_20)
                    .map((d) => ({
                        time: d.time,
                        value: d.indicators!.sma_20,
                    })),
            );
        }

        if (showSMA50) {
            const sma50Series = chart.addLineSeries({
                color: '#3B82F6',
                lineWidth: 2,
                title: 'SMA 50',
            });
            sma50Series.setData(
                data
                    .filter((d) => d.indicators?.sma_50)
                    .map((d) => ({
                        time: d.time,
                        value: d.indicators!.sma_50,
                    })),
            );
        }

        if (showSMA200) {
            const sma200Series = chart.addLineSeries({
                color: '#8B5CF6',
                lineWidth: 2,
                title: 'SMA 200',
            });
            sma200Series.setData(
                data
                    .filter((d) => d.indicators?.sma_200)
                    .map((d) => ({
                        time: d.time,
                        value: d.indicators!.sma_200,
                    })),
            );
        }

        // Bollinger Bands
        if (showBB) {
            const bbUpperSeries = chart.addLineSeries({
                color: '#06B6D4',
                lineWidth: 1,
                lineStyle: 2, // Dashed
                title: 'BB Upper',
            });
            bbUpperSeries.setData(
                data
                    .filter((d) => d.indicators?.bb_upper)
                    .map((d) => ({
                        time: d.time,
                        value: d.indicators!.bb_upper,
                    })),
            );

            const bbLowerSeries = chart.addLineSeries({
                color: '#06B6D4',
                lineWidth: 1,
                lineStyle: 2, // Dashed
                title: 'BB Lower',
            });
            bbLowerSeries.setData(
                data
                    .filter((d) => d.indicators?.bb_lower)
                    .map((d) => ({
                        time: d.time,
                        value: d.indicators!.bb_lower,
                    })),
            );
        }

        // RSI Indicator Panel
        if (showRSI && rsiContainerRef.current) {
            // Clean up previous RSI chart
            if (rsiChartRef.current) {
                try {
                    rsiChartRef.current.remove();
                } catch (error) {
                    // Chart already removed
                }
                rsiChartRef.current = null;
            }

            const rsiChart = createChart(rsiContainerRef.current, {
                layout: {
                    background: { type: ColorType.Solid, color: 'transparent' },
                    textColor: '#9CA3AF',
                },
                grid: {
                    vertLines: { color: '#374151' },
                    horzLines: { color: '#374151' },
                },
                width: rsiContainerRef.current.clientWidth,
                height: 120,
                timeScale: {
                    borderColor: '#4B5563',
                    visible: false,
                },
                rightPriceScale: {
                    borderColor: '#4B5563',
                },
            });

            rsiChartRef.current = rsiChart;

            const rsiSeries = rsiChart.addLineSeries({
                color: '#8B5CF6',
                lineWidth: 2,
                title: 'RSI',
            });

            const rsiData = data
                .filter((d) => d.indicators?.rsi)
                .map((d) => ({
                    time: d.time,
                    value: d.indicators!.rsi,
                }));

            if (rsiData.length > 0) {
                rsiSeries.setData(rsiData);
            }

            // Add overbought/oversold lines
            const overboughtLine = rsiChart.addLineSeries({
                color: '#EF4444',
                lineWidth: 1,
                lineStyle: 2,
                priceLineVisible: false,
            });
            overboughtLine.setData(
                rsiData.map((d) => ({ time: d.time, value: 70 })),
            );

            const oversoldLine = rsiChart.addLineSeries({
                color: '#22C55E',
                lineWidth: 1,
                lineStyle: 2,
                priceLineVisible: false,
            });
            oversoldLine.setData(
                rsiData.map((d) => ({ time: d.time, value: 30 })),
            );

            rsiChart.timeScale().fitContent();
        }

        // MACD Indicator Panel
        if (showMACD && macdContainerRef.current) {
            // Clean up previous MACD chart
            if (macdChartRef.current) {
                try {
                    macdChartRef.current.remove();
                } catch (error) {
                    // Chart already removed
                }
                macdChartRef.current = null;
            }

            const macdChart = createChart(macdContainerRef.current, {
                layout: {
                    background: { type: ColorType.Solid, color: 'transparent' },
                    textColor: '#9CA3AF',
                },
                grid: {
                    vertLines: { color: '#374151' },
                    horzLines: { color: '#374151' },
                },
                width: macdContainerRef.current.clientWidth,
                height: 120,
                timeScale: {
                    borderColor: '#4B5563',
                    visible: false,
                },
                rightPriceScale: {
                    borderColor: '#4B5563',
                },
            });

            macdChartRef.current = macdChart;

            // MACD Line
            const macdLineSeries = macdChart.addLineSeries({
                color: '#3B82F6',
                lineWidth: 2,
                title: 'MACD',
            });

            const macdData = data
                .filter((d) => d.indicators?.macd)
                .map((d) => ({
                    time: d.time,
                    value: d.indicators!.macd,
                }));

            if (macdData.length > 0) {
                macdLineSeries.setData(macdData);
            }

            // Signal Line
            const signalLineSeries = macdChart.addLineSeries({
                color: '#F59E0B',
                lineWidth: 2,
                title: 'Signal',
            });

            const signalData = data
                .filter((d) => d.indicators?.macd_signal)
                .map((d) => ({
                    time: d.time,
                    value: d.indicators!.macd_signal,
                }));

            if (signalData.length > 0) {
                signalLineSeries.setData(signalData);
            }

            // Histogram
            const histogramSeries = macdChart.addHistogramSeries({
                color: '#60A5FA',
                priceFormat: {
                    type: 'price',
                },
            });

            const histData = data
                .filter((d) => d.indicators?.macd_hist)
                .map((d) => ({
                    time: d.time,
                    value: d.indicators!.macd_hist,
                    color:
                        d.indicators!.macd_hist >= 0
                            ? 'rgba(34, 197, 94, 0.5)'
                            : 'rgba(239, 68, 68, 0.5)',
                }));

            if (histData.length > 0) {
                histogramSeries.setData(histData);
            }

            macdChart.timeScale().fitContent();
        }

        // Add crosshair move handler for interactive legend
        chart.subscribeCrosshairMove((param: MouseEventParams) => {
            if (
                !param.time ||
                !param.point ||
                param.point.x < 0 ||
                param.point.y < 0
            ) {
                // Show last data point when not hovering
                if (data.length > 0) {
                    const lastData = data[data.length - 1];
                    const change = lastData.close - lastData.open;
                    const changePercent = (change / lastData.open) * 100;
                    setLegendData({
                        time: lastData.time,
                        open: lastData.open,
                        high: lastData.high,
                        low: lastData.low,
                        close: lastData.close,
                        volume: lastData.volume,
                        change,
                        changePercent,
                    });
                }
                return;
            }

            const dataPoint = data.find((d) => d.time === param.time);
            if (dataPoint) {
                const change = dataPoint.close - dataPoint.open;
                const changePercent = (change / dataPoint.open) * 100;

                setLegendData({
                    time: dataPoint.time,
                    open: dataPoint.open,
                    high: dataPoint.high,
                    low: dataPoint.low,
                    close: dataPoint.close,
                    volume: dataPoint.volume,
                    change,
                    changePercent,
                });
            }
        });

        // Initialize legend with last data point
        if (data.length > 0) {
            const lastData = data[data.length - 1];
            const change = lastData.close - lastData.open;
            const changePercent = (change / lastData.open) * 100;
            setLegendData({
                time: lastData.time,
                open: lastData.open,
                high: lastData.high,
                low: lastData.low,
                close: lastData.close,
                volume: lastData.volume,
                change,
                changePercent,
            });
        }

        // Fit content to show all data
        chart.timeScale().fitContent();

        // Handle resize
        const handleResize = () => {
            if (chartContainerRef.current) {
                chart.applyOptions({
                    width: chartContainerRef.current.clientWidth,
                    height: isFullscreen ? window.innerHeight - 100 : height,
                });
            }
            if (rsiChartRef.current && rsiContainerRef.current) {
                rsiChartRef.current.applyOptions({
                    width: rsiContainerRef.current.clientWidth,
                });
            }
            if (macdChartRef.current && macdContainerRef.current) {
                macdChartRef.current.applyOptions({
                    width: macdContainerRef.current.clientWidth,
                });
            }
        };

        window.addEventListener('resize', handleResize);

        return () => {
            window.removeEventListener('resize', handleResize);
            if (chartRef.current) {
                try {
                    chartRef.current.remove();
                } catch (error) {
                    // Chart already removed, ignore error
                }
                chartRef.current = null;
            }
            if (rsiChartRef.current) {
                try {
                    rsiChartRef.current.remove();
                } catch (error) {
                    // Chart already removed
                }
                rsiChartRef.current = null;
            }
            if (macdChartRef.current) {
                try {
                    macdChartRef.current.remove();
                } catch (error) {
                    // Chart already removed
                }
                macdChartRef.current = null;
            }
        };
    }, [
        data,
        height,
        isFullscreen,
        showVolume,
        showSMA20,
        showSMA50,
        showSMA200,
        showRSI,
        showMACD,
        showBB,
    ]);

    const toggleFullscreen = () => {
        setIsFullscreen(!isFullscreen);
    };

    const latestPrice = data.length > 0 ? data[data.length - 1] : null;
    const priceChange = latestPrice ? latestPrice.close - latestPrice.open : 0;
    const priceChangePercent = latestPrice
        ? (priceChange / latestPrice.open) * 100
        : 0;

    return (
        <div
            className={`w-full ${isFullscreen ? 'fixed inset-0 z-50 overflow-hidden bg-background p-4' : ''}`}
        >
            {/* Header Section */}
            <div className="mb-3 flex items-center justify-between rounded-t-lg border border-b-0 bg-card p-3">
                <div className="flex items-center gap-4">
                    {/* Symbol and Price Info */}
                    <div>
                        <div className="flex items-center gap-2">
                            <h2 className="text-2xl font-bold">{symbol}</h2>
                            {loading && (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            )}
                        </div>
                        {latestPrice && (
                            <div className="flex items-baseline gap-2">
                                <span className="text-2xl font-bold">
                                    {latestPrice.close.toFixed(2)}
                                </span>
                                <span
                                    className={`text-sm font-semibold ${priceChange >= 0 ? 'text-green-600 dark:text-green-500' : 'text-red-600 dark:text-red-500'}`}
                                >
                                    {priceChange >= 0 ? '▲' : '▼'}{' '}
                                    {priceChange >= 0 ? '+' : ''}
                                    {priceChange.toFixed(2)} (
                                    {priceChangePercent.toFixed(2)}%)
                                </span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Controls */}
                <div className="flex items-center gap-2">
                    <Select value={timeframe} onValueChange={setTimeframe}>
                        <SelectTrigger className="w-[110px]">
                            <SelectValue placeholder="Period" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="30">1M</SelectItem>
                            <SelectItem value="90">3M</SelectItem>
                            <SelectItem value="180">6M</SelectItem>
                            <SelectItem value="365">1Y</SelectItem>
                            <SelectItem value="1095">3Y</SelectItem>
                        </SelectContent>
                    </Select>

                    <Button
                        variant="outline"
                        size="icon"
                        onClick={toggleFullscreen}
                        title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                    >
                        {isFullscreen ? (
                            <Minimize2 className="h-4 w-4" />
                        ) : (
                            <Maximize2 className="h-4 w-4" />
                        )}
                    </Button>
                </div>
            </div>

            {/* Main Content Area */}
            <div className="flex gap-0">
                {/* Chart Area */}
                <div className="flex-1 rounded-b-lg border bg-card">
                    <div className="border-b bg-muted/30 px-3 py-2">
                        {/* Indicator Buttons */}
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="flex items-center gap-1">
                                <Layers className="h-4 w-4 text-muted-foreground" />
                                <span className="text-xs font-medium text-muted-foreground">
                                    Indicators:
                                </span>
                            </div>

                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setShowIndicatorDialog(true)}
                                className="h-7 text-xs font-semibold"
                            >
                                <Layers className="mr-1 h-3 w-3" />
                                Indicators
                            </Button>
                            <Button
                                variant={showVolume ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => setShowVolume(!showVolume)}
                                className="h-7 text-xs"
                            >
                                <BarChart3 className="mr-1 h-3 w-3" />
                                Volume
                            </Button>
                            <Button
                                variant={showSMA20 ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => setShowSMA20(!showSMA20)}
                                className={`h-7 text-xs ${showSMA20 ? 'bg-amber-500 hover:bg-amber-600' : ''}`}
                            >
                                <TrendingUp className="mr-1 h-3 w-3" />
                                SMA 20
                            </Button>
                            <Button
                                variant={showSMA50 ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => setShowSMA50(!showSMA50)}
                                className={`h-7 text-xs ${showSMA50 ? 'bg-blue-500 hover:bg-blue-600' : ''}`}
                            >
                                <TrendingUp className="mr-1 h-3 w-3" />
                                SMA 50
                            </Button>
                            <Button
                                variant={showSMA200 ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => setShowSMA200(!showSMA200)}
                                className={`h-7 text-xs ${showSMA200 ? 'bg-violet-500 hover:bg-violet-600' : ''}`}
                            >
                                <TrendingUp className="mr-1 h-3 w-3" />
                                SMA 200
                            </Button>
                            <Button
                                variant={showBB ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => setShowBB(!showBB)}
                                className={`h-7 text-xs ${showBB ? 'bg-cyan-500 hover:bg-cyan-600' : ''}`}
                            >
                                <Activity className="mr-1 h-3 w-3" />
                                Bollinger Bands
                            </Button>
                            <Button
                                variant={showRSI ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => setShowRSI(!showRSI)}
                                className={`h-7 text-xs ${showRSI ? 'bg-emerald-500 hover:bg-emerald-600' : ''}`}
                            >
                                <Activity className="mr-1 h-3 w-3" />
                                RSI
                            </Button>
                            <Button
                                variant={showMACD ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => setShowMACD(!showMACD)}
                                className={`h-7 text-xs ${showMACD ? 'bg-pink-500 hover:bg-pink-600' : ''}`}
                            >
                                <Activity className="mr-1 h-3 w-3" />
                                MACD
                            </Button>
                        </div>
                    </div>

                    {/* Legend Bar */}
                    {legendData && (
                        <div className="border-b bg-muted/20 px-3 py-2">
                            <div className="flex flex-wrap items-center gap-4 text-xs">
                                <div className="flex items-center gap-1.5">
                                    <span className="font-medium text-muted-foreground">
                                        {legendData.time}
                                    </span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <span className="text-muted-foreground">
                                        O:
                                    </span>
                                    <span className="font-semibold">
                                        {legendData.open.toFixed(2)}
                                    </span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <span className="text-muted-foreground">
                                        H:
                                    </span>
                                    <span className="font-semibold text-green-600 dark:text-green-500">
                                        {legendData.high.toFixed(2)}
                                    </span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <span className="text-muted-foreground">
                                        L:
                                    </span>
                                    <span className="font-semibold text-red-600 dark:text-red-500">
                                        {legendData.low.toFixed(2)}
                                    </span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <span className="text-muted-foreground">
                                        C:
                                    </span>
                                    <span className="font-semibold">
                                        {legendData.close.toFixed(2)}
                                    </span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <span className="text-muted-foreground">
                                        Vol:
                                    </span>
                                    <span className="font-semibold">
                                        {(legendData.volume / 1000).toFixed(1)}K
                                    </span>
                                </div>
                                <div className="ml-auto flex items-center gap-1">
                                    <Activity className="h-3 w-3 text-muted-foreground" />
                                    <span
                                        className={`font-semibold ${legendData.change >= 0 ? 'text-green-600 dark:text-green-500' : 'text-red-600 dark:text-red-500'}`}
                                    >
                                        {legendData.change >= 0 ? '+' : ''}
                                        {legendData.change.toFixed(2)} (
                                        {legendData.changePercent.toFixed(2)}%)
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Chart Container */}
                    <div className="relative p-2">
                        <div ref={chartContainerRef} className="w-full" />

                        {data.length === 0 && !loading && (
                            <div className="flex h-[400px] items-center justify-center text-muted-foreground">
                                <div className="text-center">
                                    <BarChart3 className="mx-auto mb-2 h-12 w-12 opacity-20" />
                                    <p>No data available for {symbol}</p>
                                    <p className="text-xs">
                                        Try selecting a different timeframe
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* RSI Indicator Panel */}
                    {showRSI && data.length > 0 && (
                        <div className="border-t p-2">
                            <div className="mb-1 text-xs font-medium text-muted-foreground">
                                RSI (14)
                            </div>
                            <div ref={rsiContainerRef} className="w-full" />
                        </div>
                    )}

                    {/* MACD Indicator Panel */}
                    {showMACD && data.length > 0 && (
                        <div className="border-t p-2">
                            <div className="mb-1 text-xs font-medium text-muted-foreground">
                                MACD (12, 26, 9)
                            </div>
                            <div ref={macdContainerRef} className="w-full" />
                        </div>
                    )}

                    {/* Footer Info */}
                    <div className="border-t bg-muted/10 px-3 py-2">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <div className="flex items-center gap-4">
                                <span>
                                    💡 Scroll to zoom • Drag to pan •
                                    Double-click to reset
                                </span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="rounded-sm bg-green-500/20 px-1.5 py-0.5 text-green-700 dark:text-green-400">
                                    Real-time
                                </span>
                                {data.length > 0 && (
                                    <span>{data.length} candles</span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Indicator Selection Dialog */}
            <Dialog
                open={showIndicatorDialog}
                onOpenChange={setShowIndicatorDialog}
            >
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Indicators</DialogTitle>
                    </DialogHeader>

                    {/* Search Box */}
                    <div className="relative">
                        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            type="text"
                            placeholder="Search"
                            value={indicatorSearch}
                            onChange={(e) => setIndicatorSearch(e.target.value)}
                            className="pl-9"
                        />
                    </div>

                    {/* Indicator List */}
                    <div className="h-[400px] overflow-y-auto pr-4">
                        <div className="space-y-1">
                            {filteredIndicators.length > 0 ? (
                                filteredIndicators.map((indicator) => (
                                    <div
                                        key={indicator.id}
                                        className="group flex items-center justify-between rounded-md p-2 hover:bg-accent"
                                    >
                                        <div
                                            className="flex flex-1 cursor-pointer items-center gap-2"
                                            onClick={() =>
                                                handleIndicatorClick(
                                                    indicator.id,
                                                )
                                            }
                                        >
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    toggleFavorite(
                                                        indicator.id,
                                                    );
                                                }}
                                                className="rounded p-1 hover:bg-muted"
                                                title={`${
                                                    favoriteIndicators.includes(
                                                        indicator.id,
                                                    )
                                                        ? 'Remove from'
                                                        : 'Add to'
                                                } favorites`}
                                            >
                                                <Star
                                                    className={`h-4 w-4 ${
                                                        favoriteIndicators.includes(
                                                            indicator.id,
                                                        )
                                                            ? 'fill-yellow-400 text-yellow-400'
                                                            : 'text-muted-foreground'
                                                    }`}
                                                />
                                            </button>
                                            <div className="flex-1">
                                                <div className="font-medium">
                                                    {indicator.name}
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    {indicator.category}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="py-8 text-center text-sm text-muted-foreground">
                                    No indicators found
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Footer Info */}
                    <div className="border-t pt-3 text-xs text-muted-foreground">
                        <p>
                            {filteredIndicators.length} indicator
                            {filteredIndicators.length !== 1 ? 's' : ''}{' '}
                            available
                        </p>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
