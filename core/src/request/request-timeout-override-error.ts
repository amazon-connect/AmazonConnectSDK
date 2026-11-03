/**
 * Thrown when a request cannot apply an override of its client timeout.
 *
 * The only way to reach this is a duration that is not a finite number of
 * milliseconds greater than zero. The value crosses a message channel, and
 * `setTimeout` treats a zero, a negative, or a `NaN` as fire immediately, so
 * applying it would end a healthy request at once.
 *
 * The request keeps the timeout it already had, which is the 30 second default
 * in every case the engine produces today. The caller is expected to catch this
 * and report it, since a subject that sends an override it cannot apply is
 * worth surfacing.
 */
export class RequestTimeoutOverrideError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RequestTimeoutOverrideError";
  }
}
