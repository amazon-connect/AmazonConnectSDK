import type { UpstreamMessageOrigin } from "../messaging";
import type { SubscriptionOptions } from "../messaging/subscription";
import type {
  ComponentChannelDownstreamSender,
  ComponentChannelUpstreamHandlerSetter,
} from "./component-channel-types";

/**
 * Parameters for adding an iframe-based child channel.
 * Used with the addChildIframeChannel method.
 */
export type AddChildChannelPortParams = {
  connectionId: string;
  port: MessagePort;
  providerId: string;
};

/**
 * Parameters for adding a component-based child channel.
 * Used with the addChildComponentChannel method.
 */
export type AddChildChannelDirectParams = {
  connectionId: string;
  providerId: string;
  sendDownstreamMessage: ComponentChannelDownstreamSender;
  setUpstreamMessageHandler: ComponentChannelUpstreamHandlerSetter;
};

/**
 * Optional inputs for `Proxy.subscribe` beyond the topic and handler.
 * Passing this object instead of a bare origin keeps an origin and
 * subscription options apart, whatever keys the options contain.
 */
export interface ProxySubscribeParams {
  /** Origin to stamp on the subscribe message. Defaults to this proxy's. */
  origin?: UpstreamMessageOrigin;
  /** One-shot subscription options sent with this subscribe only. */
  options?: SubscriptionOptions;
}
