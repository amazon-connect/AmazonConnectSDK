import { ConnectError } from "../error";
import { RequestMessage, ResponseMessage } from "../messaging";
import { formatClientTimeoutError } from "./client-timeout-error";
import { ConnectResponseData } from "./request-handlers";
import { RequestTimeoutOverrideError } from "./request-timeout-override-error";

export type ResponseHandler = (msg: ResponseMessage) => void;

/**
 * The handles a caller needs to drive a request that is already in flight.
 *
 * The timer lives inside the promise executor of {@link createRequestHandler},
 * so nothing outside the closure can reach it. This is what the factory hands
 * back through `onStart` in place of a bare {@link ResponseHandler}.
 */
export interface RequestControl {
  handleResponse: ResponseHandler;

  /**
   * Replaces the remaining wait for this request with the given duration in
   * milliseconds, measured from now.
   *
   * The new duration is not required to be longer than the one it replaces.
   *
   * Measuring from now rather than from when the request was sent grants the
   * request whatever time has already elapsed. The subject sends the override
   * as soon as it accepts the request, so the surplus is small, and this is a
   * backstop for a subject that never answers rather than the deadline that
   * ends a request.
   *
   * Nothing here guards against a request that already timed out. The manager
   * drops such a request when the timer fires, so it stops answering to its
   * requestId and never reaches this control again.
   *
   * @throws {RequestTimeoutOverrideError} when the duration is not a finite
   * number greater than zero. The request keeps the timeout it already had.
   */
  overrideTimeout: (overrideTimeoutMs: number) => void;
}

const DEFAULT_TIMEOUT_MS = 30 * 1000;

export function createRequestHandler<TResponse extends ConnectResponseData>(
  request: RequestMessage,
  onStart: (control: RequestControl) => void,
  onTimeout: (details: { timeoutMs: number; request: RequestMessage }) => void,
): Promise<TResponse> {
  return new Promise<TResponse>((resolve, reject) => {
    let isTimedOut = false;
    let timeoutMs = DEFAULT_TIMEOUT_MS;

    const startTimeout = () =>
      setTimeout(() => {
        onTimeout({ timeoutMs, request });
        // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
        reject(formatClientTimeoutError(request, timeoutMs));
        isTimedOut = true;
      }, timeoutMs);

    let timeout = startTimeout();

    const handleResponse = (msg: ResponseMessage) => {
      clearTimeout(timeout);
      if (!isTimedOut) {
        if (msg.isError) {
          reject(new ConnectError(msg));
        } else {
          resolve(msg.data as TResponse);
        }
      }
    };

    const overrideTimeout = (overrideTimeoutMs: number) => {
      if (!Number.isFinite(overrideTimeoutMs) || overrideTimeoutMs <= 0)
        throw new RequestTimeoutOverrideError(
          `Cannot override a request timeout with ${overrideTimeoutMs} milliseconds`,
        );

      clearTimeout(timeout);
      // Held on the closure so a request that does time out reports the
      // duration it was actually given rather than the default.
      timeoutMs = overrideTimeoutMs;
      timeout = startTimeout();
    };

    onStart({ handleResponse, overrideTimeout });
  });
}
