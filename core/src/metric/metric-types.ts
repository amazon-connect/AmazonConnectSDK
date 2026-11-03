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
