import { AmazonConnectNamespace } from "../../amazon-connect-namespace";

export type SubscriptionTopicKey = string;
export type SubscriptionTopicParameter = string;

export type SubscriptionTopic = {
  namespace: AmazonConnectNamespace;
  key: SubscriptionTopicKey;
  parameter?: SubscriptionTopicParameter;
};

export type ModuleSubscriptionTopic = Omit<SubscriptionTopic, "namespace">;

export type SubscriptionHandlerData = object;

export type SubscriptionHandler<
  T extends SubscriptionHandlerData = SubscriptionHandlerData,
> = (evt: T) => Promise<void>;

/**
 * A single subscription option value. Options are flat, so every value is a
 * primitive.
 */
export type SubscriptionOptionValue = string | number | boolean;

/**
 * Optional, flat key-value pairs a subscriber sends when it subscribes. The
 * module that owns the topic reads them when the subscription is created.
 *
 * Options are one-shot. They ride on the single subscribe message and are
 * never stored on the client, so a reconnect does not resend them.
 *
 * A key set to `undefined` means the same as a missing key. Feature packages
 * narrow this per event with a `type` alias, because an `interface` does not
 * satisfy this index-signature constraint.
 */
export type SubscriptionOptions = Record<
  string,
  SubscriptionOptionValue | undefined
>;

export type SubscriptionHandlerId = string;
export type SubscriptionHandlerIdMapping = {
  handler: SubscriptionHandler;
  handlerId: SubscriptionHandlerId;
};

export type SubscriptionTopicHandlerIdItem = {
  topic: SubscriptionTopic;
  handlerId: SubscriptionHandlerId;
};
