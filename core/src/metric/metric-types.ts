import { MetricProvider } from "./metric-provider";

type BaseMetricRecorderParams = {
  namespace: string;
};

export type ConnectMetricRecorderFromContextParams =
  | string
  | BaseMetricRecorderParams;

export type GlobalDimensionProvider = () => Record<string, string>;

export type ConnectRecorderMetricParams = BaseMetricRecorderParams & {
  provider?: MetricProvider | (() => MetricProvider);
  globalDimensions?: Record<string, string>;
  globalDimensionProvider?: GlobalDimensionProvider;
};

export type MetricData = {
  metricName: string;
  unit: Unit;
  value: number;
  dimensions?: Record<string, string>;
  optionalDimensions?: Record<string, string>;
};

export type Unit = "Count" | "Milliseconds";

export type MetricOptions = {
  dimensions?: Record<string, string>;
  optionalDimensions?: Record<string, string>;
  /**
   * Also write a `performance.measure` when a duration counter started with
   * these options stops, so a browser performance trace can show the
   * duration as a span. Off by default. Counts ignore this option.
   *
   * The measure is named `connect.span.<metricName>`. It starts at the
   * counter's start reading and ends at the stop reading that sets the
   * published duration. Its `detail` holds only `{ metricName }`, so no
   * dimension value enters the trace. The measure is cleared from the
   * performance buffer right after it is written.
   */
  performanceMeasure?: boolean;
};

/**
 * Transforms the optional dimensions captured when a duration counter started
 * into the set emitted when it stops.
 *
 * Receives a copy, so mutating the argument does not affect the recorder. The
 * returned object replaces the optional dimensions outright, so spread the
 * input to retain it.
 */
export type OptionalDimensionsTransform = (
  optionalDimensions: Record<string, string>,
) => Record<string, string>;

/**
 * Options for {@link DurationMetricRecorder.stopDurationCounter}.
 */
export interface StopDurationCounterOptions {
  optionalDimensions?: OptionalDimensionsTransform;
}
