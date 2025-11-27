/**
 * Performance monitoring utilities
 * Tracks FPS and memory usage
 */

export interface PerformanceMetrics {
  fps: number;
  heapUsed: number; // MB
  heapTotal: number; // MB
}

export class PerformanceMonitor {
  private fps = 0;
  private heapUsed = 0;
  private heapTotal = 0;
  private frameCount = 0;
  private lastFrameTime = performance.now();
  private rafId: number | null = null;
  private isRunning = false;
  private callback?: (metrics: PerformanceMetrics) => void;

  constructor(callback?: (metrics: PerformanceMetrics) => void) {
    this.callback = callback;
  }

  start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastFrameTime = performance.now();
    this.frameCount = 0;
    this.tick();
  }

  stop(): void {
    this.isRunning = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }


  private tick = (): void => {
    if (!this.isRunning) return;

    const now = performance.now();
    const deltaTime = now - this.lastFrameTime;

    // FPS calculation (average over 1 second)
    this.frameCount++;
    if (deltaTime >= 1000) {
      const framesInSecond = this.frameCount;
      this.fps = Math.round((framesInSecond * 1000) / deltaTime);
      this.frameCount = 0;
      this.lastFrameTime = now;
    }

    // Memory usage (Chrome only)
    if ('memory' in performance) {
      const memory = (performance as any).memory;
      this.heapUsed = Math.round(memory.usedJSHeapSize / 1048576); // MB
      this.heapTotal = Math.round(memory.totalJSHeapSize / 1048576); // MB
    }

    if (this.callback) {
      this.callback(this.getMetrics());
    }

    this.rafId = requestAnimationFrame(this.tick);
  };

  getMetrics(): PerformanceMetrics {
    return {
      fps: this.fps,
      heapUsed: this.heapUsed,
      heapTotal: this.heapTotal,
    };
  }
}

