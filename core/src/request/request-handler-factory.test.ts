import { mocked } from "jest-mock";

import { ConnectError } from "../error";
import { RequestMessage, ResponseMessage } from "../messaging";
import { formatClientTimeoutError } from "./client-timeout-error";
import {
  createRequestHandler,
  RequestControl,
  ResponseHandler,
} from "./request-handler-factory";
import {
  ConnectResponseError,
  ConnectResponseSuccess,
} from "./request-handlers";
import { RequestTimeoutOverrideError } from "./request-timeout-override-error";

jest.mock("./client-timeout-error");
jest.mock("../error/connect-error");

const onStart: (control: RequestControl) => void = jest.fn();
const onTimeout: (details: {
  timeoutMs: number;
  request: RequestMessage;
}) => void = jest.fn();

const requestMessage: RequestMessage = {
  type: "request",
  requestId: "abc-123",
} as RequestMessage;

// Mirrors DEFAULT_TIMEOUT_MS, which the factory keeps to itself
const defaultTimeoutMs = 30 * 1000;

type TestResponseData = { foo: number };

let requestPromise: Promise<TestResponseData>;
let responseHandler: ResponseHandler;

describe("when the request is successful", () => {
  const responseMessage: ResponseMessage & ConnectResponseSuccess = {
    type: "response",
    isError: false,
    requestId: "abc-123",
    namespace: "test-namespace",
    data: { foo: 1 },
  };
  let isPromiseComplete: boolean;

  beforeAll(() => {
    jest.resetAllMocks();
    isPromiseComplete = false;

    requestPromise = createRequestHandler<TestResponseData>(
      requestMessage,
      onStart,
      onTimeout,
    ).finally(() => (isPromiseComplete = true));
  });

  test("should invoke the onStart handler", () => {
    expect(onStart).toHaveBeenCalled();

    responseHandler = mocked(onStart).mock.calls[0][0].handleResponse;
    expect(responseHandler).toBeDefined();
  });

  test("should not complete the request promise prior to calling handler", async () => {
    await new Promise(process.nextTick);

    expect(isPromiseComplete).toBeFalsy();
  });

  test("should complete the request promise after invoking handler", async () => {
    responseHandler(responseMessage);
    await new Promise(process.nextTick);

    expect(isPromiseComplete).toBeTruthy();
  });

  test("should return the response data", async () => {
    const result = await requestPromise;
    expect(result).toEqual(responseMessage.data);
  });

  test("should not have called onTimeout", () => {
    expect(onTimeout).not.toHaveBeenCalled();
  });
});

describe("when the request errors", () => {
  const responseMessage: ResponseMessage & ConnectResponseError = {
    type: "response",
    isError: true,
    requestId: "abc-123",
    namespace: "test-namespace",
    errorKey: "test-error",
    reason: "testing the error",
    details: { command: "test", requestData: requestMessage.data },
  };

  let isPromiseComplete: boolean;

  beforeAll(() => {
    jest.resetAllMocks();

    requestPromise = createRequestHandler<TestResponseData>(
      requestMessage,
      onStart,
      onTimeout,
    ).finally(() => (isPromiseComplete = true));
  });

  test("should invoke the onStart handler", () => {
    expect(onStart).toHaveBeenCalled();

    responseHandler = mocked(onStart).mock.calls[0][0].handleResponse;
    expect(responseHandler).toBeDefined();
  });

  test("should not complete the request promise prior to calling handler", async () => {
    await new Promise(process.nextTick);

    expect(isPromiseComplete).toBeFalsy();
  });

  test("should complete the request promise after invoking handler", async () => {
    responseHandler(responseMessage);
    await new Promise(process.nextTick);

    expect(isPromiseComplete).toBeTruthy();
  });

  test("should reject with error information", async () => {
    try {
      await requestPromise;
    } catch (e) {
      expect(e).toBeInstanceOf(ConnectError);
      expect(ConnectError).toHaveBeenCalledWith(responseMessage);
    }
    expect.hasAssertions();
  });

  test("should not have called onTimeout", () => {
    expect(onTimeout).not.toHaveBeenCalled();
  });
});

describe("when the request times out", () => {
  const expectedError = {
    errorKey: "clientTimeout",
    reason: "test",
  } as ReturnType<typeof formatClientTimeoutError>;

  beforeAll(() => {
    jest.resetAllMocks();
    jest.useFakeTimers();

    mocked(formatClientTimeoutError).mockReturnValue(expectedError);

    requestPromise = createRequestHandler<TestResponseData>(
      requestMessage,
      onStart,
      onTimeout,
    );
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  test("should invoke the onStart handler", () => {
    expect(onStart).toHaveBeenCalled();

    responseHandler = mocked(onStart).mock.calls[0][0].handleResponse;
    expect(responseHandler).toBeDefined();
  });

  test("should not have invoked timeout prior to duration", () => {
    jest.advanceTimersByTime(defaultTimeoutMs - 1);

    expect(onTimeout).not.toHaveBeenCalled();
  });

  test("should reject after timeout", async () => {
    jest.advanceTimersByTime(1);

    await expect(requestPromise).rejects.toEqual(expectedError);
    expect(formatClientTimeoutError).toHaveBeenCalledWith(
      requestMessage,
      defaultTimeoutMs,
    );
  });

  test("should have called onTimeout", () => {
    expect(onTimeout).toHaveBeenCalledWith({
      timeoutMs: defaultTimeoutMs,
      request: requestMessage,
    });
  });

  test("should return timeout error when response error comes after timeout", async () => {
    const responseMessage: ResponseMessage & ConnectResponseError = {
      type: "response",
      isError: true,
      requestId: "abc-123",
      namespace: "test-namespace",
      errorKey: "test-error",
      reason: "testing the error",
      details: { command: "test", requestData: requestMessage.data },
    };

    responseHandler(responseMessage);

    await expect(requestPromise).rejects.toEqual(expectedError);
    expect(ConnectError).not.toHaveBeenCalled();
  });
});

describe("when the timeout is overridden", () => {
  const expectedError = {
    errorKey: "clientTimeout",
    reason: "test",
  } as ReturnType<typeof formatClientTimeoutError>;
  const overrideTimeoutMs = 60 * 1000;

  let control: RequestControl;
  let onStartOverride: jest.Mock<void, [RequestControl]>;
  let onTimeoutOverride: jest.Mock<
    void,
    [{ timeoutMs: number; request: RequestMessage }]
  >;

  const start = () => {
    onStartOverride = jest.fn<void, [RequestControl]>();
    onTimeoutOverride = jest.fn<
      void,
      [{ timeoutMs: number; request: RequestMessage }]
    >();

    const promise = createRequestHandler<TestResponseData>(
      requestMessage,
      onStartOverride,
      onTimeoutOverride,
    );

    control = onStartOverride.mock.calls[0][0];

    return promise;
  };

  beforeEach(() => {
    jest.resetAllMocks();
    jest.useFakeTimers();

    mocked(formatClientTimeoutError).mockReturnValue(expectedError);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test("should not time out at the default duration", async () => {
    const promise = start();

    control.overrideTimeout(overrideTimeoutMs);
    jest.advanceTimersByTime(defaultTimeoutMs);

    expect(onTimeoutOverride).not.toHaveBeenCalled();

    // Complete the request so its promise does not reject unhandled
    control.handleResponse({
      type: "response",
      isError: false,
      requestId: "abc-123",
      namespace: "test-namespace",
      data: { foo: 1 },
    });
    await expect(promise).resolves.toEqual({ foo: 1 });
  });

  test("should time out at the overridden duration counted from receipt", async () => {
    const receivedAtMs = 2 * 1000;
    const promise = start();

    jest.advanceTimersByTime(receivedAtMs);
    control.overrideTimeout(overrideTimeoutMs);
    jest.advanceTimersByTime(overrideTimeoutMs);

    await expect(promise).rejects.toEqual(expectedError);
    expect(onTimeoutOverride).toHaveBeenCalledWith({
      timeoutMs: overrideTimeoutMs,
      request: requestMessage,
    });
    expect(formatClientTimeoutError).toHaveBeenCalledWith(
      requestMessage,
      overrideTimeoutMs,
    );
  });

  test("should time out early when the override is shorter than the default", async () => {
    const shorterTimeoutMs = 10 * 1000;
    const promise = start();

    control.overrideTimeout(shorterTimeoutMs);
    jest.advanceTimersByTime(shorterTimeoutMs);

    await expect(promise).rejects.toEqual(expectedError);
    expect(onTimeoutOverride).toHaveBeenCalledWith({
      timeoutMs: shorterTimeoutMs,
      request: requestMessage,
    });
  });

  test("should apply the latest of repeated overrides", async () => {
    const promise = start();

    control.overrideTimeout(overrideTimeoutMs);
    control.overrideTimeout(defaultTimeoutMs * 3);
    jest.advanceTimersByTime(overrideTimeoutMs);

    expect(onTimeoutOverride).not.toHaveBeenCalled();

    jest.advanceTimersByTime(defaultTimeoutMs * 3 - overrideTimeoutMs);

    await expect(promise).rejects.toEqual(expectedError);
    expect(onTimeoutOverride).toHaveBeenCalledWith({
      timeoutMs: defaultTimeoutMs * 3,
      request: requestMessage,
    });
  });

  test.each([0, -1, NaN, Infinity])(
    "should throw and keep the original timeout when the override is %p",
    async (invalidTimeoutMs) => {
      const promise = start();

      expect(() => control.overrideTimeout(invalidTimeoutMs)).toThrow(
        RequestTimeoutOverrideError,
      );
      expect(onTimeoutOverride).not.toHaveBeenCalled();

      jest.advanceTimersByTime(defaultTimeoutMs);

      await expect(promise).rejects.toEqual(expectedError);
      expect(onTimeoutOverride).toHaveBeenCalledWith({
        timeoutMs: defaultTimeoutMs,
        request: requestMessage,
      });
    },
  );
});

describe("when the timer runs late because the page was paused", () => {
  const expectedError = {
    errorKey: "clientTimeout",
    reason: "test",
  } as ReturnType<typeof formatClientTimeoutError>;
  // Mirror PAUSED_PAGE_SLACK_MS and PAUSED_PAGE_GRACE_MS, which the factory keeps to itself
  const slackMs = 2 * 1000;
  const graceMs = 5 * 1000;
  const pauseMs = 5 * 60 * 1000;
  const successMessage: ResponseMessage & ConnectResponseSuccess = {
    type: "response",
    isError: false,
    requestId: "abc-123",
    namespace: "test-namespace",
    data: { foo: 1 },
  };

  let control: RequestControl;
  let onStartPaused: jest.Mock<void, [RequestControl]>;
  let onTimeoutPaused: jest.Mock<
    void,
    [{ timeoutMs: number; request: RequestMessage }]
  >;
  let onPausedPage: jest.Mock<
    void,
    [
      {
        timeoutMs: number;
        lateMs: number;
        graceMs: number;
        request: RequestMessage;
      },
    ]
  >;

  const start = () => {
    const promise = createRequestHandler<TestResponseData>(
      requestMessage,
      onStartPaused,
      onTimeoutPaused,
      onPausedPage,
    );
    // Observed here so a timeout a test did not expect fails that test's own
    // assertions instead of surfacing as an unhandled rejection
    void promise.catch(() => undefined);

    control = onStartPaused.mock.calls[0][0];

    return promise;
  };

  // Moves the clock the way a paused page does: time passes while no timer
  // can run, so a pending timer still fires only after its own remaining wait
  const pauseFor = (ms: number) => jest.setSystemTime(Date.now() + ms);

  beforeEach(() => {
    jest.resetAllMocks();
    jest.useFakeTimers();

    onStartPaused = jest.fn<void, [RequestControl]>();
    onTimeoutPaused = jest.fn<
      void,
      [{ timeoutMs: number; request: RequestMessage }]
    >();
    onPausedPage = jest.fn<
      void,
      [
        {
          timeoutMs: number;
          lateMs: number;
          graceMs: number;
          request: RequestMessage;
        },
      ]
    >();

    mocked(formatClientTimeoutError).mockReturnValue(expectedError);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test("should hold the request open and resolve with the answer that was queued behind the timer", async () => {
    const promise = start();

    pauseFor(pauseMs);
    jest.advanceTimersByTime(defaultTimeoutMs);

    expect(onTimeoutPaused).not.toHaveBeenCalled();
    expect(formatClientTimeoutError).not.toHaveBeenCalled();
    expect(onPausedPage).toHaveBeenCalledTimes(1);
    expect(onPausedPage).toHaveBeenCalledWith({
      timeoutMs: defaultTimeoutMs,
      lateMs: pauseMs,
      graceMs,
      request: requestMessage,
    });

    control.handleResponse(successMessage);

    await expect(promise).resolves.toEqual({ foo: 1 });

    jest.advanceTimersByTime(graceMs);
    expect(onTimeoutPaused).not.toHaveBeenCalled();
  });

  test("should reject with the subject's error when that is the queued answer", async () => {
    const errorMessage: ResponseMessage & ConnectResponseError = {
      type: "response",
      isError: true,
      requestId: "abc-123",
      namespace: "test-namespace",
      errorKey: "test-error",
      reason: "testing the error",
      details: { command: "test", requestData: requestMessage.data },
    };
    const promise = start();

    pauseFor(pauseMs);
    jest.advanceTimersByTime(defaultTimeoutMs);
    control.handleResponse(errorMessage);

    await expect(promise).rejects.toBeInstanceOf(ConnectError);
    expect(ConnectError).toHaveBeenCalledWith(errorMessage);
    expect(onTimeoutPaused).not.toHaveBeenCalled();
  });

  test("should time out with the original duration once the grace runs out unanswered", async () => {
    const promise = start();

    pauseFor(pauseMs);
    jest.advanceTimersByTime(defaultTimeoutMs);
    jest.advanceTimersByTime(graceMs - 1);

    expect(onTimeoutPaused).not.toHaveBeenCalled();

    jest.advanceTimersByTime(1);

    await expect(promise).rejects.toEqual(expectedError);
    expect(onTimeoutPaused).toHaveBeenCalledWith({
      timeoutMs: defaultTimeoutMs,
      request: requestMessage,
    });
    expect(formatClientTimeoutError).toHaveBeenCalledWith(
      requestMessage,
      defaultTimeoutMs,
    );
  });

  test("should ignore an answer that arrives after the grace ran out", async () => {
    const promise = start();

    pauseFor(pauseMs);
    jest.advanceTimersByTime(defaultTimeoutMs + graceMs);
    control.handleResponse(successMessage);

    await expect(promise).rejects.toEqual(expectedError);
  });

  test("should grant the grace once per wait even when the page pauses again during it", async () => {
    const promise = start();

    pauseFor(pauseMs);
    jest.advanceTimersByTime(defaultTimeoutMs);
    pauseFor(pauseMs);
    jest.advanceTimersByTime(graceMs);

    await expect(promise).rejects.toEqual(expectedError);
    expect(onPausedPage).toHaveBeenCalledTimes(1);
    expect(onTimeoutPaused).toHaveBeenCalledTimes(1);
  });

  test("should time out as usual when the timer ran less than the slack late", async () => {
    const promise = start();

    pauseFor(slackMs - 1);
    jest.advanceTimersByTime(defaultTimeoutMs);

    await expect(promise).rejects.toEqual(expectedError);
    expect(onPausedPage).not.toHaveBeenCalled();
    expect(onTimeoutPaused).toHaveBeenCalledWith({
      timeoutMs: defaultTimeoutMs,
      request: requestMessage,
    });
  });

  test("should grant the grace from exactly the slack", async () => {
    const promise = start();

    pauseFor(slackMs);
    jest.advanceTimersByTime(defaultTimeoutMs);

    expect(onTimeoutPaused).not.toHaveBeenCalled();
    expect(onPausedPage).toHaveBeenCalledWith({
      timeoutMs: defaultTimeoutMs,
      lateMs: slackMs,
      graceMs,
      request: requestMessage,
    });

    control.handleResponse(successMessage);

    await expect(promise).resolves.toEqual({ foo: 1 });
  });

  test("should measure lateness against the overridden wait", async () => {
    const overrideTimeoutMs = 60 * 1000;
    const promise = start();

    jest.advanceTimersByTime(2 * 1000);
    control.overrideTimeout(overrideTimeoutMs);
    pauseFor(pauseMs);
    jest.advanceTimersByTime(overrideTimeoutMs);

    expect(onTimeoutPaused).not.toHaveBeenCalled();
    expect(onPausedPage).toHaveBeenCalledWith({
      timeoutMs: overrideTimeoutMs,
      lateMs: pauseMs,
      graceMs,
      request: requestMessage,
    });

    control.handleResponse(successMessage);

    await expect(promise).resolves.toEqual({ foo: 1 });
  });

  test("should let an override that arrives during the grace replace the grace", async () => {
    const overrideTimeoutMs = 10 * 1000;
    const promise = start();

    pauseFor(pauseMs);
    jest.advanceTimersByTime(defaultTimeoutMs);
    control.overrideTimeout(overrideTimeoutMs);
    jest.advanceTimersByTime(graceMs);

    expect(onTimeoutPaused).not.toHaveBeenCalled();

    jest.advanceTimersByTime(overrideTimeoutMs - graceMs);

    await expect(promise).rejects.toEqual(expectedError);
    expect(onTimeoutPaused).toHaveBeenCalledWith({
      timeoutMs: overrideTimeoutMs,
      request: requestMessage,
    });
  });

  test("should still time out after the grace when onPausedPage throws", async () => {
    onPausedPage.mockImplementation(() => {
      throw new Error("reporter failed");
    });
    const promise = start();

    pauseFor(pauseMs);
    expect(() => jest.advanceTimersByTime(defaultTimeoutMs)).toThrow(
      "reporter failed",
    );
    jest.advanceTimersByTime(graceMs);

    await expect(promise).rejects.toEqual(expectedError);
    expect(onTimeoutPaused).toHaveBeenCalledWith({
      timeoutMs: defaultTimeoutMs,
      request: requestMessage,
    });
  });

  test("should grant the grace when the caller passes no onPausedPage", async () => {
    const promise = createRequestHandler<TestResponseData>(
      requestMessage,
      onStartPaused,
      onTimeoutPaused,
    );
    void promise.catch(() => undefined);
    control = onStartPaused.mock.calls[0][0];

    pauseFor(pauseMs);
    jest.advanceTimersByTime(defaultTimeoutMs);

    expect(onTimeoutPaused).not.toHaveBeenCalled();

    control.handleResponse(successMessage);

    await expect(promise).resolves.toEqual({ foo: 1 });
  });
});
