import { useEffect, useRef, useState } from 'react';
import { createChart, IChartApi, ISeriesApi, CandlestickData, LineData } from 'lightweight-charts';
import { RandomDataFeed, CandlestickData as FeedData } from '../data/randomFeed';
import { calculateSMA } from '../indicators/sma';
import { calculateEMA } from '../indicators/ema';
import { calculateBollingerBands } from '../indicators/bollinger';
import { calculateRSI } from '../indicators/rsi';
import { PriceAlertsTool } from '../drawingTools/priceAlerts';
import './TabLightFull.css';

export default function TabLightFull() {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candlestickSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const smaSeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const emaSeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const bbUpperSeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const bbLowerSeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const rsiSeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const dataFeedRef = useRef<RandomDataFeed | null>(null);
  const ltpPriceLineRef = useRef<any>(null);
  const lastOpenRef = useRef<number>(0);
  const priceAlertsRef = useRef<PriceAlertsTool | null>(null);
  const [indicators, setIndicators] = useState({
    sma: true,
    ema: true,
    bollinger: false,
    rsi: false,
  });

  useEffect(() => {
    if (!chartContainerRef.current) return;

    // Create chart with proper dimensions
    const container = chartContainerRef.current;
    const width = container.clientWidth || container.offsetWidth || 800;
    const height = container.clientHeight || container.offsetHeight || 600;
    
    const chart = createChart(container, {
      width: width,
      height: height,
      layout: {
        background: { color: '#000000' },
        textColor: '#d1d5db',
      },
      grid: {
        vertLines: { color: '#1a1a1a' },
        horzLines: { color: '#1a1a1a' },
      },
      crosshair: {
        mode: 1, // Normal crosshair mode
        vertLine: {
          color: '#758696',
          width: 1,
          style: 0,
          labelVisible: true,
        },
        horzLine: {
          color: '#758696',
          width: 1,
          style: 0,
          labelVisible: true,
        },
      },
      timeScale: {
        timeVisible: true,
        secondsVisible: false,
      },
    });

    chartRef.current = chart;

    // Create candlestick series
    const candlestickSeries = chart.addCandlestickSeries({
      upColor: '#26a69a',
      downColor: '#ef5350',
      borderVisible: false,
      wickUpColor: '#26a69a',
      wickDownColor: '#ef5350',
      priceFormat: {
        type: 'price',
        precision: 2,
        minMove: 0.01,
      },
    });
    candlestickSeriesRef.current = candlestickSeries;

    // Create indicator series
    const smaSeries = chart.addLineSeries({
      color: '#2962ff',
      lineWidth: 2,
      title: 'SMA 20',
    });
    smaSeriesRef.current = smaSeries;

    const emaSeries = chart.addLineSeries({
      color: '#ff6d00',
      lineWidth: 2,
      title: 'EMA 20',
    });
    emaSeriesRef.current = emaSeries;

    const bbUpperSeries = chart.addLineSeries({
      color: '#9c27b0',
      lineWidth: 1,
      lineStyle: 2,
      title: 'BB Upper',
    });
    bbUpperSeriesRef.current = bbUpperSeries;

    const bbLowerSeries = chart.addLineSeries({
      color: '#9c27b0',
      lineWidth: 1,
      lineStyle: 2,
      title: 'BB Lower',
    });
    bbLowerSeriesRef.current = bbLowerSeries;

    // RSI series (separate price scale)
    chart.priceScale('right').applyOptions({
      visible: true,
      scaleMargins: {
        top: 0.1,
        bottom: 0.1,
      },
    });
    const rsiSeries = chart.addLineSeries({
      color: '#ff9800',
      lineWidth: 2,
      title: 'RSI',
      priceScaleId: 'right',
      priceFormat: {
        type: 'price',
        precision: 2,
        minMove: 0.01,
      },
    });
    rsiSeriesRef.current = rsiSeries;

    // Initialize data feed
    const dataFeed = new RandomDataFeed({ initialValue: 1200 });
    dataFeedRef.current = dataFeed;

    const initialData = dataFeed.generateInitialData(2500);
    const candlestickData: CandlestickData[] = initialData.map((d) => ({
      time: (d.Date / 1000) as any,
      open: d.Open,
      high: d.High,
      low: d.Low,
      close: d.Close,
    }));

    candlestickSeries.setData(candlestickData);

    // Initialize price alerts tool
    priceAlertsRef.current = new PriceAlertsTool(chart, candlestickSeries);

    // Add LTP price line - wait for chart to render
    setTimeout(() => {
      const lastCandle = candlestickData[candlestickData.length - 1];
      lastOpenRef.current = lastCandle.open;
      if (candlestickSeriesRef.current) {
        ltpPriceLineRef.current = candlestickSeriesRef.current.createPriceLine({
          price: lastCandle.close,
          color: '#ffffff',
          lineWidth: 2,
          lineStyle: 2, // dashed
          axisLabelVisible: true,
          title: lastCandle.close.toFixed(2),
        });
      }
    }, 100);

    // Calculate indicators
    const closes = initialData.map((d) => d.Close);
    const sma20 = calculateSMA(closes, 20);
    const ema20 = calculateEMA(closes, 20);
    const bb = calculateBollingerBands(closes, 20, 2);
    const rsi = calculateRSI(closes, 14);

    const smaData: LineData[] = initialData.map((d, i) => ({
      time: (d.Date / 1000) as any,
      value: sma20[i],
    }));

    const emaData: LineData[] = initialData.map((d, i) => ({
      time: (d.Date / 1000) as any,
      value: ema20[i],
    }));

    const bbUpperData: LineData[] = initialData.map((d, i) => ({
      time: (d.Date / 1000) as any,
      value: bb.upper[i],
    }));

    const bbLowerData: LineData[] = initialData.map((d, i) => ({
      time: (d.Date / 1000) as any,
      value: bb.lower[i],
    }));

    const rsiData: LineData[] = initialData.map((d, i) => ({
      time: (d.Date / 1000) as any,
      value: rsi[i],
    }));

    smaSeries.setData(smaData);
    emaSeries.setData(emaData);
    bbUpperSeries.setData(bbUpperData);
    bbLowerSeries.setData(bbLowerData);
    rsiSeries.setData(rsiData);

    // Update indicators visibility
    smaSeries.applyOptions({ visible: indicators.sma });
    emaSeries.applyOptions({ visible: indicators.ema });
    bbUpperSeries.applyOptions({ visible: indicators.bollinger });
    bbLowerSeries.applyOptions({ visible: indicators.bollinger });
    rsiSeries.applyOptions({ visible: indicators.rsi });

    // Start live updates
    let closesArray = [...closes];

    dataFeed.start((newPoint: FeedData) => {
      closesArray.push(newPoint.Close);

      // Update candlestick
      const candleData: CandlestickData = {
        time: (newPoint.Date / 1000) as any,
        open: newPoint.Open,
        high: newPoint.High,
        low: newPoint.Low,
        close: newPoint.Close,
      };

      // Check if new candle or update existing
      const lastCandle = candlestickData[candlestickData.length - 1];
      if (lastCandle.time === candleData.time) {
        candlestickSeries.update(candleData);
      } else {
        candlestickSeries.update(candleData);
        candlestickData.push(candleData);
        lastOpenRef.current = candleData.open;
      }

      // Update LTP price line
      if (candlestickSeriesRef.current) {
        if (ltpPriceLineRef.current) {
          candlestickSeriesRef.current.removePriceLine(ltpPriceLineRef.current);
        }
        const color = newPoint.Close < lastOpenRef.current ? '#ef5350' : '#26a69a';
        ltpPriceLineRef.current = candlestickSeriesRef.current.createPriceLine({
          price: newPoint.Close,
          color: color,
          lineWidth: 2,
          lineStyle: 2, // dashed
          axisLabelVisible: true,
          title: newPoint.Close.toFixed(2),
        });
      }

      // Update indicators
      if (closesArray.length >= 20) {
        const newSMA = calculateSMA(closesArray, 20);
        smaSeries.update({
          time: candleData.time,
          value: newSMA[newSMA.length - 1],
        });
      }

      if (closesArray.length >= 20) {
        const newEMA = calculateEMA(closesArray, 20);
        emaSeries.update({
          time: candleData.time,
          value: newEMA[newEMA.length - 1],
        });
      }

      if (closesArray.length >= 20) {
        const newBB = calculateBollingerBands(closesArray, 20, 2);
        bbUpperSeries.update({
          time: candleData.time,
          value: newBB.upper[newBB.upper.length - 1],
        });
        bbLowerSeries.update({
          time: candleData.time,
          value: newBB.lower[newBB.lower.length - 1],
        });
      }

      if (closesArray.length >= 14) {
        const newRSI = calculateRSI(closesArray, 14);
        rsiSeries.update({
          time: candleData.time,
          value: newRSI[newRSI.length - 1],
        });
      }
    });

    // Handle resize
    const handleResize = () => {
      if (chartContainerRef.current && chart) {
        const width = chartContainerRef.current.clientWidth;
        const height = chartContainerRef.current.clientHeight;
        chart.applyOptions({
          width: width || 800,
          height: height || 600,
        });
      }
    };

    // Initial resize to set proper dimensions
    setTimeout(handleResize, 0);
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      dataFeed.stop();
      chart.remove();
      if (chartContainerRef.current) {
        chartContainerRef.current.innerHTML = '';
      }
    };
  }, []);

  // Update indicator visibility
  useEffect(() => {
    if (smaSeriesRef.current) {
      smaSeriesRef.current.applyOptions({ visible: indicators.sma });
    }
    if (emaSeriesRef.current) {
      emaSeriesRef.current.applyOptions({ visible: indicators.ema });
    }
    if (bbUpperSeriesRef.current && bbLowerSeriesRef.current) {
      bbUpperSeriesRef.current.applyOptions({ visible: indicators.bollinger });
      bbLowerSeriesRef.current.applyOptions({ visible: indicators.bollinger });
    }
    if (rsiSeriesRef.current) {
      rsiSeriesRef.current.applyOptions({ visible: indicators.rsi });
    }
  }, [indicators]);

  const handleAddPriceAlert = () => {
    if (priceAlertsRef.current && candlestickSeriesRef.current) {
      const lastCandle = candlestickSeriesRef.current.data().slice(-1)[0];
      if (lastCandle) {
        priceAlertsRef.current.addAlert((lastCandle as any).close);
      }
    }
  };

  return (
    <div className="tab-light-full">
      <div className="controls">
        <div className="controls-section">
          <span className="section-label">Indicators:</span>
          <label>
            <input
              type="checkbox"
              checked={indicators.sma}
              onChange={(e) => setIndicators({ ...indicators, sma: e.target.checked })}
            />
            SMA 20
          </label>
          <label>
            <input
              type="checkbox"
              checked={indicators.ema}
              onChange={(e) => setIndicators({ ...indicators, ema: e.target.checked })}
            />
            EMA 20
          </label>
          <label>
            <input
              type="checkbox"
              checked={indicators.bollinger}
              onChange={(e) => setIndicators({ ...indicators, bollinger: e.target.checked })}
            />
            Bollinger Bands
          </label>
          <label>
            <input
              type="checkbox"
              checked={indicators.rsi}
              onChange={(e) => setIndicators({ ...indicators, rsi: e.target.checked })}
            />
            RSI
          </label>
        </div>
        <div className="controls-section">
          <span className="section-label">Tools:</span>
          <button onClick={handleAddPriceAlert} title="Add a price alert at current price">
            🔔 Add Price Alert
          </button>
          <button
            onClick={() => {
              priceAlertsRef.current?.clear();
            }}
            title="Clear all alerts"
          >
            🗑️ Clear Alerts
          </button>
        </div>
        <div className="controls-section">
          <a
            href="https://tradingview.github.io/lightweight-charts/plugin-examples/"
            target="_blank"
            rel="noopener noreferrer"
            className="capabilities-link"
            title="View full capabilities and plugin ecosystem"
          >
            🔌 View Plugin Examples
          </a>
        </div>
      </div>
      <div className="content">
        <div ref={chartContainerRef} className="chart-container" />
      </div>
    </div>
  );
}

