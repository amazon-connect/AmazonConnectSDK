import {
  ChildConnectionCloseMessage,
  ChildDownstreamMessage,
} from "./child-connection-messages";
import { sanitizeDownstreamMessage } from "./downstream-message-sanitizer";
import {
  AcknowledgeMessage,
  ErrorMessage,
  HealthCheckResponseMessage,
  PublishMessage,
  RequestTimeoutOverrideMessage,
  ResponseMessage,
} from "./messages";
import { SubscriptionTopic } from "./subscription";

describe("sanitizeDownstreamMessage", () => {
  test("should keep only the connection and status of an AcknowledgeMessage", () => {
    const startTime = new Date(0);
    const message: AcknowledgeMessage = Object.assign(
      {
        type: "acknowledge" as const,
        connectionId: "c",
        status: Object.assign(
          { initialized: true as const, startTime },
          { extra: "value" },
        ),
        healthCheckInterval: -1,
      },
      { foo: "value" },
    );

    const result = sanitizeDownstreamMessage(message);

    expect(result).toStrictEqual({
      type: "acknowledge",
      connectionId: "c",
      status: { initialized: true, startTime },
    });
  });

  test("should drop the message text and details of an ErrorMessage", () => {
    const message: ErrorMessage = {
      type: "error",
      message: "failed",
      key: "k",
      isFatal: false,
      status: { initialized: false },
      details: {
        contact: { foo: "value" },
        topic: { namespace: "n", key: "k", parameter: "p" },
      },
    };

    const result = sanitizeDownstreamMessage(message);

    expect(result).toStrictEqual({
      type: "error",
      key: "k",
      isFatal: false,
      status: { initialized: false },
      details: { topic: { namespace: "n", key: "k", parameter: "p" } },
    });
  });

  test("should drop unlisted fields of a ChildConnectionCloseMessage", () => {
    const message: ChildConnectionCloseMessage = Object.assign(
      { type: "childConnectionClose" as const, connectionId: "c" },
      { foo: "value" },
    );

    const result = sanitizeDownstreamMessage(message);

    expect(result).toStrictEqual({
      type: "childConnectionClose",
      connectionId: "c",
    });
  });

  test("should drop unlisted fields of a RequestTimeoutOverrideMessage", () => {
    const message: RequestTimeoutOverrideMessage = Object.assign(
      {
        type: "requestTimeoutOverride" as const,
        namespace: "test-namespace",
        command: "test-command",
        requestId: "abc-123",
        overrideTimeoutMs: 60000,
      },
      { foo: "value" },
    );

    const result = sanitizeDownstreamMessage(message);

    expect(result).toStrictEqual({
      type: "requestTimeoutOverride",
      namespace: "test-namespace",
      command: "test-command",
      requestId: "abc-123",
      overrideTimeoutMs: 60000,
    });
  });

  test("should keep only the type of a HealthCheckResponseMessage", () => {
    const message: HealthCheckResponseMessage = {
      type: "healthCheckResponse",
      time: 1,
      counter: 2,
    };

    const result = sanitizeDownstreamMessage(message);

    expect(result).toStrictEqual({ type: "healthCheckResponse" });
  });

  test("should sanitize the message of a ChildDownstreamMessage", () => {
    const message: ChildDownstreamMessage = {
      type: "childDownstreamMessage",
      connectionId: "c",
      targetProviderId: "tp",
      message: {
        type: "publish",
        topic: { namespace: "n", key: "k", parameter: "p" },
        handlerId: "123",
        data: { foo: "value" },
      },
    };

    const result = sanitizeDownstreamMessage(message);

    expect(result).toStrictEqual({
      type: "childDownstreamMessage",
      connectionId: "c",
      targetProviderId: "tp",
      message: {
        type: "publish",
        topic: { namespace: "n", key: "k", parameter: "p" },
        handlerId: "123",
      },
    });
  });

  test("should keep the topic and handler and drop the data of a publish message", () => {
    const message: PublishMessage = {
      type: "publish",
      topic: { namespace: "n", key: "k", parameter: "p" },
      handlerId: "123",
      data: { foo: 1 },
    };

    const result = sanitizeDownstreamMessage(message);

    expect(result).toStrictEqual({
      type: "publish",
      topic: { namespace: "n", key: "k", parameter: "p" },
      handlerId: "123",
    });
  });

  test("should drop the data of a successful response message", () => {
    const message: ResponseMessage = Object.assign(
      {
        type: "response" as const,
        isError: false as const,
        namespace: "n",
        requestId: "rid1",
        data: { foo: "value" },
      },
      { foo: "value" },
    );

    const result = sanitizeDownstreamMessage(message);

    expect(result).toStrictEqual({
      type: "response",
      isError: false,
      namespace: "n",
      requestId: "rid1",
    });
  });

  test("should keep the command and listed error details of an error response message", () => {
    const message: ResponseMessage = {
      type: "response",
      isError: true,
      namespace: "n",
      requestId: "rid1",
      errorKey: "ek",
      reason: "Request Handler Error",
      details: {
        command: "c1",
        requestData: { foo: "value" },
        otherField: { foo: "value" },
        errorDetails: {
          name: "AxiosError",
          errorKey: "moduleError",
          timeoutDuration: 30000,
          code: "ECONNABORTED",
          status: 504,
          message: "timeout of 30000ms exceeded",
          reason: "Dependency timeout",
          stack: "AxiosError: timeout\n    at worker.js:1:2",
          contactId: "contact-1",
          details: {
            command: "c2",
            requestData: { foo: "value" },
            errorDetails: {
              name: "ConnectError",
              stack: "ConnectError: inner\n    at worker.js:3:4",
              contactId: "contact-1",
              foo: "value",
            },
          },
          authorizationContext: { contactId: null },
        },
      },
    };

    const result = sanitizeDownstreamMessage(message);

    expect(result).toStrictEqual({
      type: "response",
      isError: true,
      namespace: "n",
      requestId: "rid1",
      errorKey: "ek",
      reason: "Request Handler Error",
      details: {
        command: "c1",
        errorDetails: {
          name: "AxiosError",
          errorKey: "moduleError",
          timeoutDuration: 30000,
          code: "ECONNABORTED",
          status: 504,
          message: "timeout of 30000ms exceeded",
          reason: "Dependency timeout",
          stack: "AxiosError: timeout\n    at worker.js:1:2",
          contactId: "contact-1",
          details: {
            command: "c2",
            errorDetails: {
              name: "ConnectError",
              stack: "ConnectError: inner\n    at worker.js:3:4",
              contactId: "contact-1",
            },
          },
        },
      },
    });
  });

  test("should keep listed keys that the message type does not declare", () => {
    const message: ErrorMessage = Object.assign(
      {
        type: "error" as const,
        message: "m",
        key: "k",
        isFatal: false,
        status: { initialized: false as const },
      },
      {
        stage: "start",
        instanceId: "instance-1",
        config: {
          id: "id-1",
          arn: "arn-1",
          name: "name-1",
          namespace: "ns",
          foo: "value",
        },
        foo: "value",
      },
    );

    const result = sanitizeDownstreamMessage(message);

    expect(result).toStrictEqual({
      type: "error",
      key: "k",
      isFatal: false,
      status: { initialized: false },
      stage: "start",
      instanceId: "instance-1",
      config: { id: "id-1", arn: "arn-1", name: "name-1", namespace: "ns" },
    });
  });

  test("should drop a nested-list key when its value is not an object", () => {
    const message: ErrorMessage = {
      type: "error",
      message: "m",
      key: "k",
      isFatal: false,
      status: { initialized: false },
    };
    Object.assign(message, { status: "ready", details: [{ command: "c1" }] });

    const result = sanitizeDownstreamMessage(message);

    expect(result).toStrictEqual({ type: "error", key: "k", isFatal: false });
  });

  test("should keep the other fields when status and details are absent", () => {
    const message = {
      type: "error",
      message: "m",
      key: "k",
      isFatal: false,
    } as ErrorMessage;

    const result = sanitizeDownstreamMessage(message);

    expect(result).toStrictEqual({ type: "error", key: "k", isFatal: false });
  });

  test("should log only the error name when the process throws an error", () => {
    const sanitizeError = new RangeError("topic unavailable");
    const messageThatWillError: PublishMessage = {
      type: "publish",
      get topic(): SubscriptionTopic {
        throw sanitizeError;
      },
      data: { foo: "value" },
    };

    const result = sanitizeDownstreamMessage(messageThatWillError);

    expect(result).toStrictEqual({
      messageDetails: "error when sanitizing downstream message",
      errorName: "RangeError",
    });
  });

  test("should log UnknownError when the process throws a value that is not an Error", () => {
    const messageThatWillError: PublishMessage = {
      type: "publish",
      get topic(): SubscriptionTopic {
        throw "value";
      },
      data: {},
    };

    const result = sanitizeDownstreamMessage(messageThatWillError);

    expect(result).toStrictEqual({
      messageDetails: "error when sanitizing downstream message",
      errorName: "UnknownError",
    });
  });
});
