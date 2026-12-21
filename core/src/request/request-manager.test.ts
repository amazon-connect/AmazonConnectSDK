import { mocked, MockedClass, MockedObject } from "jest-mock";
import { mock } from "jest-mock-extended";

import { ConnectLogger, LogProvider } from "../logging";
import {
  RequestMessage,
  RequestTimeoutOverrideMessage,
  ResponseMessage,
  sanitizeDownstreamMessage,
} from "../messaging";
import { ConnectMetricRecorder, MetricProvider } from "../metric";
import {
  createRequestHandler,
  RequestControl,
} from "./request-handler-factory";
import { RequestManager } from "./request-manager";
import { RequestTimeoutOverrideError } from "./request-timeout-override-error";

jest.mock("../logging/connect-logger");
jest.mock("../messaging/downstream-message-sanitizer");
jest.mock("../metric/connect-metric-recorder");
jest.mock("./request-handler-factory");

const LoggerMock = ConnectLogger as MockedClass<typeof ConnectLogger>;
const MetricRecorderMock = ConnectMetricRecorder as MockedClass<
  typeof ConnectMetricRecorder
>;

const requestId = "abc-123";
const logProvider = mock<LogProvider & MetricProvider>();
let sut: RequestManager;
let logger: MockedObject<ConnectLogger>;

const createControl = (): RequestControl => ({
  handleResponse: jest.fn(),
  overrideTimeout: jest.fn(),
});

describe("for a successful request and response flow", () => {
  let control: RequestControl;

  beforeAll(() => {
    jest.resetAllMocks();
    sut = new RequestManager(logProvider);
    control = createControl();
    logger = LoggerMock.mock.instances[0];
  });

  beforeEach(() => {
    mocked(control.handleResponse).mockReset();
    logger.error.mockReset();
  });

  test("should process the request", () => {
    const requestMsg = {
      type: "request",
      requestId,
    } as RequestMessage;
    const requestPromise = Promise.resolve();

    mocked(createRequestHandler).mockReturnValueOnce(requestPromise);

    const result = sut.processRequest(requestMsg);

    expect(result).toEqual(requestPromise);
    const [requestSentToHandler, onStart] =
      mocked(createRequestHandler).mock.calls[0];
    expect(requestSentToHandler).toEqual(requestMsg);
    expect(logger.error).not.toHaveBeenCalled();
    onStart(control);
  });

  test("should invoke handler on response", () => {
    const responseMsg = {
      type: "response",
      requestId,
    } as ResponseMessage;

    sut.processResponse(responseMsg);

    expect(control.handleResponse).toHaveBeenCalledWith(responseMsg);
    expect(logger.error).not.toHaveBeenCalled();
    expect(sanitizeDownstreamMessage).not.toHaveBeenCalled();
  });

  test("should not invoke handler again when a second response arrives", () => {
    const responseMsg: ResponseMessage = {
      type: "response",
      requestId,
      namespace: "test-namespace",
      isError: false,
      data: { state: "connected" },
    };

    const sanitizedMessage = { value: "sanitized" };
    mocked(sanitizeDownstreamMessage).mockReturnValueOnce(sanitizedMessage);

    sut.processResponse(responseMsg);

    expect(control.handleResponse).not.toHaveBeenCalled();
    expect(logger.error).toHaveBeenCalled();
    expect(sanitizeDownstreamMessage).toHaveBeenCalledWith(responseMsg);
    expect(logger.error).toHaveBeenCalledWith(
      "Returned a response message with no handler",
      { message: sanitizedMessage },
    );
  });
});

describe("for a response with an unknown request id", () => {
  beforeAll(jest.resetAllMocks);

  test("should log an error", () => {
    const sut = new RequestManager(logProvider);
    const logger = LoggerMock.mock.instances[0];
    const responseMsg: ResponseMessage = {
      type: "response",
      requestId,
      namespace: "test-namespace",
      isError: false,
      data: { state: "connected" },
    };

    const sanitizedMessage = { value: "sanitized" };
    mocked(sanitizeDownstreamMessage).mockReturnValueOnce(sanitizedMessage);

    sut.processResponse(responseMsg);
    expect(logger.error).toHaveBeenCalled();
    expect(sanitizeDownstreamMessage).toHaveBeenCalledWith(responseMsg);
    expect(logger.error).toHaveBeenCalledWith(
      "Returned a response message with no handler",
      { message: sanitizedMessage },
    );
  });
});

describe("when a request times out on the client", () => {
  let control: RequestControl;
  let timeoutAction: (details: {
    timeoutMs: number;
    request: RequestMessage;
  }) => void;
  const requestMsg: RequestMessage = {
    type: "request",
    requestId,
    namespace: "test-namespace",
    command: "test-command",
  } as RequestMessage;

  beforeAll(() => {
    jest.resetAllMocks();
    sut = new RequestManager(logProvider);
    control = createControl();
    logger = LoggerMock.mock.instances[0];

    mocked(createRequestHandler).mockReturnValueOnce(Promise.resolve());

    void sut.processRequest(requestMsg);

    const [_requestSentToHandler, onStart, onTimeout] =
      mocked(createRequestHandler).mock.calls[0];
    onStart(control);
    timeoutAction = onTimeout;
  });

  beforeEach(() => {
    logger.error.mockReset();
  });

  test("should log the timeout", () => {
    const timeoutMs = 5000;

    timeoutAction({ request: requestMsg, timeoutMs });

    expect(logger).toEqual(LoggerMock.mock.instances[0]);

    expect(control.handleResponse).not.toHaveBeenCalled();
    expect(logger.error).toHaveBeenCalledTimes(1);
    const logDetails = logger.error.mock.calls[0][1];
    expect(logDetails!.requestId).toEqual(requestId);
    expect(logDetails!.namespace).toEqual(requestMsg.namespace);
    expect(logDetails!.command).toEqual(requestMsg.command);
    expect(logDetails!.timeoutMs).toEqual(timeoutMs);
  });

  test("should not invoke handler after the timeout", () => {
    const responseMsg: ResponseMessage = {
      type: "response",
      requestId,
      namespace: "test-namespace",
      isError: false,
      data: { state: "connected" },
    };

    const sanitizedMessage = { value: "sanitized" };
    mocked(sanitizeDownstreamMessage).mockReturnValueOnce(sanitizedMessage);

    sut.processResponse(responseMsg);

    expect(control.handleResponse).not.toHaveBeenCalled();
    expect(logger.error).toHaveBeenCalledTimes(1);
    expect(sanitizeDownstreamMessage).toHaveBeenCalledWith(responseMsg);
    expect(logger.error).toHaveBeenCalledWith(
      "Returned a response message with no handler",
      { message: sanitizedMessage },
    );
  });
});

describe("for a request whose timer ran late on a paused page", () => {
  let control: RequestControl;
  let pausedPageAction: (details: {
    timeoutMs: number;
    lateMs: number;
    graceMs: number;
    request: RequestMessage;
  }) => void;
  const requestMsg = {
    type: "request",
    requestId,
    namespace: "test-namespace",
    command: "test-command",
  } as RequestMessage;

  beforeAll(() => {
    jest.resetAllMocks();
    sut = new RequestManager(logProvider);
    control = createControl();
    logger = LoggerMock.mock.instances[0];

    mocked(createRequestHandler).mockReturnValueOnce(Promise.resolve());

    void sut.processRequest(requestMsg);

    const [_requestSentToHandler, onStart, _onTimeout, onPausedPage] =
      mocked(createRequestHandler).mock.calls[0];
    onStart(control);
    pausedPageAction = onPausedPage!;
  });

  test("should warn on the console and keep the request", () => {
    const details = {
      request: requestMsg,
      timeoutMs: 30000,
      lateMs: 125000,
      graceMs: 5000,
    };

    pausedPageAction(details);

    expect(logger.warn).toHaveBeenCalledTimes(1);
    expect(logger.error).not.toHaveBeenCalled();
    const [, logDetails, logOptions] = logger.warn.mock.calls[0];
    expect(logDetails).toEqual({
      requestId,
      namespace: requestMsg.namespace,
      command: requestMsg.command,
      timeoutMs: details.timeoutMs,
      lateMs: details.lateMs,
      graceMs: details.graceMs,
    });
    expect(logOptions).toEqual({ duplicateMessageToConsole: true });
  });

  test("should still hand the answer to the handler", () => {
    const responseMsg = {
      type: "response",
      requestId,
    } as ResponseMessage;

    sut.processResponse(responseMsg);

    expect(control.handleResponse).toHaveBeenCalledWith(responseMsg);
    expect(logger.error).not.toHaveBeenCalled();
    expect(sanitizeDownstreamMessage).not.toHaveBeenCalled();
  });
});

describe("when a request timeout override is received", () => {
  const overrideMsg: RequestTimeoutOverrideMessage = {
    type: "requestTimeoutOverride",
    requestId,
    namespace: "test-namespace",
    command: "test-command",
    overrideTimeoutMs: 60000,
  };

  describe("for a request that is in flight", () => {
    let control: RequestControl;

    beforeAll(() => {
      jest.resetAllMocks();
      sut = new RequestManager(logProvider);
      control = createControl();
      logger = LoggerMock.mock.instances[0];

      mocked(createRequestHandler).mockReturnValueOnce(Promise.resolve());
      void sut.processRequest({
        type: "request",
        requestId,
        namespace: overrideMsg.namespace,
        command: overrideMsg.command,
      } as RequestMessage);
      mocked(createRequestHandler).mock.calls[0][1](control);

      sut.processRequestTimeoutOverride(overrideMsg);
    });

    test("should override the timeout on the request", () => {
      expect(control.overrideTimeout).toHaveBeenCalledWith(
        overrideMsg.overrideTimeoutMs,
      );
    });

    test("should not warn, error, or record a metric", () => {
      expect(logger.warn).not.toHaveBeenCalled();
      expect(logger.error).not.toHaveBeenCalled();
      expect(MetricRecorderMock).not.toHaveBeenCalled();
    });

    test("should log that the override was applied", () => {
      expect(logger.debug).toHaveBeenCalledTimes(1);
      const logDetails = logger.debug.mock.calls[0][1];
      expect(logDetails!.requestId).toEqual(requestId);
      expect(logDetails!.overrideTimeoutMs).toEqual(
        overrideMsg.overrideTimeoutMs,
      );
    });

    test("should keep the request able to receive its response", () => {
      const responseMsg = {
        type: "response",
        requestId,
      } as ResponseMessage;

      sut.processResponse(responseMsg);

      expect(control.handleResponse).toHaveBeenCalledWith(responseMsg);
      expect(logger.error).not.toHaveBeenCalled();
    });
  });

  describe("for a request that is not found", () => {
    let metricRecorder: MockedObject<ConnectMetricRecorder>;

    beforeAll(() => {
      jest.resetAllMocks();

      sut = new RequestManager(logProvider);
      logger = LoggerMock.mock.instances[0];

      sut.processRequestTimeoutOverride(overrideMsg);

      metricRecorder = MetricRecorderMock.mock.instances[0];
    });

    test("should warn with the details of the request", () => {
      expect(logger.warn).toHaveBeenCalledTimes(1);
      const logDetails = logger.warn.mock.calls[0][1];
      expect(logDetails!.requestId).toEqual(requestId);
      expect(logDetails!.namespace).toEqual(overrideMsg.namespace);
      expect(logDetails!.command).toEqual(overrideMsg.command);
      expect(logDetails!.overrideTimeoutMs).toEqual(
        overrideMsg.overrideTimeoutMs,
      );
    });

    test("should record the metric in the namespace of the command", () => {
      expect(MetricRecorderMock).toHaveBeenCalledWith({
        namespace: overrideMsg.namespace,
        provider: logProvider,
      });
      expect(metricRecorder.recordCount).toHaveBeenCalledWith(
        "RequestTimeoutUpdateNotFound",
        1,
        { dimensions: { RequestCommand: overrideMsg.command } },
      );
    });

    test("should not log an error", () => {
      expect(logger.error).not.toHaveBeenCalled();
    });
  });

  describe("for a request that refuses the override", () => {
    let control: RequestControl;

    const processOverrideThrowing = (error: unknown) => {
      jest.resetAllMocks();
      sut = new RequestManager(logProvider);
      control = createControl();
      logger = LoggerMock.mock.instances[0];

      mocked(control.overrideTimeout).mockImplementation(() => {
        throw error;
      });

      mocked(createRequestHandler).mockReturnValueOnce(Promise.resolve());
      void sut.processRequest({
        type: "request",
        requestId,
        namespace: overrideMsg.namespace,
        command: overrideMsg.command,
      } as RequestMessage);
      mocked(createRequestHandler).mock.calls[0][1](control);

      sut.processRequestTimeoutOverride(overrideMsg);
    };

    test("should log an error with the details of the request", () => {
      const error = new RequestTimeoutOverrideError("test failure");

      processOverrideThrowing(error);

      expect(logger.error).toHaveBeenCalledTimes(1);
      expect(logger.error.mock.calls[0][0]).toEqual(
        "Request timeout override was refused",
      );
      const logDetails = logger.error.mock.calls[0][1];
      expect(logDetails!.requestId).toEqual(requestId);
      expect(logDetails!.namespace).toEqual(overrideMsg.namespace);
      expect(logDetails!.command).toEqual(overrideMsg.command);
      expect(logDetails!.overrideTimeoutMs).toEqual(
        overrideMsg.overrideTimeoutMs,
      );
      expect(logDetails!.error).toEqual(error);
    });

    test("should log an error for a failure it does not recognize", () => {
      const error = new Error("something else went wrong");

      processOverrideThrowing(error);

      expect(logger.error).toHaveBeenCalledTimes(1);
      const logDetails = logger.error.mock.calls[0][1];
      expect(logDetails!.error).toEqual(error);
    });

    test("should not log that the override was applied", () => {
      processOverrideThrowing(new RequestTimeoutOverrideError("test failure"));

      expect(logger.debug).not.toHaveBeenCalled();
    });

    test("should not record the not found metric", () => {
      processOverrideThrowing(new RequestTimeoutOverrideError("test failure"));

      expect(logger.warn).not.toHaveBeenCalled();
      expect(MetricRecorderMock).not.toHaveBeenCalled();
    });
  });
});
