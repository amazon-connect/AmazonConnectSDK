import { AmazonConnectNamespace } from "../amazon-connect-namespace";
import { LogLevel } from "../logging";
import { ProxySubjectStatus } from "../proxy";
import {
  ConnectRequest,
  ConnectRequestData,
  ConnectResponse,
  RequestId,
} from "../request";
import {
  SubscriptionHandlerId,
  SubscriptionOptions,
  SubscriptionTopic,
} from "./subscription";
import { HasUpstreamMessageOrigin } from "./upstream-message-origin";

export type RequestMessage<T extends ConnectRequestData = ConnectRequestData> =
  {
    type: "request";
  } & ConnectRequest<T> &
    HasUpstreamMessageOrigin;

export type SubscribeMessage = {
  type: "subscribe";
  topic: SubscriptionTopic;
  handlerId: SubscriptionHandlerId;
  options?: SubscriptionOptions;
} & HasUpstreamMessageOrigin;

export type UnsubscribeMessage = {
  type: "unsubscribe";
  topic: SubscriptionTopic;
} & HasUpstreamMessageOrigin;

export type LogMessage = {
  type: "log";
  level: LogLevel;
  source: string;
  time: Date;
  message: string;
  loggerId: string;
  data?: Record<string, unknown>;
  context: Record<string, unknown>;
} & HasUpstreamMessageOrigin;

export type MetricMessage = {
  type: "metric";
  namespace: string;
  metricName: string;
  unit: string;
  value: number;
  time: Date;
  dimensions: Record<string, string>;
  optionalDimensions: Record<string, string>;
} & HasUpstreamMessageOrigin;

export type CloseChannelMessage = {
  type: "closeChannel";
};

export type HealthCheckMessage = {
  type: "healthCheck";
} & HasUpstreamMessageOrigin;

export type UpstreamMessage =
  | RequestMessage
  | SubscribeMessage
  | UnsubscribeMessage
  | LogMessage
  | MetricMessage
  | CloseChannelMessage
  | HealthCheckMessage;

export type AcknowledgeMessage<
  T extends ProxySubjectStatus = ProxySubjectStatus,
> = {
  type: "acknowledge";
  connectionId: string;
  status: T;
  healthCheckInterval: number;
};

export type ErrorMessage<T extends ProxySubjectStatus = ProxySubjectStatus> = {
  type: "error";
  message: string;
  key: string;
  isFatal: boolean;
  status: T;
  details?: Record<string, unknown>;
};

export type ResponseMessage = {
  type: "response";
} & ConnectResponse;

export type PublishMessage = {
  type: "publish";
  topic: SubscriptionTopic;
  data: object;
  handlerId?: SubscriptionHandlerId;
};

export type HealthCheckResponseMessage = {
  type: "healthCheckResponse";
  time: number;
  counter: number;
};

/**
 * Replaces the client timeout for a single in flight request.
 *
 * The subject sends this soon after it accepts a request whose handler declares
 * a budget other than the client default. It is not the response. It tells the
 * proxy how long to wait for this one requestId, and the request continues to
 * complete through an ordinary {@link ResponseMessage}.
 *
 * `overrideTimeoutMs` is in milliseconds and replaces the default outright, so
 * it can name a duration either longer or shorter than the default. The proxy
 * measures it from the moment the message arrives rather than from when the
 * request was sent.
 *
 * The namespace and command ride along because the request they belong to may
 * already be gone. A request that completes before this message arrives leaves
 * nothing to look them up from, and that is the case worth reporting.
 */
export type RequestTimeoutOverrideMessage = {
  type: "requestTimeoutOverride";
  namespace: AmazonConnectNamespace;
  command: string;
  requestId: RequestId;
  overrideTimeoutMs: number;
};

export type DownstreamMessage<
  T extends ProxySubjectStatus = ProxySubjectStatus,
> =
  | AcknowledgeMessage<T>
  | ResponseMessage
  | PublishMessage
  | ErrorMessage<T>
  | HealthCheckResponseMessage
  | RequestTimeoutOverrideMessage;
