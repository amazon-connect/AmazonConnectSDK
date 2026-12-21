import { mock, MockProxy } from "jest-mock-extended";

import { DurationMetricRecorder } from "./duration-metric-recorder";
import { MetricData, MetricOptions } from "./metric-types";

const mockAction = jest.fn<void, [MetricData]>();
const testMetricName = "dummy-metric-name";
const testDimensions = { name1: "value1", name2: "value2" };

jest.useFakeTimers();

beforeEach(jest.resetAllMocks);

describe("stopDurationCounter", () => {
  beforeEach(() => {
    const currentTime = 1500;
    jest.setSystemTime(currentTime);
  });

  test("should call sendMetric, when dimension and optionalDimensions are set", () => {
    const sut = new DurationMetricRecorder({
      sendMetric: mockAction,
      metricName: testMetricName,
      metricOptions: {
        dimensions: testDimensions,
        optionalDimensions: testDimensions,
      },
    });
    jest.advanceTimersByTime(100);

    sut.stopDurationCounter();

    expect(mockAction).toHaveBeenCalledWith({
      metricName: testMetricName,
      unit: "Milliseconds",
      value: 100,
      dimensions: testDimensions,
      optionalDimensions: testDimensions,
    });
  });

  test("should call sendMetric, when dimension and optionalDimensions are not set", () => {
    const sut = new DurationMetricRecorder({
      sendMetric: mockAction,
      metricName: testMetricName,
    });
    jest.advanceTimersByTime(100);

    sut.stopDurationCounter();

    expect(mockAction).toHaveBeenCalledWith({
      metricName: testMetricName,
      unit: "Milliseconds",
      value: 100,
      dimensions: {},
      optionalDimensions: {},
    });
  });
});

describe("stopDurationCounter optionalDimensions transform", () => {
  beforeEach(() => {
    jest.setSystemTime(1500);
  });

  const arrange = (metricOptions?: {
    dimensions?: Record<string, string>;
    optionalDimensions?: Record<string, string>;
  }) => {
    const sut = new DurationMetricRecorder({
      sendMetric: mockAction,
      metricName: testMetricName,
      metricOptions,
    });
    jest.advanceTimersByTime(100);
    return sut;
  };

  /** The optionalDimensions passed to the single sendMetric call. */
  const emittedOptionalDimensions = () =>
    mockAction.mock.calls[0][0].optionalDimensions;

  test("adds a dimension not knowable until the work finished", () => {
    const sut = arrange({ optionalDimensions: testDimensions });

    sut.stopDurationCounter({
      optionalDimensions: (d) => ({ ...d, EnvironmentStalled: "true" }),
    });

    expect(emittedOptionalDimensions()).toEqual({
      ...testDimensions,
      EnvironmentStalled: "true",
    });
  });

  test("receives the dimensions captured at construction", () => {
    const transform = jest.fn(() => ({}));
    const sut = arrange({ optionalDimensions: testDimensions });

    sut.stopDurationCounter({ optionalDimensions: transform });

    expect(transform).toHaveBeenCalledWith(testDimensions);
  });

  test("receives an empty object when none were captured", () => {
    const transform = jest.fn(() => ({ added: "yes" }));
    const sut = arrange();

    sut.stopDurationCounter({ optionalDimensions: transform });

    expect(transform).toHaveBeenCalledWith({});
    expect(emittedOptionalDimensions()).toEqual({ added: "yes" });
  });

  test("return value replaces the captured dimensions outright", () => {
    const sut = arrange({ optionalDimensions: testDimensions });

    sut.stopDurationCounter({ optionalDimensions: () => ({ only: "this" }) });

    expect(emittedOptionalDimensions()).toEqual({ only: "this" });
  });

  test("can remove a captured dimension", () => {
    const sut = arrange({ optionalDimensions: testDimensions });

    sut.stopDurationCounter({
      optionalDimensions: ({ name1: _omitted, ...rest }) => rest,
    });

    expect(emittedOptionalDimensions()).toEqual({ name2: "value2" });
  });

  test("does not let the transform mutate recorder state", () => {
    const sut = arrange({ optionalDimensions: testDimensions });

    // Mutating the argument must not affect what the recorder holds, so a
    // second stop emits the original set.
    sut.stopDurationCounter({
      optionalDimensions: (d) => {
        d.injected = "mutated";
        return d;
      },
    });
    sut.stopDurationCounter();

    expect(mockAction.mock.calls[1][0].optionalDimensions).toEqual(
      testDimensions,
    );
  });

  test("leaves dimensions and duration untouched", () => {
    const sut = arrange({
      dimensions: testDimensions,
      optionalDimensions: {},
    });

    const result = sut.stopDurationCounter({
      optionalDimensions: () => ({ added: "yes" }),
    });

    expect(result).toEqual({ duration: 100 });
    expect(mockAction).toHaveBeenCalledWith({
      metricName: testMetricName,
      unit: "Milliseconds",
      value: 100,
      dimensions: testDimensions,
      optionalDimensions: { added: "yes" },
    });
  });

  test("emits the captured dimensions when options omit the transform", () => {
    const sut = arrange({ optionalDimensions: testDimensions });

    sut.stopDurationCounter({});

    expect(emittedOptionalDimensions()).toEqual(testDimensions);
  });

  test("emits no metric when the transform throws", () => {
    const sut = arrange({ optionalDimensions: testDimensions });

    expect(() =>
      sut.stopDurationCounter({
        optionalDimensions: () => {
          throw new Error("boom");
        },
      }),
    ).toThrow("boom");
    expect(mockAction).not.toHaveBeenCalled();
  });
});

describe("stopDurationCounter performanceMeasure", () => {
  // Exact in binary, so the published duration is Math.round(100.5) = 101.
  const startTime = 1000.25;
  const endTime = 1100.75;
  const measureName = `connect.span.${testMetricName}`;
  const testError = new Error("boom");
  const throwTestError = () => {
    throw testError;
  };

  afterEach(jest.restoreAllMocks);

  /** Replaces the global performance; now() returns the start, then the stop reading. */
  const arrangePerformance = (performanceMock = mock<typeof performance>()) => {
    performanceMock.now
      .mockReturnValueOnce(startTime)
      .mockReturnValueOnce(endTime);
    jest.replaceProperty(globalThis, "performance", performanceMock);
    return performanceMock;
  };

  const arrange = (metricOptions?: MetricOptions) =>
    new DurationMetricRecorder({
      sendMetric: mockAction,
      metricName: testMetricName,
      metricOptions,
    });

  test("writes one measure over the published reading, then clears it", () => {
    const performanceMock = arrangePerformance();
    const sut = arrange({
      dimensions: testDimensions,
      optionalDimensions: testDimensions,
      performanceMeasure: true,
    });

    sut.stopDurationCounter({
      optionalDimensions: (d) => ({ ...d, Stalled: "true" }),
    });

    expect(performanceMock.measure.mock.calls).toStrictEqual([
      [
        measureName,
        {
          start: startTime,
          end: endTime,
          detail: { metricName: testMetricName },
        },
      ],
    ]);
    expect(performanceMock.clearMeasures.mock.calls).toStrictEqual([
      [measureName],
    ]);
    expect(performanceMock.measure.mock.invocationCallOrder[0]).toBeLessThan(
      performanceMock.clearMeasures.mock.invocationCallOrder[0],
    );
  });

  test("publishes Math.round(end - start) of the measure from one stop reading", () => {
    const performanceMock = arrangePerformance();
    const sut = arrange({ performanceMeasure: true });

    const result = sut.stopDurationCounter();

    expect(performanceMock.now).toHaveBeenCalledTimes(2);
    expect(performanceMock.measure).toHaveBeenCalledWith(measureName, {
      start: startTime,
      end: endTime,
      detail: { metricName: testMetricName },
    });
    expect(mockAction.mock.calls[0][0].value).toBe(
      Math.round(endTime - startTime),
    );
    expect(result).toEqual({ duration: 101 });
  });

  test.each<[string, MetricOptions | undefined]>([
    ["no metric options", undefined],
    ["the option omitted", { dimensions: testDimensions }],
    ["performanceMeasure false", { performanceMeasure: false }],
  ])("writes no measure with %s", (_, metricOptions) => {
    const performanceMock = arrangePerformance();
    const sut = arrange(metricOptions);

    const result = sut.stopDurationCounter();

    expect(performanceMock.measure).not.toHaveBeenCalled();
    expect(performanceMock.clearMeasures).not.toHaveBeenCalled();
    expect(result).toEqual({ duration: 101 });
    expect(mockAction).toHaveBeenCalledTimes(1);
  });

  test.each<[string, () => MockProxy<typeof performance>]>([
    [
      "performance.measure throws",
      () => mock<typeof performance>({ measure: throwTestError }),
    ],
    [
      "performance.measure is undefined",
      () => mock<typeof performance>({ measure: undefined }),
    ],
    [
      "performance.clearMeasures throws",
      () => mock<typeof performance>({ clearMeasures: throwTestError }),
    ],
    [
      "performance.clearMeasures is undefined",
      () => mock<typeof performance>({ clearMeasures: undefined }),
    ],
  ])("still sends the same metric when %s", (_, createPerformance) => {
    arrangePerformance(createPerformance());
    const sut = arrange({
      dimensions: testDimensions,
      performanceMeasure: true,
    });

    const result = sut.stopDurationCounter();

    expect(result).toEqual({ duration: 101 });
    expect(mockAction).toHaveBeenCalledTimes(1);
    expect(mockAction).toHaveBeenCalledWith({
      metricName: testMetricName,
      unit: "Milliseconds",
      value: 101,
      dimensions: testDimensions,
      optionalDimensions: {},
    });
  });

  test("writes no measure when the optionalDimensions transform throws", () => {
    const performanceMock = arrangePerformance();
    const sut = arrange({ performanceMeasure: true });

    expect(() =>
      sut.stopDurationCounter({ optionalDimensions: throwTestError }),
    ).toThrow(testError);
    expect(mockAction).not.toHaveBeenCalled();
    expect(performanceMock.measure).not.toHaveBeenCalled();
  });

  test("writes no measure when sendMetric throws", () => {
    const performanceMock = arrangePerformance();
    mockAction.mockImplementation(throwTestError);
    const sut = arrange({ performanceMeasure: true });

    expect(() => sut.stopDurationCounter()).toThrow(testError);
    expect(performanceMock.measure).not.toHaveBeenCalled();
  });
});
