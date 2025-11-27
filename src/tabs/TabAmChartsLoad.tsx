import { useEffect, useRef, useState } from 'react';
import * as am5 from '@amcharts/amcharts5';
import * as am5xy from '@amcharts/amcharts5/xy';
import * as am5stock from '@amcharts/amcharts5/stock';
import { RandomDataFeed } from '../data/randomFeed';
import { PerformanceMonitor } from '../utils/performance';
import './TabAmChartsLoad.css';

interface ChartInstance {
  root: am5.Root;
  stockChart: am5stock.StockChart;
  valueSeries: am5xy.CandlestickSeries;
  valueAxis: am5xy.ValueAxis<am5xy.AxisRendererY>;
  currentValueDataItem: any;
  container: HTMLDivElement;
  lastValue: number;
  lastDate: number | null;
  symbol: string;
  previousValue: number;
  previousDate: number | null;
}

const STORAGE_KEY = 'amcharts-count';

export default function TabAmChartsLoad() {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartsRef = useRef<ChartInstance[]>([]);
  const performanceMonitorRef = useRef<PerformanceMonitor | null>(null);
  
  // Load saved chart count from localStorage
  const savedCount = parseInt(localStorage.getItem(STORAGE_KEY) || '50', 10);
  const initialCount = Math.max(10, Math.min(500, savedCount));
  
  const [chartCount, setChartCount] = useState(initialCount);
  const [chartCountInput, setChartCountInput] = useState(initialCount.toString());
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
        instance.root.dispose();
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
        const symbol = String.fromCharCode(65 + (i % 26)); // A, B, C, etc.
        labelContainer.textContent = symbol;
        chartContainer.appendChild(labelContainer);
        
        const chartWrapper = document.createElement('div');
        chartWrapper.className = 'chart-wrapper';
        chartWrapper.id = `amchart-${i}`;
        chartContainer.appendChild(chartWrapper);
        
        grid.appendChild(chartContainer);

        // Create individual data feed with randomized initial value
        const randomInitialValue = 1000 + Math.random() * 500; // Random between 1000-1500
        const dataFeed = new RandomDataFeed({ initialValue: randomInitialValue });
        const initialData = dataFeed.generateInitialData(100);

        // Create root
        const root = am5.Root.new(chartWrapper.id);

        // Create stock chart
        const stockChart = root.container.children.push(
          am5stock.StockChart.new(root, {
            paddingRight: 0,
          })
        );

        // Create main panel
        const mainPanel = stockChart.panels.push(
          am5stock.StockPanel.new(root, {
            wheelY: 'zoomX',
            panX: true,
            panY: true,
          })
        );

        // Set global number format
        root.numberFormatter.set('numberFormat', '#,###.00');

        // Create value axis
        const valueAxis = mainPanel.yAxes.push(
          am5xy.ValueAxis.new(root, {
            renderer: am5xy.AxisRendererY.new(root, {
              pan: 'zoom',
            }),
            extraMin: 0.1,
            tooltip: am5.Tooltip.new(root, {}),
            numberFormat: '#,###.00',
            extraTooltipPrecision: 2,
          })
        );

        // Add range which will show current value (LTP)
        const currentValueDataItem = valueAxis.createAxisRange(valueAxis.makeDataItem({ value: 0 }));
        const currentLabel = currentValueDataItem.get('label');
        if (currentLabel) {
          currentLabel.setAll({
            fill: am5.color(0xffffff),
            background: am5.Rectangle.new(root, { fill: am5.color(0x000000) }),
          });
        }

        const currentGrid = currentValueDataItem.get('grid');
        if (currentGrid) {
          currentGrid.setAll({ strokeOpacity: 0.5, strokeDasharray: [2, 5] });
        }

        // Create date axis
        const dateAxis = mainPanel.xAxes.push(
          am5xy.GaplessDateAxis.new(root, {
            extraMax: 0.1,
            baseInterval: {
              timeUnit: 'minute',
              count: 1,
            },
            renderer: am5xy.AxisRendererX.new(root, {
              pan: 'zoom',
            }),
          })
        );

        // Create candlestick series
        const valueSeries = mainPanel.series.push(
          am5xy.CandlestickSeries.new(root, {
            turboMode: true,
            name: symbol,
            clustered: false,
            valueXField: 'Date',
            valueYField: 'Close',
            highValueYField: 'High',
            lowValueYField: 'Low',
            openValueYField: 'Open',
            calculateAggregates: true,
            xAxis: dateAxis,
            yAxis: valueAxis,
          })
        );

        stockChart.set('stockSeries', valueSeries);

        // Set initial data
        valueSeries.data.setAll(initialData);

        // Initialize LTP with first value
        const initialValue = initialData[initialData.length - 1].Close;
        if (currentValueDataItem) {
          currentValueDataItem.set('value', initialValue);
          const currentLabel = currentValueDataItem.get('label');
          if (currentLabel) {
            currentLabel.set('text', stockChart.getNumberFormatter().format(initialValue));
          }
        }

        chartsRef.current.push({
          root,
          stockChart,
          valueSeries,
          valueAxis: valueAxis as am5xy.ValueAxis<am5xy.AxisRendererY>,
          currentValueDataItem,
          container: chartContainer,
          lastValue: initialData[initialData.length - 1].Close,
          lastDate: initialData[initialData.length - 1].Date,
          symbol,
          previousValue: initialData[initialData.length - 1].Close,
          previousDate: initialData[initialData.length - 1].Date,
        });
      }
    };

    createCharts(chartCount);

    // Start updates (exact amCharts logic) - individual per chart
    let updateInterval: number | null = null;

    const startUpdates = () => {
      if (updateInterval !== null) {
        clearInterval(updateInterval);
      }

      updateInterval = window.setInterval(() => {
        if (isPaused) return;

        const date = Date.now();

        chartsRef.current.forEach((instance) => {
          const lastDataObject = instance.valueSeries.data.getIndex(instance.valueSeries.data.length - 1) as any;
          if (!lastDataObject) return;

          const previousDate = instance.previousDate || lastDataObject.Date;
          const previousValue = instance.previousValue || lastDataObject.Close;

          let newValue = am5.math.round(
            previousValue + (Math.random() < 0.5 ? 1 : -1) * Math.random() * 2,
            2
          );

          let high = lastDataObject.High;
          let low = lastDataObject.Low;
          let open = lastDataObject.Open;

          // Check if minute changed (exact amCharts logic)
          if (am5.time.checkChange(date, previousDate, 'minute')) {
            open = newValue;
            high = newValue;
            low = newValue;

            const dObj1 = {
              Date: date,
              Close: newValue,
              Open: newValue,
              Low: newValue,
              High: newValue,
            };

            instance.valueSeries.data.push(dObj1);
            instance.lastDate = date;
            instance.previousDate = date;
          } else {
            if (newValue > high) {
              high = newValue;
            }
            if (newValue < low) {
              low = newValue;
            }

            const dObj2 = {
              Date: date,
              Close: newValue,
              Open: open,
              Low: low,
              High: high,
            };

            instance.valueSeries.data.setIndex(instance.valueSeries.data.length - 1, dObj2);
          }

          instance.lastValue = newValue;
          instance.previousValue = newValue;

          // Update current value (LTP) - no animation
          if (instance.currentValueDataItem) {
            const currentLabel = instance.currentValueDataItem.get('label');
            if (currentLabel) {
              instance.currentValueDataItem.set('value', newValue);
              currentLabel.set('text', instance.stockChart.getNumberFormatter().format(newValue));
              const bg = currentLabel.get('background');
              if (bg) {
                if (newValue < open) {
                  bg.set('fill', instance.root.interfaceColors.get('negative'));
                } else {
                  bg.set('fill', instance.root.interfaceColors.get('positive'));
                }
              }
            }
          }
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
        instance.root.dispose();
      });
      chartsRef.current = [];
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
    };
  }, [chartCount, isPaused]);

  return (
    <div className="tab-amcharts-load">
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

