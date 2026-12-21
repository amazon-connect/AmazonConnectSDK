import {
  ConnectClientConfig,
  ConnectClientConfigDeprecated,
  ConnectClientConfigOptional,
  ConnectClientWithOptionalConfig,
} from "@amazon-connect/core";

import { contactNamespace } from "./namespace";
import { ContactRoutes } from "./routes";
import { ContactState, ParticipantState } from "./states";
import { ContactLifecycleTopicKey, ContactTopicKey } from "./topic-keys";
import {
  AddParticipantResult,
  AgentQuickConnect,
  AttributeDetail,
  ContactAttributeFilter,
  ContactAttributeKey,
  ContactChannelType,
  ContactClearedHandler,
  ContactConnectedHandler,
  ContactConnectingHandler,
  ContactData,
  ContactDestroyedHandler,
  ContactErrorHandler,
  ContactIncomingHandler,
  ContactMissedHandler,
  ContactPendingHandler,
  ContactStartingAcwHandler,
  ContactStateChangedHandler,
  ContactType,
  GetAllContactAttributesRequest,
  GetAttributesRequest,
  GetContactAttributeRequest,
  GetContactAttributeResult,
  GetContactAttributesRequest,
  GetPreviewConfigurationResponse,
  InitiationMethod,
  InstanceDetails,
  IsACWEnabledResult,
  ListContactsResult,
  ParticipantAddedHandler,
  ParticipantData,
  ParticipantDisconnectedHandler,
  ParticipantStateChangedHandler,
  Queue,
  QueueQuickConnect,
  QuickConnect,
} from "./types";

export class ContactClient extends ConnectClientWithOptionalConfig {
  /**
   * Creates a new ContactClient instance with the specified configuration.
   *
   * @param config - The configuration for the client. Can be provided as:
   *   - An AmazonConnectProvider instance directly: `new ContactClient(provider)`
   *   - An object with provider: `new ContactClient({ provider })`
   *
   * @example
   * ```typescript
   * // Recommended: Pass provider directly
   * const client = new ContactClient(provider);
   *
   * // Alternative: Pass as object
   * const client = new ContactClient({ provider });
   * ```
   */
  constructor(config: ConnectClientConfig);

  /**
   * @deprecated Calling ContactClient without AmazonConnectProvider is deprecated and will be removed in a future version.
   * Please provide an AmazonConnectProvider instance: `new ContactClient(provider)`
   */
  constructor(config?: ConnectClientConfigDeprecated);

  constructor(config: ConnectClientConfigOptional) {
    super(contactNamespace, config);
  }

  // requests
  /**
   * Retrieves every attribute on a contact.
   *
   * @param contactId - The unique identifier for the contact
   * @returns Promise resolving to a map of attribute key to value. An attribute
   * whose value is unset is present with an empty string.
   */
  getAllContactAttributes(contactId: string): Promise<Record<string, string>> {
    const requestData: GetAllContactAttributesRequest = { contactId };

    return this.context.proxy.request(
      ContactRoutes.getAllContactAttributes,
      requestData,
    );
  }

  /**
   * Retrieves the requested attributes on a contact.
   *
   * @param contactId - The unique identifier for the contact
   * @param attributes - The attribute keys to retrieve
   * @returns Promise resolving to a map of attribute key to value, containing
   * only the requested keys that exist on the contact. An attribute whose value
   * is unset is present with an empty string.
   */
  getContactAttributes(
    contactId: string,
    attributes: ContactAttributeKey[],
  ): Promise<Record<string, string>> {
    const requestData: GetContactAttributesRequest = {
      contactId,
      attributes,
    };

    return this.context.proxy.request(
      ContactRoutes.getContactAttributes,
      requestData,
    );
  }

  /**
   * Retrieves a single attribute value from a contact.
   *
   * @param contactId - The unique identifier for the contact
   * @param attribute - The attribute key to retrieve
   * @returns Promise resolving to the attribute value, or `undefined` when the
   * contact has no such attribute
   */
  async getContactAttribute(
    contactId: string,
    attribute: ContactAttributeKey,
  ): Promise<string | undefined> {
    const requestData: GetContactAttributeRequest = {
      contactId,
      attribute,
    };

    const { value } =
      await this.context.proxy.request<GetContactAttributeResult>(
        ContactRoutes.getContactAttribute,
        requestData,
      );

    return value;
  }

  /**
   * @deprecated Use `getContactAttributes` for specific keys, or
   * `getAllContactAttributes` in place of the `"*"` filter.
   *
   * Each key holds an `AttributeDetail` object rather than a plain string
   * value. Read `.value` to get the string, or use one of the replacements
   * above, which return plain strings.
   */
  getAttributes(
    contactId: string,
    attributes: ContactAttributeFilter,
  ): Promise<Record<string, AttributeDetail>> {
    const requestData: GetAttributesRequest = {
      contactId,
      attributes,
    };

    return this.context.proxy.request(ContactRoutes.getAttributes, requestData);
  }

  /**
   * @deprecated Use `getContactAttribute`.
   *
   * Hands back the `AttributeDetail` object for the key rather than a plain
   * string, and `undefined` when the contact has no such attribute. Read
   * `.value` to get the string, or use `getContactAttribute`, which returns the
   * string directly.
   */
  async getAttribute(
    contactId: string,
    attribute: string,
  ): Promise<AttributeDetail | undefined> {
    const result = await this.getAttributes(contactId, [attribute]);
    return result[attribute];
  }

  async getInitialContactId(contactId: string): Promise<string | undefined> {
    const data: Record<string, string> = await this.context.proxy.request(
      ContactRoutes.getInitialContactId,
      { contactId },
    );
    return data.initialContactId;
  }

  /**
   * @deprecated Use `getChannelType` instead.
   */
  async getType(contactId: string): Promise<ContactType> {
    const data: Record<string, ContactType> = await this.context.proxy.request(
      ContactRoutes.getType,
      { contactId },
    );
    return data.type;
  }

  async getStateDuration(contactId: string): Promise<number> {
    const data: Record<string, number> = await this.context.proxy.request(
      ContactRoutes.getStateDuration,
      { contactId },
    );
    return data.stateDuration;
  }

  getQueue(contactId: string): Promise<Queue> {
    return this.context.proxy.request(ContactRoutes.getQueue, {
      contactId,
    });
  }

  async getQueueTimestamp(contactId: string): Promise<Date | undefined> {
    const data: Record<string, Date> = await this.context.proxy.request(
      ContactRoutes.getQueueTimestamp,
      { contactId },
    );
    return data.queueTimestamp;
  }

  onStartingAcw(handler: ContactStartingAcwHandler, contactId?: string) {
    this.context.proxy.subscribe(
      { key: ContactLifecycleTopicKey.StartingACW, parameter: contactId },
      handler,
    );
  }
  /**
   * @deprecated Use `onCleared` instead.
   */
  onDestroyed(handler: ContactDestroyedHandler, contactId?: string): void {
    this.context.proxy.subscribe(
      { key: ContactLifecycleTopicKey.Destroyed, parameter: contactId },
      handler,
    );
  }
  onConnected(handler: ContactConnectedHandler, contactId?: string): void {
    this.context.proxy.subscribe(
      { key: ContactLifecycleTopicKey.Connected, parameter: contactId },
      handler,
    );
  }

  onMissed(handler: ContactMissedHandler, contactId?: string): void {
    this.context.proxy.subscribe(
      { key: ContactLifecycleTopicKey.Missed, parameter: contactId },
      handler,
    );
  }

  onIncoming(handler: ContactIncomingHandler, contactId?: string): void {
    this.context.proxy.subscribe(
      { key: ContactLifecycleTopicKey.Incoming, parameter: contactId },
      handler,
    );
  }
  offStartingAcw(handler: ContactStartingAcwHandler, contactId?: string) {
    this.context.proxy.unsubscribe(
      { key: ContactLifecycleTopicKey.StartingACW, parameter: contactId },
      handler,
    );
  }
  /**
   * @deprecated Use `offCleared` instead.
   */
  offDestroyed(handler: ContactDestroyedHandler, contactId?: string): void {
    this.context.proxy.unsubscribe(
      { key: ContactLifecycleTopicKey.Destroyed, parameter: contactId },
      handler,
    );
  }
  offMissed(handler: ContactMissedHandler, contactId?: string): void {
    this.context.proxy.unsubscribe(
      { key: ContactLifecycleTopicKey.Missed, parameter: contactId },
      handler,
    );
  }

  offIncoming(handler: ContactIncomingHandler, contactId?: string): void {
    this.context.proxy.unsubscribe(
      { key: ContactLifecycleTopicKey.Incoming, parameter: contactId },
      handler,
    );
  }
  offConnected(handler: ContactConnectedHandler, contactId?: string): void {
    this.context.proxy.unsubscribe(
      { key: ContactLifecycleTopicKey.Connected, parameter: contactId },
      handler,
    );
  }

  /**
   * Subscribes to events fired while a contact is being connected.
   *
   * @param handler - Event handler invoked when a contact transitions into the connecting state
   * @param contactId - Optional contact ID to filter events for a specific contact
   */
  onConnecting(handler: ContactConnectingHandler, contactId?: string): void {
    this.context.proxy.subscribe(
      { key: ContactLifecycleTopicKey.Connecting, parameter: contactId },
      handler,
    );
  }

  /**
   * Unsubscribes from contact connecting events.
   */
  offConnecting(handler: ContactConnectingHandler, contactId?: string): void {
    this.context.proxy.unsubscribe(
      { key: ContactLifecycleTopicKey.Connecting, parameter: contactId },
      handler,
    );
  }

  /**
   * Subscribes to events fired when a contact enters the error state.
   *
   * @param handler - Event handler invoked when a contact transitions into the error state
   * @param contactId - Optional contact ID to filter events for a specific contact
   */
  onError(handler: ContactErrorHandler, contactId?: string): void {
    this.context.proxy.subscribe(
      { key: ContactLifecycleTopicKey.Error, parameter: contactId },
      handler,
    );
  }

  /**
   * Unsubscribes from contact error events.
   */
  offError(handler: ContactErrorHandler, contactId?: string): void {
    this.context.proxy.unsubscribe(
      { key: ContactLifecycleTopicKey.Error, parameter: contactId },
      handler,
    );
  }

  /**
   * Subscribes to events fired when a contact enters the pending state.
   *
   * @param handler - Event handler invoked when a contact transitions into the pending state
   * @param contactId - Optional contact ID to filter events for a specific contact
   */
  onPending(handler: ContactPendingHandler, contactId?: string): void {
    this.context.proxy.subscribe(
      { key: ContactLifecycleTopicKey.Pending, parameter: contactId },
      handler,
    );
  }

  /**
   * Unsubscribes from contact pending events.
   */
  offPending(handler: ContactPendingHandler, contactId?: string): void {
    this.context.proxy.unsubscribe(
      { key: ContactLifecycleTopicKey.Pending, parameter: contactId },
      handler,
    );
  }

  async getChannelType(contactId: string): Promise<ContactChannelType> {
    return await this.context.proxy.request(ContactRoutes.getChannelType, {
      contactId,
    });
  }

  addParticipant(
    contactId: string,
    quickConnect: QuickConnect,
  ): Promise<AddParticipantResult> {
    return this.context.proxy.request(ContactRoutes.addParticipant, {
      contactId,
      quickConnect,
    });
  }

  transfer(
    contactId: string,
    quickConnect: AgentQuickConnect | QueueQuickConnect,
  ): Promise<void> {
    return this.context.proxy.request(ContactRoutes.transfer, {
      contactId,
      quickConnect,
    });
  }

  onCleared(handler: ContactClearedHandler, contactId?: string): void {
    this.context.proxy.subscribe(
      { key: ContactLifecycleTopicKey.Cleared, parameter: contactId },
      handler,
    );
  }

  offCleared(handler: ContactClearedHandler, contactId?: string): void {
    this.context.proxy.unsubscribe(
      { key: ContactLifecycleTopicKey.Cleared, parameter: contactId },
      handler,
    );
  }

  accept(contactId: string): Promise<void> {
    return this.context.proxy.request(ContactRoutes.accept, {
      contactId,
    });
  }

  /**
   * Rejects an incoming contact.
   *
   * @param contactId - The unique identifier for the contact
   */
  reject(contactId: string): Promise<void> {
    return this.context.proxy.request<void>(ContactRoutes.reject, {
      contactId,
    });
  }

  /**
   * Disconnects the current user from the contact.
   *
   * @param contactId - The unique identifier for the contact
   */
  disconnectSelf(contactId: string): Promise<void> {
    return this.context.proxy.request<void>(ContactRoutes.disconnectSelf, {
      contactId,
    });
  }

  /**
   * Returns whether the contact is configured for auto-accept.
   *
   * @param contactId - The unique identifier for the contact
   * @returns Promise resolving to `true` when auto-accept is enabled
   */
  async isAutoAcceptEnabled(contactId: string): Promise<boolean> {
    const { isAutoAcceptEnabled } = await this.context.proxy.request<{
      isAutoAcceptEnabled: boolean;
    }>(ContactRoutes.isAutoAcceptEnabled, {
      contactId,
    });

    return isAutoAcceptEnabled;
  }

  clear(contactId: string): Promise<void> {
    return this.context.proxy.request(ContactRoutes.clear, {
      contactId,
    });
  }

  async isPreviewMode(contactId: string): Promise<boolean> {
    const response: Record<string, boolean> = await this.context.proxy.request(
      ContactRoutes.isPreviewMode,
      { contactId },
    );

    return response.isPreviewMode;
  }

  async getPreviewConfiguration(
    contactId: string,
  ): Promise<GetPreviewConfigurationResponse> {
    const response: GetPreviewConfigurationResponse =
      await this.context.proxy.request(ContactRoutes.getPreviewConfiguration, {
        contactId,
      });

    return response;
  }

  async engagePreviewContact(contactId: string): Promise<AddParticipantResult> {
    return this.context.proxy.request(ContactRoutes.engagePreviewContact, {
      contactId,
    });
  }

  async getContactRegion(contactId: string): Promise<string> {
    const { region } = await this.context.proxy.request<{
      region: string;
    }>(ContactRoutes.getContactRegion, {
      contactId,
    });
    return region;
  }

  async getInstanceDetails(contactId: string): Promise<InstanceDetails> {
    return await this.context.proxy.request(ContactRoutes.getInstanceDetails, {
      contactId,
    });
  }

  /**
   * Retrieves all participants associated with a specific contact.
   * @param contactId - The unique identifier for the contact
   * @returns Promise resolving to array of participant information
   */
  listParticipants(contactId: string): Promise<ParticipantData[]> {
    return this.context.proxy.request(ContactRoutes.listParticipants, {
      contactId,
    });
  }

  /**
   * Retrieves information for a specific participant.
   * @param participantId - The unique identifier for the participant
   * @returns Promise resolving to participant information
   */
  getParticipant(participantId: string): Promise<ParticipantData> {
    return this.context.proxy.request(ContactRoutes.getParticipant, {
      participantId,
    });
  }

  /**
   * Retrieves the current state of a specific participant.
   * @param participantId - The unique identifier for the participant
   * @returns Promise resolving to current participant state
   */
  getParticipantState(participantId: string): Promise<ParticipantState> {
    return this.context.proxy.request(ContactRoutes.getParticipantState, {
      participantId,
    });
  }

  /**
   * Disconnects a specific participant from the contact.
   * @param participantId - The unique identifier for the participant to disconnect
   * @returns Promise resolving when the participant is disconnected
   */
  disconnectParticipant(participantId: string): Promise<void> {
    return this.context.proxy.request(ContactRoutes.disconnectParticipant, {
      participantId,
    });
  }

  /**
   * Retrieves detailed information for a specific contact by its ID.
   * @param contactId - The unique identifier for the contact
   * @returns Promise resolving to detailed contact information
   */
  getContact(contactId: string): Promise<ContactData> {
    return this.context.proxy.request(ContactRoutes.getContact, {
      contactId,
    });
  }

  /**
   * Retrieves the current state of a specific contact.
   * @param contactId - The unique identifier for the contact
   * @returns The current contact state
   */
  getContactState(contactId: string): Promise<ContactState> {
    return this.context.proxy.request(ContactRoutes.getContactState, {
      contactId,
    });
  }

  /**
   * Lists all contacts for the current agent.
   * @returns Promise resolving to array of contact information
   */
  listContacts(): Promise<ListContactsResult> {
    return this.context.proxy.request(ContactRoutes.listContacts);
  }

  /**
   * Retrieves how a contact was initiated, such as an inbound call, an outbound call, or a
   * transfer. New initiation methods may be added, so treat an unrecognized value as valid
   * rather than assuming the documented set is exhaustive.
   *
   * @param contactId - The unique identifier for the contact.
   * @returns The contact's initiation method.
   */
  async getInitiationMethod(contactId: string): Promise<InitiationMethod> {
    const { initiationMethod } = await this.context.proxy.request<{
      initiationMethod: InitiationMethod;
    }>(ContactRoutes.getInitiationMethod, { contactId });
    return initiationMethod;
  }

  /**
   * Subscribes to participant added events.
   * @param handler - Event handler function to call when participants are added
   * @param contactId - Optional contact ID to filter events for a specific contact
   */
  onParticipantAdded(
    handler: ParticipantAddedHandler,
    contactId?: string,
  ): void {
    this.context.proxy.subscribe(
      { key: ContactTopicKey.ParticipantAdded, parameter: contactId },
      handler,
    );
  }

  /**
   * Unsubscribes from participant added events.
   * @param handler - Event handler function to remove
   * @param contactId - Optional contact ID to unsubscribe from specific contact events
   */
  offParticipantAdded(
    handler: ParticipantAddedHandler,
    contactId?: string,
  ): void {
    this.context.proxy.unsubscribe(
      { key: ContactTopicKey.ParticipantAdded, parameter: contactId },
      handler,
    );
  }

  /**
   * Subscribes to participant disconnected events.
   * @param handler - Event handler function to call when participants disconnect
   * @param contactId - Optional contact ID to filter events for a specific contact
   */
  onParticipantDisconnected(
    handler: ParticipantDisconnectedHandler,
    contactId?: string,
  ): void {
    this.context.proxy.subscribe(
      {
        key: ContactTopicKey.ParticipantDisconnected,
        parameter: contactId,
      },
      handler,
    );
  }

  /**
   * Unsubscribes from participant disconnected events.
   * @param handler - Event handler function to remove
   * @param contactId - Optional contact ID to unsubscribe from specific contact events
   */
  offParticipantDisconnected(
    handler: ParticipantDisconnectedHandler,
    contactId?: string,
  ): void {
    this.context.proxy.unsubscribe(
      {
        key: ContactTopicKey.ParticipantDisconnected,
        parameter: contactId,
      },
      handler,
    );
  }

  /**
   * Subscribes to participant state change events.
   * @param handler - Event handler function to call when participant state changes
   * @param participantId - Optional participant ID to filter events for a specific participant
   */
  onParticipantStateChanged(
    handler: ParticipantStateChangedHandler,
    participantId?: string,
  ): void {
    this.context.proxy.subscribe(
      {
        key: ContactTopicKey.ParticipantStateChanged,
        parameter: participantId,
      },
      handler,
    );
  }

  /**
   * Unsubscribes from participant state change events.
   * @param handler - Event handler function to remove
   * @param participantId - Optional participant ID to unsubscribe from specific participant events
   */
  offParticipantStateChanged(
    handler: ParticipantStateChangedHandler,
    participantId?: string,
  ): void {
    this.context.proxy.unsubscribe(
      {
        key: ContactTopicKey.ParticipantStateChanged,
        parameter: participantId,
      },
      handler,
    );
  }

  /**
   * Enables After Contact Work (ACW) for a specific contact while the agent is
   * connected. Only valid while the contact is in the Connected state and the
   * agent's ACW mode for the contact's channel is `ON_DEMAND` (see
   * `AgentClient.getACWConfigurations`). Idempotent — resolves
   * successfully when ACW is already enabled.
   *
   * The agent is normally shown a confirmation notification when the call
   * resolves and a failure notification when it rejects, including when the
   * change could not be confirmed but may still have been applied. Delivery is
   * best effort, so reflect the promise outcome in your own UI if you need
   * guaranteed feedback.
   *
   * @param contactId - The unique identifier for the contact
   * @returns Promise resolving once ACW has been enabled for the contact
   * @throws Rejects if the contact is not handled by the current agent, if it
   *   is not in the Connected state, or if the agent's ACW mode for the
   *   contact's channel is not `ON_DEMAND`. Also rejects if the change cannot
   *   be confirmed, because it is not confirmed in time or the contact ends
   *   first; it may still have been applied, so call `isACWEnabled` to read
   *   the current state while the contact is still handled by the agent.
   */
  enableACW(contactId: string): Promise<void> {
    return this.context.proxy.request<void>(ContactRoutes.enableACW, {
      contactId,
    });
  }

  /**
   * Disables After Contact Work (ACW) for a contact previously enabled via
   * `enableACW`. Only valid while the contact is in the Connected state.
   *
   * Note that under an agent-level `ON_DEMAND` mode, disabling a contact that
   * was never enabled resolves successfully and produces the same disconnect
   * outcome as not calling this at all — its purpose is to revert a prior
   * `enableACW`.
   *
   * The agent is normally shown a confirmation notification when the call
   * resolves and a failure notification when it rejects, including when the
   * change could not be confirmed but may still have been applied. Delivery is
   * best effort, so reflect the promise outcome in your own UI if you need
   * guaranteed feedback.
   *
   * @param contactId - The unique identifier for the contact
   * @returns Promise resolving once ACW has been disabled for the contact
   * @throws Rejects if the contact is not handled by the current agent, if it
   *   is not in the Connected state, or if the agent's ACW mode for the
   *   contact's channel is not `ON_DEMAND`. Also rejects if the change cannot
   *   be confirmed, because it is not confirmed in time or the contact ends
   *   first; it may still have been applied, so call `isACWEnabled` to read
   *   the current state while the contact is still handled by the agent.
   */
  disableACW(contactId: string): Promise<void> {
    return this.context.proxy.request<void>(ContactRoutes.disableACW, {
      contactId,
    });
  }

  /**
   * Checks whether ACW has been enabled for the given contact with
   * `enableACW`. A contact that was never enabled, or was disabled with
   * `disableACW`, reports `enabled: false`.
   *
   * The result reports the contact-level On Demand setting only, so it is
   * meaningful when the agent's ACW mode for the contact's channel is
   * `ON_DEMAND`. Under mode `ON` the contact enters ACW without `enableACW`,
   * and under mode `OFF` it never does; both report `enabled: false`.
   *
   * This is a point-in-time read: the setting can also be changed by the agent
   * or by another app while the contact is connected.
   *
   * @param contactId - The ID of the contact to check.
   * @returns Promise resolving to an {@link IsACWEnabledResult} whose
   *   `enabled` field is `true` when ACW is enabled for this contact.
   * @throws Rejects if the contact is not handled by the current agent, for
   *   example after it has been cleared. A contact that is in After Contact
   *   Work is still handled by the agent.
   */
  isACWEnabled(contactId: string): Promise<IsACWEnabledResult> {
    return this.context.proxy.request(ContactRoutes.isACWEnabled, {
      contactId,
    });
  }

  /**
   * Subscribes to contact state change events.
   * @param handler - Event handler function to call when contact state changes
   * @param contactId - Optional contact ID to filter events for a specific contact
   */
  onContactStateChanged(
    handler: ContactStateChangedHandler,
    contactId?: string,
  ): void {
    this.context.proxy.subscribe(
      { key: ContactTopicKey.ContactStateChanged, parameter: contactId },
      handler,
    );
  }

  /**
   * Unsubscribes from contact state change events.
   * @param handler - Event handler function to remove
   * @param contactId - Optional contact ID to unsubscribe from specific contact events
   */
  offContactStateChanged(
    handler: ContactStateChangedHandler,
    contactId?: string,
  ): void {
    this.context.proxy.unsubscribe(
      { key: ContactTopicKey.ContactStateChanged, parameter: contactId },
      handler,
    );
  }
}
