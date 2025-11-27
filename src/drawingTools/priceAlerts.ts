/**
 * User Price Alerts Plugin for Lightweight Charts
 * Based on: https://tradingview.github.io/lightweight-charts/plugin-examples/plugins/user-price-alerts/
 */

import { IChartApi, ISeriesApi } from 'lightweight-charts';

export interface PriceAlert {
  id: string;
  price: number;
  color: string;
  lineWidth: number;
  lineStyle: number;
  axisLabelVisible: boolean;
  title: string;
}

export class PriceAlertsTool {
  private series: ISeriesApi<'Candlestick' | 'Line'>;
  private alerts: Map<string, any> = new Map();
  private onAlertsChange?: (alerts: PriceAlert[]) => void;

  constructor(
    _chart: IChartApi,
    series: ISeriesApi<'Candlestick' | 'Line'>,
    onAlertsChange?: (alerts: PriceAlert[]) => void
  ) {
    this.series = series;
    this.onAlertsChange = onAlertsChange;
  }

  addAlert(price: number, color: string = '#ff6d00'): string {
    const id = `alert_${Date.now()}`;
    const priceLine = this.series.createPriceLine({
      price: price,
      color: color,
      lineWidth: 2,
      lineStyle: 2, // dashed
      axisLabelVisible: true,
      title: `Alert: ${price.toFixed(2)}`,
    });

    const alert: PriceAlert = {
      id,
      price,
      color,
      lineWidth: 2,
      lineStyle: 2,
      axisLabelVisible: true,
      title: `Alert: ${price.toFixed(2)}`,
    };

    this.alerts.set(id, { priceLine, alert });
    this.notifyChange();
    return id;
  }

  removeAlert(id: string): void {
    const item = this.alerts.get(id);
    if (item) {
      this.series.removePriceLine(item.priceLine);
      this.alerts.delete(id);
      this.notifyChange();
    }
  }

  clear(): void {
    this.alerts.forEach((item) => {
      this.series.removePriceLine(item.priceLine);
    });
    this.alerts.clear();
    this.notifyChange();
  }

  getAlerts(): PriceAlert[] {
    return Array.from(this.alerts.values()).map((item) => item.alert);
  }

  private notifyChange(): void {
    if (this.onAlertsChange) {
      this.onAlertsChange(this.getAlerts());
    }
  }
}

