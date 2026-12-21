export interface UpstreamMessageOrigin {
  _type: string;
  providerId: string;
}

export interface HasUpstreamMessageOrigin {
  messageOrigin: UpstreamMessageOrigin;
}

/**
 * Tells a bare origin apart from a `ProxySubscribeParams` object. An origin
 * always carries a string `_type`, and the params object never does.
 */
export function isUpstreamMessageOrigin(
  value: unknown,
): value is UpstreamMessageOrigin {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as Partial<UpstreamMessageOrigin>)._type === "string"
  );
}
