# Chart Benchmark Project

A high-performance benchmarking project comparing **Lightweight Charts** and **amCharts 5** with real-time data updates.

## Features

### Tab 1: Lightweight Charts – Full Features
- Fully functional candlestick chart with line overlays
- Technical indicators: SMA, EMA, Bollinger Bands, RSI
- Toggle indicators ON/OFF
- Price alerts drawing tool
- Real-time updates using shared data feed logic
- LTP (Last Traded Price) display with color coding
- Hover tooltips for detailed candle information

### Tab 2: Lightweight Charts – Load Test
- Default: **100 chart instances** with indicators enabled
- Configurable: 10 → 500 charts
- Toggle indicators ON/OFF (persisted to localStorage)
- Real-time updates on all charts
- Performance metrics: FPS (with color coding), Heap Memory
- Pause/Resume controls
- Chart count persisted to localStorage

### Tab 3: amCharts – Load Test
- Default: **50 chart instances** (no indicators)
- Configurable: 10 → 500 charts
- Real-time updates using exact amCharts demo logic
- Performance metrics: FPS (with color coding), Heap Memory
- Pause/Resume controls
- Chart count persisted to localStorage
- Animations disabled for performance

**Default Comparison**: 100 charts with indicators (Lightweight Charts) vs 50 charts without indicators (amCharts)

## Setup

```bash
npm install
npm run dev
```

The application will start at `http://localhost:3000`

## Usage

### Running Benchmarks

1. **Full Features Tab**: Explore the complete Lightweight Charts implementation with indicators and drawing tools.

2. **Load Test Tabs**: 
   - Use the "Chart Count" input to change the number of charts (10-500)
   - Monitor performance metrics in real-time
   - Use "Pause" to stop updates and "Resume" to continue

### Performance Metrics

- **FPS**: Frames per second
  - 🟢 Green: 60 FPS (optimal)
  - 🟡 Light Green: 55-59 FPS (good)
  - 🔴 Red: <24 FPS (poor)
- **Heap**: JavaScript heap memory usage (Chrome/Edge only)
  - Compare with Chrome DevTools → Memory tab → Heap Snapshot

### Data Generation

All tabs use the **exact same data generation logic** from the amCharts Live Stock Data demo:
- Random walk algorithm (49% up, 51% down)
- Minute-based candle creation
- Real-time updates every 1 second

## Architecture

```
src/
├── data/
│   └── randomFeed.ts          # Shared data generation (amCharts logic)
├── utils/
│   └── performance.ts         # Performance monitoring
├── indicators/
│   ├── sma.ts                 # Simple Moving Average
│   ├── ema.ts                 # Exponential Moving Average
│   ├── bollinger.ts           # Bollinger Bands
│   └── rsi.ts                 # Relative Strength Index
├── tabs/
│   ├── TabLightFull.tsx       # Full features tab
│   ├── TabLightLoad.tsx       # Lightweight load test
│   └── TabAmChartsLoad.tsx    # amCharts load test
└── App.tsx                    # Main app with navigation
```

## Technologies

- **Vite**: Build tool and dev server
- **TypeScript**: Type safety
- **React**: UI framework
- **Lightweight Charts**: v4.1.3
- **amCharts 5**: v5.3.11

## Performance Optimizations

- Individual randomized data feeds per chart (realistic comparison)
- Batch updates with requestAnimationFrame
- Minimal DOM manipulation
- Efficient chart destruction on tab change
- Performance monitoring with minimal overhead
- amCharts animations disabled for fair comparison

## Notes

- Memory metrics (Heap) are only available in Chrome/Edge
- For best performance, test in Chrome with hardware acceleration enabled
- Charts are automatically cleaned up when switching tabs
- Settings (chart count, indicators) are persisted to localStorage
- Use Chrome DevTools Performance and Memory tabs for detailed analysis

## Building for Production

```bash
npm run build
npm run preview
```

## License

MIT

