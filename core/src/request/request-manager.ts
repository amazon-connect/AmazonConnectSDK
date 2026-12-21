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
import { ConnectResponseData, RequestId } from "./request-handlers";

export class RequestManager {
  private readonly requestMap: Map<RequestId, RequestControl>;
  private readonly logger: ConnectLogger;
  private readonly provider: LogProvider & MetricProvider;

  constructor(provider: LogProvider & MetricProvider) {
    this.requestMap = new Map();
    this.provider = provider;
    this.logger = new ConnectLogger({
      provider,
      source: "core.requestManager",
    });
  }

  processRequest<TResponse extends ConnectResponseData>(
    request: RequestMessage,
  ): Promise<TResponse> {
    const { requestId } = request;

    return createRequestHandler(
      request,
      (control) => this.requestMap.set(requestId, control),
      ({ request, timeoutMs }) => this.handleTimeout(request, timeoutMs),
      ({ request, timeoutMs, lateMs, graceMs }) =>
        this.handlePausedPage(request, timeoutMs, lateMs, graceMs),
    );
  }

  processResponse(response: ResponseMessage): void {
    const { requestId } = response;

    const control = this.requestMap.get(requestId);

    if (!control) {
      // The proxy is implemented such that this should never happen
      this.logger.error("Returned a response message with no handler", {
        message: sanitizeDownstreamMessage(response),
      });
      return;
    }

    control.handleResponse(response);
    this.requestMap.delete(requestId);
  }

  /**
   * Applies the timeout the subject named for one in flight request.
   *
   * A requestId the manager no longer tracks has nothing left to time out,
   * which covers both a request that already answered and one that already
   * timed out. That case only reports itself and takes no other action.
   */
  processRequestTimeoutOverride(msg: RequestTimeoutOverrideMessage): void {
    const { requestId, namespace, command, overrideTimeoutMs } = msg;

    const control = this.requestMap.get(requestId);

    if (!control) {
      this.logger.warn("Request to override timeout was not found", {
        requestId,
        namespace,
        command,
        overrideTimeoutMs,
      });

      new ConnectMetricRecorder({
        namespace,
        provider: this.provider,
      }).recordCount("RequestTimeoutUpdateNotFound", 1, {
        dimensions: { RequestCommand: command },
      });

      return;
    }

    try {
      control.overrideTimeout(overrideTimeoutMs);
    } catch (error) {
      // The request refused the duration and kept the one it already had, so
      // there is nothing to do beyond reporting the refusal.
      this.logger.error("Request timeout override was refused", {
        requestId,
        namespace,
        command,
        overrideTimeoutMs,
        error,
      });
      return;
    }

    this.logger.debug("Applied a request timeout override", {
      requestId,
      namespace,
      command,
      overrideTimeoutMs,
    });
  }

  private handleTimeout(request: RequestMessage, timeoutMs: number): void {
    const { requestId, namespace, command } = request;
    this.requestMap.delete(requestId);

    this.logger.error("Client request timeout", {
      requestId,
      namespace,
      command,
      timeoutMs,
    });
  }

  /**
   * Reports a request whose timer ran well after it was due because the page
   * was paused in between. The request stays tracked while it is held open
   * for the grace: it either completes as usual or reaches
   * {@link handleTimeout} when the grace runs out.
   */
  private handlePausedPage(
    request: RequestMessage,
    timeoutMs: number,
    lateMs: number,
    graceMs: number,
  ): void {
    const { requestId, namespace, command } = request;

    this.logger.warn(
      "Request timer ran late on a paused page, holding the request open",
      {
        requestId,
        namespace,
        command,
        timeoutMs,
        lateMs,
        graceMs,
      },
      { duplicateMessageToConsole: true },
    );
  }
}
