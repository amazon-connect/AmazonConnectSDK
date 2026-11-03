import {
  MetricData,
  MetricOptions,
  StopDurationCounterOptions,
  Unit,
} from "./metric-types";

/**
 * @classdesc DurationMetricRecorder class provides APIs to emit duration metrics based on users' need
 */
export class DurationMetricRecorder {
  private readonly sendMetric: (metric: MetricData) => void;
  private readonly startTime: number;
  private readonly metricName: string;
  private readonly unit: Unit = "Milliseconds";
  private readonly dimensions: Record<string, string>;
  private readonly optionalDimensions: Record<string, string>;

  /**
   * Constructor for DurationMetricRecorder
   * @param {(metric: MetricData) => void} sendMetric- The method that sends metric
   * @param {string} metricName - The name of the duration metric
   * @param {Record<string, string>} dimensions - The dimensions of the duration metric with keys and values (optional)
   * @param {Record<string, string>} optionalDimensions - The optional dimensions of the duration metric with keys and values (optional)
   */
  constructor({
    sendMetric,
    metricName,
    metricOptions,
  }: {
    sendMetric: (metric: MetricData) => void;
    metricName: string;
    metricOptions?: MetricOptions;
  }) {
    this.sendMetric = sendMetric;
    this.startTime = performance.now();
    this.metricName = metricName;
    this.dimensions = metricOptions?.dimensions ? metricOptions.dimensions : {};
    this.optionalDimensions = metricOptions?.optionalDimensions
      ? metricOptions.optionalDimensions
      : {};
  }

  /**
   * Stop recording of the duration metric and emit it
   *
   * Some optional dimensions are only knowable once the measured work has
   * finished, so they cannot be supplied when the counter starts. Pass an
   * `optionalDimensions` transform to derive the emitted set from the one
   * captured at construction.
   *
   * The transform receives a copy and its return value replaces the optional
   * dimensions outright, so spread the input to retain it:
   *
   * ```ts
   * recorder.stopDurationCounter({
   *   optionalDimensions: (d) => ({ ...d, Stalled: "true" }),
   * });
   * ```
   *
   * A transform that throws propagates to the caller and no metric is emitted,
   * so keep it simple and side-effect free.
   *
   * @param {StopDurationCounterOptions} options - Emit-time overrides (optional)
   * @returns {durationCount: number} - The duration being recorded
   */
  stopDurationCounter(options?: StopDurationCounterOptions): {
    duration: number;
  } {
    const durationResult = Math.round(performance.now() - this.startTime);
    // Resolve before emitting so a throwing transform cannot emit a
    // half-transformed metric.
    const optionalDimensions = options?.optionalDimensions
      ? options.optionalDimensions({ ...this.optionalDimensions })
      : this.optionalDimensions;

    this.sendMetric({
      metricName: this.metricName,
      unit: this.unit,
      value: durationResult,
      dimensions: this.dimensions,
      optionalDimensions,
    });
    return { duration: durationResult };
  }
}
