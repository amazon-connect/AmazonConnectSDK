import { DurationMetricRecorder } from "./duration-metric-recorder";
import { MetricData } from "./metric-types";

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
