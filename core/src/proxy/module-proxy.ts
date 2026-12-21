import {
  ModuleSubscriptionTopic,
  SubscriptionHandler,
  SubscriptionHandlerData,
  SubscriptionOptions,
} from "../messaging/subscription";
import { ConnectRequestData, ConnectResponseData } from "../request";
import { ProxyConnectionChangedHandler } from "./proxy-connection";
import { ProxyInfo } from "./proxy-info";

export interface ModuleProxy {
  request<T extends ConnectResponseData>(
    command: string,
    data?: ConnectRequestData,
  ): Promise<T>;
  /**
   * Subscribes a handler to a topic in this module's namespace.
   *
   * @param topic The topic to subscribe to.
   * @param handler The handler invoked for each event on the topic.
   * @param options Optional, one-shot options sent with this subscribe only.
   * They are not stored, so a reconnect does not resend them.
   */
  subscribe<
    T extends SubscriptionHandlerData,
    O extends SubscriptionOptions = SubscriptionOptions,
  >(
    topic: ModuleSubscriptionTopic,
    handler: SubscriptionHandler<T>,
    options?: O,
  ): void;
  unsubscribe<T extends SubscriptionHandlerData>(
    topic: ModuleSubscriptionTopic,
    handler: SubscriptionHandler<T>,
  ): void;
  getProxyInfo(): ProxyInfo;
  onConnectionStatusChange(handler: ProxyConnectionChangedHandler): void;
  offConnectionStatusChange(handler: ProxyConnectionChangedHandler): void;
}
