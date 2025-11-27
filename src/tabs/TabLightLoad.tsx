import { useEffect, useRef, useState } from 'react';
import { createChart, IChartApi, ISeriesApi, CandlestickData, LineData } from 'lightweight-charts';
import { RandomDataFeed, CandlestickData as FeedData } from '../data/randomFeed';
import { PerformanceMonitor } from '../utils/performance';
import { calculateSMA } from '../indicators/sma';
import { calculateEMA } from '../indicators/ema';
import { calculateBollingerBands } from '../indicators/bollinger';
import { calculateRSI } from '../indicators/rsi';
import './TabLightLoad.css';

interface ChartInstance {
  chart: IChartApi;
  series: ISeriesApi<'Candlestick'>;
  indicatorSeries?: ISeriesApi<'Line'>;
  container: HTMLDivElement;
  data: CandlestickData[];
  lastValue: number;
  dataFeed: RandomDataFeed;
  symbol: string;
  previousValue: number;
  previousDate: number | null;
  ltpPriceLine: any;
  lastOpen: number;
  indicatorType: 'sma' | 'ema' | 'bb' | 'rsi' | null;
}

const STORAGE_KEY = 'lightweight-charts-count';
const STORAGE_KEY_INDICATORS = 'lightweight-charts-indicators';

export default function TabLightLoad() {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartsRef = useRef<ChartInstance[]>([]);
  const performanceMonitorRef = useRef<PerformanceMonitor | null>(null);
  
  // Load saved chart count from localStorage
  const savedCount = parseInt(localStorage.getItem(STORAGE_KEY) || '100', 10);
  const initialCount = Math.max(10, Math.min(500, savedCount));
  
  // Load saved indicators setting from localStorage (default: true)
  const savedIndicators = localStorage.getItem(STORAGE_KEY_INDICATORS);
  const initialIndicators = savedIndicators === null ? true : savedIndicators === 'true';
  
  const [chartCount, setChartCount] = useState(initialCount);
  const [chartCountInput, setChartCountInput] = useState(initialCount.toString());
  const [enableIndicators, setEnableIndicators] = useState(initialIndicators);
  const [isPaused, setIsPaused] = useState(false);
  const [metrics, setMetrics] = useState({
    fps: 0,
    heapUsed: 0,
    heapTotal: 0,
  });

  useEffect(() => {
    if (!containerRef.current) return;

    // Initialize performance monitor
    const monitor = new PerformanceMonitor((m) => {
      setMetrics(m);
    });
    monitor.start();
    performanceMonitorRef.current = monitor;

    // No shared data feed - each chart will have its own

    // Create charts
    const createCharts = (count: number) => {
      // Clean up existing charts
      chartsRef.current.forEach((instance) => {
        instance.chart.remove();
      });
      chartsRef.current = [];

      // Clean up existing grid
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }

      // Create grid
      const grid = document.createElement('div');
      grid.className = 'charts-grid';
      containerRef.current!.appendChild(grid);

      // Calculate grid dimensions - 3 columns
      const cols = 3;

      for (let i = 0; i < count; i++) {
        const chartContainer = document.createElement('div');
        chartContainer.className = 'chart-item';
        chartContainer.style.width = `${100 / cols}%`;
        
        // Add label container
        const labelContainer = document.createElement('div');
        labelContainer.className = 'chart-label';
        labelContainer.textContent = String.fromCharCode(65 + (i % 26)); // A, B, C, etc.
        chartContainer.appendChild(labelContainer);
        
        const chartWrapper = document.createElement('div');
        chartWrapper.className = 'chart-wrapper';
        chartContainer.appendChild(chartWrapper);
        
        grid.appendChild(chartContainer);

        // Create individual data feed with randomized initial value
        const randomInitialValue = 1000 + Math.random() * 500; // Random between 1000-1500
        const dataFeed = new RandomDataFeed({ initialValue: randomInitialValue });
        const initialData = dataFeed.generateInitialData(100);
        const chartData: CandlestickData[] = initialData.map((d) => ({
          time: (d.Date / 1000) as any,
          open: d.Open,
          high: d.High,
          low: d.Low,
          close: d.Close,
        }));

        const chart = createChart(chartWrapper, {
          width: chartWrapper.clientWidth,
          height: chartWrapper.clientHeight,
          layout: {
            background: { color: '#000000' },
            textColor: '#d1d5db',
          },
          grid: {
            vertLines: { visible: false },
            horzLines: { visible: false },
          },
          rightPriceScale: {
            visible: true,
            borderColor: '#1a1a1a',
          },
          timeScale: {
            visible: false,
          },
          crosshair: {
            mode: 0,
          },
        });

        const series = chart.addCandlestickSeries({
          upColor: '#26a69a',
          downColor: '#ef5350',
          borderVisible: false,
          wickUpColor: '#26a69a',
          wickDownColor: '#ef5350',
        });

        series.setData(chartData);

        // Add random indicator to each chart (if enabled)
        let indicatorSeries: ISeriesApi<'Line'> | undefined;
        let indicatorType: 'sma' | 'ema' | 'bb' | 'rsi' | null = null;

        if (enableIndicators) {
          const closes = initialData.map((d) => d.Close);
          const indicatorTypes: Array<'sma' | 'ema' | 'bb' | 'rsi'> = ['sma', 'ema', 'bb', 'rsi'];
          indicatorType = indicatorTypes[i % indicatorTypes.length];

          if (indicatorType === 'sma' && closes.length >= 20) {
          const sma = calculateSMA(closes, 20);
          const indicatorData: LineData[] = initialData.map((d, idx) => ({
            time: (d.Date / 1000) as any,
            value: sma[idx],
          }));
          indicatorSeries = chart.addLineSeries({
            color: '#2962ff',
            lineWidth: 1,
            title: 'SMA 20',
            visible: true,
          });
          indicatorSeries.setData(indicatorData);
        } else if (indicatorType === 'ema' && closes.length >= 20) {
          const ema = calculateEMA(closes, 20);
          const indicatorData: LineData[] = initialData.map((d, idx) => ({
            time: (d.Date / 1000) as any,
            value: ema[idx],
          }));
          indicatorSeries = chart.addLineSeries({
            color: '#ff6d00',
            lineWidth: 1,
            title: 'EMA 20',
            visible: true,
          });
          indicatorSeries.setData(indicatorData);
        } else if (indicatorType === 'bb' && closes.length >= 20) {
          const bb = calculateBollingerBands(closes, 20, 2);
          const indicatorData: LineData[] = initialData.map((d, idx) => ({
            time: (d.Date / 1000) as any,
            value: bb.middle[idx],
          }));
          indicatorSeries = chart.addLineSeries({
            color: '#9c27b0',
            lineWidth: 1,
            title: 'BB Middle',
            visible: true,
          });
          indicatorSeries.setData(indicatorData);
        } else if (indicatorType === 'rsi' && closes.length >= 14) {
          const rsi = calculateRSI(closes, 14);
          const indicatorData: LineData[] = initialData.map((d, idx) => ({
            time: (d.Date / 1000) as any,
            value: rsi[idx],
          }));
          indicatorSeries = chart.addLineSeries({
            color: '#ff9800',
            lineWidth: 1,
            title: 'RSI',
            visible: true,
            priceScaleId: 'right',
          });
          chart.priceScale('right').applyOptions({ visible: true });
          indicatorSeries.setData(indicatorData);
          }
        }

        // Add LTP price line
        const lastCandle = chartData[chartData.length - 1];
        const ltpPriceLine = series.createPriceLine({
          price: lastCandle.close,
          color: '#ffffff',
          lineWidth: 2,
          lineStyle: 2, // dashed
          axisLabelVisible: true,
          title: lastCandle.close.toFixed(2),
        });

        const symbol = String.fromCharCode(65 + (i % 26));
        chartsRef.current.push({
          chart,
          series,
          indicatorSeries,
          container: chartContainer,
          data: chartData,
          lastValue: initialData[initialData.length - 1].Close,
          dataFeed,
          symbol,
          previousValue: initialData[initialData.length - 1].Close,
          previousDate: initialData[initialData.length - 1].Date,
          ltpPriceLine,
          lastOpen: initialData[initialData.length - 1].Open,
          indicatorType: indicatorType || null,
        });
      }

      // Handle resize
      const handleResize = () => {
        chartsRef.current.forEach((instance) => {
          const chartWrapper = instance.container.querySelector('.chart-wrapper') as HTMLElement;
          if (chartWrapper) {
            instance.chart.applyOptions({
              width: chartWrapper.clientWidth,
              height: chartWrapper.clientHeight,
            });
          }
        });
      };

      window.addEventListener('resize', handleResize);

      return () => {
        window.removeEventListener('resize', handleResize);
      };
    };

    createCharts(chartCount);

    // Generate next data point for individual chart
    const generateNextDataPoint = (instance: ChartInstance): FeedData | null => {
      const date = Date.now();
      let newValue: number;
      let open: number;
      let high: number;
      let low: number;

      if (instance.previousDate === null) {
        newValue = Math.round(instance.previousValue + (Math.random() < 0.5 ? 1 : -1) * Math.random() * 2);
        open = newValue;
        high = newValue;
        low = newValue;
        instance.previousDate = date;
      } else {
        const prevDateObj = new Date(instance.previousDate);
        const currDateObj = new Date(date);
        const minuteChanged =
          prevDateObj.getMinutes() !== currDateObj.getMinutes() ||
          prevDateObj.getHours() !== currDateObj.getHours() ||
          prevDateObj.getDate() !== currDateObj.getDate();

        if (minuteChanged) {
          newValue = Math.round(instance.previousValue + (Math.random() < 0.5 ? 1 : -1) * Math.random() * 2);
          open = newValue;
          high = newValue;
          low = newValue;
          instance.previousDate = date;
        } else {
          newValue = Math.round(instance.previousValue + (Math.random() < 0.5 ? 1 : -1) * Math.random() * 2);
          open = instance.previousValue;
          high = Math.max(instance.previousValue, newValue);
          low = Math.min(instance.previousValue, newValue);
        }
      }

      instance.previousValue = newValue;

      return {
        Date: date,
        Close: newValue,
        Open: open,
        Low: low,
        High: high,
      };
    };

    // Start updates
    let updateInterval: number | null = null;

    const startUpdates = () => {
      if (updateInterval !== null) {
        clearInterval(updateInterval);
      }

      updateInterval = window.setInterval(() => {
        if (isPaused) return;


        // Update each chart with its own data
        chartsRef.current.forEach((instance) => {
          const newPoint = generateNextDataPoint(instance);
          if (!newPoint) return;

          const candleData: CandlestickData = {
            time: (newPoint.Date / 1000) as any,
            open: newPoint.Open,
            high: newPoint.High,
            low: newPoint.Low,
            close: newPoint.Close,
          };

          const lastCandle = instance.data[instance.data.length - 1];
          const isNewCandle = !lastCandle || lastCandle.time !== candleData.time;
          
          if (isNewCandle) {
            instance.lastOpen = candleData.open;
            instance.series.update(candleData);
            instance.data.push(candleData);
            // Keep only last 100 points
            if (instance.data.length > 100) {
              instance.data.shift();
            }
          } else {
            instance.series.update(candleData);
            instance.data[instance.data.length - 1] = candleData;
          }

          instance.lastValue = newPoint.Close;

          // Update LTP price line
          if (instance.ltpPriceLine) {
            instance.series.removePriceLine(instance.ltpPriceLine);
          }
          const color = newPoint.Close < instance.lastOpen ? '#ef5350' : '#26a69a';
          instance.ltpPriceLine = instance.series.createPriceLine({
            price: newPoint.Close,
            color: color,
            lineWidth: 2,
            lineStyle: 2, // dashed
            axisLabelVisible: true,
            title: newPoint.Close.toFixed(2),
          });
        });
      }, 1000);
    };

    startUpdates();

    return () => {
      if (updateInterval !== null) {
        clearInterval(updateInterval);
      }
      monitor.stop();
      chartsRef.current.forEach((instance) => {
        instance.dataFeed.stop();
        instance.chart.remove();
      });
      chartsRef.current = [];
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
    };
  }, [chartCount, isPaused, enableIndicators]);

  return (
    <div className="tab-light-load">
      <div className="controls">
        <label>
          Chart Count:
          <input
            type="number"
            min="10"
            max="500"
            value={chartCountInput}
            onChange={(e) => setChartCountInput(e.target.value)}
          />
        </label>
        <button
          onClick={() => {
            const newCount = Math.max(10, Math.min(500, parseInt(chartCountInput) || 10));
            setChartCount(newCount);
            setChartCountInput(newCount.toString());
            // Save to localStorage
            localStorage.setItem(STORAGE_KEY, newCount.toString());
          }}
        >
          Apply
        </button>
        <button onClick={() => setIsPaused(!isPaused)}>
          {isPaused ? 'Resume' : 'Pause'}
        </button>
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: '16px' }}>
          <input
            type="checkbox"
            checked={enableIndicators}
            onChange={(e) => {
              const newValue = e.target.checked;
              setEnableIndicators(newValue);
              localStorage.setItem(STORAGE_KEY_INDICATORS, newValue.toString());
            }}
          />
          <span>Enable Indicators</span>
        </label>
      </div>
      <div className="metrics-panel">
        <div className="metric" title="Frames Per Second - Number of frames rendered per second. Target: 60 FPS. Compare with Chrome DevTools Performance tab">
          <span className="label">FPS:</span>
          <span className={`value ${metrics.fps === 60 ? 'fps-good' : metrics.fps >= 55 ? 'fps-ok' : metrics.fps < 24 ? 'fps-bad' : ''}`}>{metrics.fps}</span>
        </div>
        <div className="metric" title="Heap Memory - JavaScript heap memory usage. Compare with Chrome DevTools Memory tab → Heap Snapshot">
          <span className="label">Heap:</span>
          <span className="value">
            {metrics.heapUsed}MB / {metrics.heapTotal}MB
          </span>
        </div>
      </div>
      <div ref={containerRef} className="charts-container" />
    </div>
  );
}

