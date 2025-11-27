/**
 * Shared random data feed utility
 * Replicates the EXACT logic from amCharts Live Stock Data demo
 * https://www.amcharts.com/demos/live-stock-data/
 */

export interface CandlestickData {
  Date: number; // timestamp
  Close: number;
  Open: number;
  Low: number;
  High: number;
}

export interface DataFeedOptions {
  initialValue?: number;
  updateInterval?: number; // milliseconds
  onUpdate?: (data: CandlestickData) => void;
}

export class RandomDataFeed {
  private firstDate: Date;
  private value: number;
  private previousDate: number | null = null;
  private previousOpen: number | null = null;
  private previousHigh: number | null = null;
  private previousLow: number | null = null;
  private updateInterval: number;
  private onUpdate?: (data: CandlestickData) => void;
  private intervalId: number | null = null;
  private isRunning = false;

  constructor(options: DataFeedOptions = {}) {
    this.firstDate = new Date();
    this.value = options.initialValue ?? 1200;
    this.updateInterval = options.updateInterval ?? 1000;
    this.onUpdate = options.onUpdate;
  }

  /**
   * Generate initial historical data (50 points)
   * Exact replication of amCharts generateChartData()
   */
  generateInitialData(count: number = 50): CandlestickData[] {
    const chartData: CandlestickData[] = [];
    let currentValue = this.value;

    for (let i = 0; i < count; i++) {
      const newDate = new Date(this.firstDate);
      newDate.setMinutes(newDate.getMinutes() - i);

      // Random walk: 49% chance up, 51% chance down
      currentValue += Math.round((Math.random() < 0.49 ? 1 : -1) * Math.random() * 10);

      const open = currentValue + Math.round(Math.random() * 16 - 8);
      const low = Math.min(currentValue, open) - Math.round(Math.random() * 5);
      const high = Math.max(currentValue, open) + Math.round(Math.random() * 5);

      chartData.unshift({
        Date: newDate.getTime(),
        Close: currentValue,
        Open: open,
        Low: low,
        High: high,
      });
    }

    // Update internal value to last generated value
    this.value = currentValue;
    // Store last candle values for updates
    if (chartData.length > 0) {
      const lastCandle = chartData[chartData.length - 1];
      this.previousOpen = lastCandle.Open;
      this.previousHigh = lastCandle.High;
      this.previousLow = lastCandle.Low;
    }
    return chartData;
  }

  /**
   * Start live updates
   * Exact replication of amCharts setInterval logic
   */
  start(onUpdate?: (data: CandlestickData) => void): void {
    if (this.isRunning) return;

    this.isRunning = true;
    const callback = onUpdate || this.onUpdate;

    this.intervalId = window.setInterval(() => {
      const date = Date.now();
      let newValue: number;
      let open: number;
      let high: number;
      let low: number;

      if (this.previousDate === null) {
        // First update - use 2 decimal precision like amCharts
        newValue = Math.round((this.value + (Math.random() < 0.5 ? 1 : -1) * Math.random() * 2) * 100) / 100;
        open = newValue;
        high = newValue;
        low = newValue;
        this.previousDate = date;
      } else {
        // Check if minute changed (exact amCharts logic)
        const prevDateObj = new Date(this.previousDate);
        const currDateObj = new Date(date);
        const minuteChanged = 
          prevDateObj.getMinutes() !== currDateObj.getMinutes() ||
          prevDateObj.getHours() !== currDateObj.getHours() ||
          prevDateObj.getDate() !== currDateObj.getDate();

        if (minuteChanged) {
          // New minute: create new candle - use 2 decimal precision like amCharts
          newValue = Math.round((this.value + (Math.random() < 0.5 ? 1 : -1) * Math.random() * 2) * 100) / 100;
          open = newValue;
          high = newValue;
          low = newValue;
          this.previousDate = date;
        } else {
          // Same minute: update current candle (exact amCharts logic) - use 2 decimal precision
          newValue = Math.round((this.value + (Math.random() < 0.5 ? 1 : -1) * Math.random() * 2) * 100) / 100;
          // Keep previous open/high/low from last candle
          open = this.previousOpen !== null ? this.previousOpen : this.value;
          high = this.previousHigh !== null ? this.previousHigh : this.value;
          low = this.previousLow !== null ? this.previousLow : this.value;

          // Update high/low if needed
          if (newValue > high) {
            high = newValue;
          }
          if (newValue < low) {
            low = newValue;
          }
        }
      }

      // Store values for next update
      this.value = newValue;
      this.previousOpen = open;
      this.previousHigh = high;
      this.previousLow = low;

      const dataPoint: CandlestickData = {
        Date: date,
        Close: newValue,
        Open: open,
        Low: low,
        High: high,
      };

      if (callback) {
        callback(dataPoint);
      }
    }, this.updateInterval);
  }

  /**
   * Stop live updates
   */
  stop(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
  }

  /**
   * Get current value
   */
  getCurrentValue(): number {
    return this.value;
  }

  /**
   * Reset to initial state
   */
  reset(initialValue?: number): void {
    this.stop();
    this.value = initialValue ?? 1200;
    this.firstDate = new Date();
    this.previousDate = null;
  }

  /**
   * Check if running
   */
  getIsRunning(): boolean {
    return this.isRunning;
  }
}

/**
 * Helper: Generate a single update (for batch processing)
 */
export function generateNextDataPoint(
  previousValue: number,
  previousDate: number | null
): { data: CandlestickData; isNewCandle: boolean } {
  const date = Date.now();
  let newValue: number;
  let open: number;
  let high: number;
  let low: number;
  let isNewCandle = false;

  if (previousDate === null) {
    newValue = Math.round(previousValue + (Math.random() < 0.5 ? 1 : -1) * Math.random() * 2);
    open = newValue;
    high = newValue;
    low = newValue;
    isNewCandle = true;
  } else {
    const prevDateObj = new Date(previousDate);
    const currDateObj = new Date(date);
    const minuteChanged = 
      prevDateObj.getMinutes() !== currDateObj.getMinutes() ||
      prevDateObj.getHours() !== currDateObj.getHours() ||
      prevDateObj.getDate() !== currDateObj.getDate();

    if (minuteChanged) {
      newValue = Math.round(previousValue + (Math.random() < 0.5 ? 1 : -1) * Math.random() * 2);
      open = newValue;
      high = newValue;
      low = newValue;
      isNewCandle = true;
    } else {
      newValue = Math.round(previousValue + (Math.random() < 0.5 ? 1 : -1) * Math.random() * 2);
      open = previousValue;
      high = Math.max(previousValue, newValue);
      low = Math.min(previousValue, newValue);
    }
  }

  return {
    data: {
      Date: date,
      Close: newValue,
      Open: open,
      Low: low,
      High: high,
    },
    isNewCandle,
  };
}

