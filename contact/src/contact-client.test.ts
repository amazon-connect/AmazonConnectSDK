import { ModuleContext, ModuleProxy } from "@amazon-connect/core";
import { mock } from "jest-mock-extended";

import { ContactClient } from "./contact-client";
import { ContactRoutes } from "./routes";
import { ContactStateType } from "./states";
import { ContactLifecycleTopicKey, ContactTopicKey } from "./topic-keys";
import { AgentQuickConnect, AttributeDetail, ContactData, FlowQuickConnect, InstanceDetails, Queue, QuickConnect } from "./types";

const currentContact = "CURRENT_CONTACT";

const moduleProxyMock = mock<ModuleProxy>();
const moduleContextMock = mock<ModuleContext>({
  proxy: moduleProxyMock,
});

let sut: ContactClient;

beforeEach(jest.resetAllMocks);

beforeEach(() => {
  sut = new ContactClient({
    context: moduleContextMock,
  });
});

describe("ContactClient", () => {
  describe("Events", () => {
    describe("Starting ACW", () => {
      test("subscribes to event with handler", () => {
        const handler = jest.fn();

        sut.onStartingAcw(handler, currentContact);

        expect(moduleProxyMock.subscribe).toHaveBeenCalledWith(
          {
            key: ContactLifecycleTopicKey.StartingACW,
            parameter: currentContact,
          },
          handler,
        );
      });

      test("unsubscribes from event with handler", () => {
        const handler = jest.fn();

        sut.offStartingAcw(handler, currentContact);

        expect(moduleProxyMock.unsubscribe).toHaveBeenCalledWith(
          {
            key: ContactLifecycleTopicKey.StartingACW,
            parameter: currentContact,
          },
          handler,
        );
      });
    });

    describe("DESTROYED", () => {
      test("subscribes to event with handler", () => {
        const handler = jest.fn();

        sut.onDestroyed(handler, currentContact);

        expect(moduleProxyMock.subscribe).toHaveBeenCalledWith(
          {
            key: ContactLifecycleTopicKey.Destroyed,
            parameter: currentContact,
          },
          handler,
        );
      });

      test("unsubscribes from event with handler", () => {
        const handler = jest.fn();

        sut.offDestroyed(handler, currentContact);

        expect(moduleProxyMock.unsubscribe).toHaveBeenCalledWith(
          {
            key: ContactLifecycleTopicKey.Destroyed,
            parameter: currentContact,
          },
          handler,
        );
      });
    });

    describe("MISSED", () => {
      test("subscribes to event with handler", () => {
        const handler = jest.fn();

        sut.onMissed(handler, currentContact);

        expect(moduleProxyMock.subscribe).toHaveBeenCalledWith(
          { key: ContactLifecycleTopicKey.Missed, parameter: currentContact },
          handler,
        );
      });

      test("unsubscribes from event with handler", () => {
        const handler = jest.fn();

        sut.offMissed(handler, currentContact);

        expect(moduleProxyMock.unsubscribe).toHaveBeenCalledWith(
          { key: ContactLifecycleTopicKey.Missed, parameter: currentContact },
          handler,
        );
      });
    });

    describe("CONNECTED", () => {
      test("subscribes to event with handler", () => {
        const handler = jest.fn();

        sut.onConnected(handler, currentContact);

        expect(moduleProxyMock.subscribe).toHaveBeenCalledWith(
          {
            key: ContactLifecycleTopicKey.Connected,
            parameter: currentContact,
          },
          handler,
        );
      });

      test("unsubscribes from event with handler", () => {
        const handler = jest.fn();

        sut.offConnected(handler, currentContact);

        expect(moduleProxyMock.unsubscribe).toHaveBeenCalledWith(
          {
            key: ContactLifecycleTopicKey.Connected,
            parameter: currentContact,
          },
          handler,
        );
      });
    });

    describe("CLEARED", () => {
      test("subscribes to event with handler", () => {
        const handler = jest.fn();

        sut.onCleared(handler, currentContact);

        expect(moduleProxyMock.subscribe).toHaveBeenCalledWith(
          {
            key: ContactLifecycleTopicKey.Cleared,
            parameter: currentContact,
          },
          handler,
        );
      });

      test("unsubscribes from event with handler", () => {
        const handler = jest.fn();

        sut.offCleared(handler, currentContact);

        expect(moduleProxyMock.unsubscribe).toHaveBeenCalledWith(
          {
            key: ContactLifecycleTopicKey.Cleared,
            parameter: currentContact,
          },
          handler,
        );
      });
    });

    describe("INCOMING", () => {
      test("subscribes to event with handler", () => {
        const handler = jest.fn();

        sut.onIncoming(handler, currentContact);

        expect(moduleProxyMock.subscribe).toHaveBeenCalledWith(
          {
            key: ContactLifecycleTopicKey.Incoming,
            parameter: currentContact,
          },
          handler,
        );
      });

      test("unsubscribes from event with handler", () => {
        const handler = jest.fn();

        sut.offIncoming(handler, currentContact);

        expect(moduleProxyMock.unsubscribe).toHaveBeenCalledWith(
          {
            key: ContactLifecycleTopicKey.Incoming,
            parameter: currentContact,
          },
          handler,
        );
      });
    });

    describe("CONNECTING", () => {
      test("subscribes to event with handler", () => {
        const handler = jest.fn();

        sut.onConnecting(handler, currentContact);

        expect(moduleProxyMock.subscribe).toHaveBeenCalledWith(
          {
            key: ContactLifecycleTopicKey.Connecting,
            parameter: currentContact,
          },
          handler,
        );
      });

      test("unsubscribes from event with handler", () => {
        const handler = jest.fn();

        sut.offConnecting(handler, currentContact);

        expect(moduleProxyMock.unsubscribe).toHaveBeenCalledWith(
          {
            key: ContactLifecycleTopicKey.Connecting,
            parameter: currentContact,
          },
          handler,
        );
      });
    });

    describe("ERROR", () => {
      test("subscribes to event with handler", () => {
        const handler = jest.fn();

        sut.onError(handler, currentContact);

        expect(moduleProxyMock.subscribe).toHaveBeenCalledWith(
          {
            key: ContactLifecycleTopicKey.Error,
            parameter: currentContact,
          },
          handler,
        );
      });

      test("unsubscribes from event with handler", () => {
        const handler = jest.fn();

        sut.offError(handler, currentContact);

        expect(moduleProxyMock.unsubscribe).toHaveBeenCalledWith(
          {
            key: ContactLifecycleTopicKey.Error,
            parameter: currentContact,
          },
          handler,
        );
      });
    });

    describe("PENDING", () => {
      test("subscribes to event with handler", () => {
        const handler = jest.fn();

        sut.onPending(handler, currentContact);

        expect(moduleProxyMock.subscribe).toHaveBeenCalledWith(
          {
            key: ContactLifecycleTopicKey.Pending,
            parameter: currentContact,
          },
          handler,
        );
      });

      test("unsubscribes from event with handler", () => {
        const handler = jest.fn();

        sut.offPending(handler, currentContact);

        expect(moduleProxyMock.unsubscribe).toHaveBeenCalledWith(
          {
            key: ContactLifecycleTopicKey.Pending,
            parameter: currentContact,
          },
          handler,
        );
      });
    });
  });

  describe("Requests", () => {
    const testContactId = "CONTACT_ID";

    test("getAllContactAttributes returns every attribute", async () => {
      const expectedResult = { ATTRIBUTE_1: "VALUE_1", ATTRIBUTE_2: "" };
      moduleProxyMock.request.mockResolvedValue(expectedResult);

      const actualResult = await sut.getAllContactAttributes(testContactId);

      expect(moduleProxyMock.request).toHaveBeenCalledWith(
        ContactRoutes.getAllContactAttributes,
        {
          contactId: testContactId,
        },
      );
      expect(actualResult).toBe(expectedResult);
    });

    test("getContactAttributes passes the requested keys", async () => {
      const attributes = ["ATTRIBUTE_1", "ATTRIBUTE_2"];
      const expectedResult = { ATTRIBUTE_1: "VALUE_1", ATTRIBUTE_2: "VALUE_2" };
      moduleProxyMock.request.mockResolvedValue(expectedResult);

      const actualResult = await sut.getContactAttributes(
        testContactId,
        attributes,
      );

      expect(moduleProxyMock.request).toHaveBeenCalledWith(
        ContactRoutes.getContactAttributes,
        {
          contactId: testContactId,
          attributes,
        },
      );
      expect(actualResult).toBe(expectedResult);
    });

    test("getContactAttribute unwraps the attribute value", async () => {
      const key = "TEST_KEY";
      const value = "TEST_VALUE";
      moduleProxyMock.request.mockResolvedValue({ value });

      const actualResult = await sut.getContactAttribute(testContactId, key);

      expect(moduleProxyMock.request).toHaveBeenCalledWith(
        ContactRoutes.getContactAttribute,
        {
          contactId: testContactId,
          attribute: key,
        },
      );
      expect(actualResult).toEqual(value);
    });

    test("getContactAttribute returns undefined when the attribute is absent", async () => {
      moduleProxyMock.request.mockResolvedValue({});

      const actualResult = await sut.getContactAttribute(
        testContactId,
        "TEST_KEY",
      );

      expect(actualResult).toBeUndefined();
    });

    test("getAttribute picks the requested key out of getAttributes", async () => {
      const key = "TEST_KEY";
      // The route resolves to an `AttributeDetail` per key, and the deprecated
      // method hands that object back rather than the string inside it.
      const expectedResult: AttributeDetail = { name: key, value: "TEST_VALUE" };
      moduleProxyMock.request.mockResolvedValue({ [key]: expectedResult });

      const actualResult = await sut.getAttribute(testContactId, key);

      expect(moduleProxyMock.request).toHaveBeenCalledWith(
        ContactRoutes.getAttributes,
        {
          contactId: testContactId,
          attributes: [key],
        },
      );
      expect(actualResult).toBe(expectedResult);
    });

    test("getAttribute returns undefined if attribute not present in result", async () => {
      moduleProxyMock.request.mockResolvedValue({});

      const actualResult = await sut.getAttribute(testContactId, "TEST_KEY");

      expect(actualResult).toBeUndefined();
    });

    test("getAttributes passes attributes list if provided", async () => {
      const attributes = ["ATTRIBUTE_1", "ATTRIBUTE_2"];
      const expectedResult = {
        ATTRIBUTE_1: { name: "ATTRIBUTE_1", value: "VALUE_1" },
        ATTRIBUTE_2: { name: "ATTRIBUTE_2", value: "VALUE_2" },
      };
      moduleProxyMock.request.mockResolvedValue(expectedResult);

      const actualResult = await sut.getAttributes(testContactId, attributes);

      expect(moduleProxyMock.request).toHaveBeenCalledWith(
        ContactRoutes.getAttributes,
        {
          contactId: testContactId,
          attributes,
        },
      );
      expect(actualResult).toBe(expectedResult);
    });

    test("getAttributes passes the all-attributes filter through", async () => {
      moduleProxyMock.request.mockResolvedValue({});

      await sut.getAttributes(testContactId, "*");

      expect(moduleProxyMock.request).toHaveBeenCalledWith(
        ContactRoutes.getAttributes,
        {
          contactId: testContactId,
          attributes: "*",
        },
      );
    });

    test("getInitialContactId returns result if available", async () => {
      const expectedResult = "CONTACT_ID";
      moduleProxyMock.request.mockReturnValue(
        new Promise((resolve) => resolve({ initialContactId: expectedResult })),
      );

      const actualResult = await sut.getInitialContactId(testContactId);

      expect(moduleProxyMock.request).toHaveBeenCalledWith(
        ContactRoutes.getInitialContactId,
        {
          contactId: testContactId,
        },
      );
      expect(actualResult).toBe(expectedResult);
    });

    test("getInitialContactId returns undefined if result not available", async () => {
      moduleProxyMock.request.mockReturnValue(
        new Promise((resolve) => resolve({ initialContactId: undefined })),
      );

      const actualResult = await sut.getInitialContactId(testContactId);

      expect(moduleProxyMock.request).toHaveBeenCalledWith(
        ContactRoutes.getInitialContactId,
        {
          contactId: testContactId,
        },
      );
      expect(actualResult).toBeUndefined();
    });

    test("getType returns result", async () => {
      const expectedResult = "voice";
      moduleProxyMock.request.mockReturnValue(
        new Promise((resolve) => resolve({ type: expectedResult })),
      );
      const actualResult = await sut.getType(testContactId);
      expect(moduleProxyMock.request).toHaveBeenCalledWith(
        ContactRoutes.getType,
        {
          contactId: testContactId,
        },
      );
      expect(actualResult).toBe(expectedResult);
    });

    test("getStateDuration returns result", async () => {
      const expectedResult = 1000;
      moduleProxyMock.request.mockReturnValue(
        new Promise((resolve) => resolve({ stateDuration: expectedResult })),
      );

      const actualResult = await sut.getStateDuration(testContactId);

      expect(moduleProxyMock.request).toHaveBeenCalledWith(
        ContactRoutes.getStateDuration,
        {
          contactId: testContactId,
        },
      );
      expect(actualResult).toBe(expectedResult);
    });

    test("getQueue returns result", async () => {
      const expectedResult: Queue = {
        name: "NAME",
        queueARN: "ARN",
        queueId: "ARN",
      };
      moduleProxyMock.request.mockReturnValue(
        new Promise((resolve) => resolve(expectedResult)),
      );

      const actualResult = await sut.getQueue(testContactId);

      expect(moduleProxyMock.request).toHaveBeenCalledWith(
        ContactRoutes.getQueue,
        {
          contactId: testContactId,
        },
      );
      expect(actualResult).toBe(expectedResult);
    });

    test("getQueueTimestamp returns result", async () => {
      const expectedResult = new Date();
      moduleProxyMock.request.mockReturnValue(
        new Promise((resolve) => resolve({ queueTimestamp: expectedResult })),
      );

      const actualResult = await sut.getQueueTimestamp(testContactId);

      expect(moduleProxyMock.request).toHaveBeenCalledWith(
        ContactRoutes.getQueueTimestamp,
        {
          contactId: testContactId,
        },
      );
      expect(actualResult).toBe(expectedResult);
    });

    test("getChannelType returns result", async () => {
      const expectedResult = {
        type: "voice",
        subtype: "WebRTC",
      };
      moduleProxyMock.request.mockReturnValue(
        new Promise((resolve) => resolve(expectedResult)),
      );
      const actualResult = await sut.getChannelType(testContactId);
      expect(moduleProxyMock.request).toHaveBeenCalledWith(
        ContactRoutes.getChannelType,
        {
          contactId: testContactId,
        },
      );
      expect(actualResult).toBe(expectedResult);
    });

    test("accept sends with request with contactId and options", async () => {
      const contactId = "dummyContactId";

      await sut.accept(contactId);

      expect(moduleProxyMock.request).toHaveBeenCalledWith(
        ContactRoutes.accept,
        { contactId },
      );
    });

    test("clear sends with request with contactId and options", async () => {
      await sut.clear(testContactId);

      expect(moduleProxyMock.request).toHaveBeenCalledWith(
        ContactRoutes.clear,
        {
          contactId: testContactId,
        },
      );
    });

    test("reject sends request with contactId", async () => {
      const contactId = "dummyContactId";

      await sut.reject(contactId);

      expect(moduleProxyMock.request).toHaveBeenCalledWith(
        ContactRoutes.reject,
        { contactId },
      );
    });

    test("disconnectSelf sends request with contactId", async () => {
      const contactId = "dummyContactId";

      await sut.disconnectSelf(contactId);

      expect(moduleProxyMock.request).toHaveBeenCalledWith(
        ContactRoutes.disconnectSelf,
        { contactId },
      );
    });

    test("isAutoAcceptEnabled returns boolean for given contactId", async () => {
      moduleProxyMock.request.mockResolvedValueOnce({
        isAutoAcceptEnabled: true,
      });

      const result = await sut.isAutoAcceptEnabled(testContactId);

      expect(moduleProxyMock.request).toHaveBeenCalledWith(
        ContactRoutes.isAutoAcceptEnabled,
        { contactId: testContactId },
      );
      expect(result).toBe(true);
    });

    test("addParticipant sends with request with contactId, quickConnect, and options", async () => {
      const testQuickConnect = mock<QuickConnect>({
        endpointARN: "my-endpoint-arn",
      });

      const expectedResult = {
        connectionId: "my-connection-id",
      };
      moduleProxyMock.request.mockResolvedValue(expectedResult);

      const actualResult = await sut.addParticipant(
        testContactId,
        testQuickConnect,
      );

      expect(moduleProxyMock.request).toHaveBeenCalledWith(
        ContactRoutes.addParticipant,
        {
          contactId: testContactId,
          quickConnect: testQuickConnect,
        },
      );
      expect(actualResult).toBe(expectedResult);
    });

    test("addParticipant sends a flow quick connect unchanged", async () => {
      const testQuickConnect: FlowQuickConnect = {
        type: "flow",
        endpointARN: "my-flow-endpoint-arn",
        name: "my-flow",
      };
      const expectedResult = { participantId: "my-participant-id" };
      moduleProxyMock.request.mockResolvedValue(expectedResult);

      const actualResult = await sut.addParticipant(
        testContactId,
        testQuickConnect,
      );

      expect(moduleProxyMock.request).toHaveBeenCalledWith(
        ContactRoutes.addParticipant,
        {
          contactId: testContactId,
          quickConnect: testQuickConnect,
        },
      );
      expect(actualResult).toBe(expectedResult);
    });

    test("transfer sends with request with contactId, quickConnect, and options", async () => {
      const testQuickConnect = mock<AgentQuickConnect>();

      await sut.transfer(testContactId, testQuickConnect);

      expect(moduleProxyMock.request).toHaveBeenCalledWith(
        ContactRoutes.transfer,
        {
          contactId: testContactId,
          quickConnect: testQuickConnect,
        },
      );
    });

    test("isPreviewMode returns boolean for given contactId", async () => {
      const testContactId = "TEST_CONTACT_ID";
      const expectedResult = { isPreviewMode: true };

      moduleProxyMock.request.mockResolvedValue(expectedResult);

      const result = await sut.isPreviewMode(testContactId);

      expect(moduleProxyMock.request).toHaveBeenCalledWith(
        ContactRoutes.isPreviewMode,
        {
          contactId: testContactId,
        },
      );
      expect(result).toBe(true);
    });

    test("getPreviewConfiguration returns boolean for given contactId", async () => {
      const testContactId = "TEST_CONTACT_ID";
      const expectedResult = { autoDialTimeout: 25, canDiscardPreview: true };

      moduleProxyMock.request.mockResolvedValue(expectedResult);

      const result = await sut.getPreviewConfiguration(testContactId);

      expect(moduleProxyMock.request).toHaveBeenCalledWith(
        ContactRoutes.getPreviewConfiguration,
        {
          contactId: testContactId,
        },
      );
      expect(result).toBe(expectedResult);
    });
    test("engagePreviewContact sends request with contactId and options", async () => {
      const testContactId = "CONTACT_ID";

      const expectedResult = {
        connectionId: "my-connection-id",
      };
      moduleProxyMock.request.mockResolvedValue(expectedResult);

      const actualResult = await sut.engagePreviewContact(testContactId);

      expect(moduleProxyMock.request).toHaveBeenCalledWith(
        ContactRoutes.engagePreviewContact,
        {
          contactId: testContactId,
        },
      );
      expect(actualResult).toBe(expectedResult);
  });

    test("getContactRegion returns region for given contactId", async () => {
      const testContactId = "TEST_CONTACT_ID";
      const expectedRegion = "region";
      moduleProxyMock.request.mockReturnValue(
        Promise.resolve({ region: expectedRegion }),
      );

      const result = await sut.getContactRegion(testContactId);

      expect(moduleProxyMock.request).toHaveBeenCalledWith(
        ContactRoutes.getContactRegion,
        {
          contactId: testContactId,
        },
      );
      expect(result).toBe(expectedRegion);
    });

    test("returns instance details for given contactId", async () => {
      const testContactId = "TEST_CONTACT_ID";
      const mockInstanceDetails = mock<InstanceDetails>();

      moduleProxyMock.request.mockResolvedValue(mockInstanceDetails);

      const result = await sut.getInstanceDetails(testContactId);

      expect(moduleProxyMock.request).toHaveBeenCalledWith(
        ContactRoutes.getInstanceDetails,
        {
          contactId: testContactId,
        },
      );
      expect(result).toEqual(mockInstanceDetails);
      });

    test("should make proxy request with correct route and contactId", async () => {
      const testContactId = "test-contact-id";
      const mockParticipants = [
        {
          participantId: "participant-1",
          contactId: testContactId,
          type: { value: "agent" },
          isInitial: true,
        },
        {
          participantId: "participant-2",
          contactId: testContactId,
          type: { value: "inbound" },
          isInitial: false,
        },
      ];
      moduleProxyMock.request.mockResolvedValue(mockParticipants);

      const result = await sut.listParticipants(testContactId);

      expect(moduleProxyMock.request).toHaveBeenCalledWith(
        ContactRoutes.listParticipants,
        { contactId: testContactId },
      );
      expect(result).toBe(mockParticipants);
    });

    describe("getParticipant", () => {
      test("should make proxy request with correct route and participantId", async () => {
        const testParticipantId = "test-participant-id";
        const mockParticipant = {
          participantId: testParticipantId,
          contactId: "contact-123",
          type: { value: "agent" },
          isInitial: true,
        };
        moduleProxyMock.request.mockResolvedValue(mockParticipant);

        const result = await sut.getParticipant(testParticipantId);

        expect(moduleProxyMock.request).toHaveBeenCalledWith(
          ContactRoutes.getParticipant,
          { participantId: testParticipantId },
        );
        expect(result).toBe(mockParticipant);
      });
    });

    describe("getParticipantState", () => {
      test("should make proxy request with correct route and participantId", async () => {
        const testParticipantId = "test-participant-id";
        const mockState = { value: "connected" };
        moduleProxyMock.request.mockResolvedValue(mockState);

        const result = await sut.getParticipantState(testParticipantId);

        expect(moduleProxyMock.request).toHaveBeenCalledWith(
          ContactRoutes.getParticipantState,
          { participantId: testParticipantId },
        );
        expect(result).toBe(mockState);
      });
    });

    describe("getContactState", () => {
      test("should make proxy request with correct route and contactId", async () => {
        const testContactId = "test-contact-id";
        const mockState = { value: ContactStateType.Connected };
        moduleProxyMock.request.mockResolvedValue(mockState);

        const result = await sut.getContactState(testContactId);

        expect(moduleProxyMock.request).toHaveBeenCalledWith(
          ContactRoutes.getContactState,
          { contactId: testContactId },
        );
        expect(result).toBe(mockState);
      });
    });

    describe("disconnectParticipant", () => {
      test("should make proxy request with correct route and participantId", async () => {
        const testParticipantId = "test-participant-id";
        moduleProxyMock.request.mockResolvedValue(undefined);

        await sut.disconnectParticipant(testParticipantId);

        expect(moduleProxyMock.request).toHaveBeenCalledWith(
          ContactRoutes.disconnectParticipant,
          { participantId: testParticipantId },
        );
      });
    });

    describe("getContact", () => {
      test("should make proxy request with correct route and contactId", async () => {
        const testContactId = "test-contact-id";
        const mockContact: ContactData = {
          contactId: testContactId,
          type: "voice",
          subtype: "connect:Telephony",
          queue: {
            name: "Test Queue",
            queueARN: "arn:aws:connect:us-east-1:123456789012:queue/test",
            queueId: "test-queue-id",
          },
        };
        moduleProxyMock.request.mockResolvedValue(mockContact);

        const result = await sut.getContact(testContactId);

        expect(moduleProxyMock.request).toHaveBeenCalledWith(
          ContactRoutes.getContact,
          { contactId: testContactId },
        );
        expect(result).toBe(mockContact);
      });
    });

    test("listContacts returns result", async () => {
      await sut.listContacts();

      expect(moduleProxyMock.request).toHaveBeenCalledWith(
        ContactRoutes.listContacts,
      );
    });

    describe("enableACW", () => {
      test("should make proxy request with correct route and contactId", async () => {
        const testContactId = "test-contact-id";

        await sut.enableACW(testContactId);

        expect(moduleProxyMock.request).toHaveBeenCalledWith(
          ContactRoutes.enableACW,
          { contactId: testContactId },
        );
      });
    });

    describe("disableACW", () => {
      test("should make proxy request with correct route and contactId", async () => {
        const testContactId = "test-contact-id";

        await sut.disableACW(testContactId);

        expect(moduleProxyMock.request).toHaveBeenCalledWith(
          ContactRoutes.disableACW,
          { contactId: testContactId },
        );
      });
    });

    describe("isACWEnabled", () => {
      test("should make proxy request with correct route and contactId", async () => {
        const testContactId = "test-contact-id";
        const mockResult = { enabled: true };
        moduleProxyMock.request.mockResolvedValue(mockResult);

        const result = await sut.isACWEnabled(testContactId);

        expect(moduleProxyMock.request).toHaveBeenCalledWith(
          ContactRoutes.isACWEnabled,
          { contactId: testContactId },
        );
        expect(result).toBe(mockResult);
      });
    });
  });

  describe("Participant Event Subscriptions", () => {
    describe("onParticipantAdded / offParticipantAdded", () => {
      test("should subscribe to participant added events without contactId", () => {
        const handler = jest.fn();

        sut.onParticipantAdded(handler);

        expect(moduleProxyMock.subscribe).toHaveBeenCalledWith(
          { key: ContactTopicKey.ParticipantAdded, parameter: undefined },
          handler,
        );
      });

      test("should subscribe to participant added events with contactId", () => {
        const handler = jest.fn();
        const testContactId = "test-contact-id";

        sut.onParticipantAdded(handler, testContactId);

        expect(moduleProxyMock.subscribe).toHaveBeenCalledWith(
          { key: ContactTopicKey.ParticipantAdded, parameter: testContactId },
          handler,
        );
      });

      test("should unsubscribe from participant added events", () => {
        const handler = jest.fn();
        const testContactId = "test-contact-id";

        sut.offParticipantAdded(handler, testContactId);

        expect(moduleProxyMock.unsubscribe).toHaveBeenCalledWith(
          { key: ContactTopicKey.ParticipantAdded, parameter: testContactId },
          handler,
        );
      });
    });

    describe("onParticipantDisconnected / offParticipantDisconnected", () => {
      test("should subscribe to participant disconnected events", () => {
        const handler = jest.fn();
        const testContactId = "test-contact-id";

        sut.onParticipantDisconnected(handler, testContactId);

        expect(moduleProxyMock.subscribe).toHaveBeenCalledWith(
          {
            key: ContactTopicKey.ParticipantDisconnected,
            parameter: testContactId,
          },
          handler,
        );
      });

      test("should unsubscribe from participant disconnected events", () => {
        const handler = jest.fn();
        const testContactId = "test-contact-id";

        sut.offParticipantDisconnected(handler, testContactId);

        expect(moduleProxyMock.unsubscribe).toHaveBeenCalledWith(
          {
            key: ContactTopicKey.ParticipantDisconnected,
            parameter: testContactId,
          },
          handler,
        );
      });
    });

    describe("onParticipantStateChanged / offParticipantStateChanged", () => {
      test("should subscribe to participant state changed events", () => {
        const handler = jest.fn();
        const testParticipant = "test-participant-id";

        sut.onParticipantStateChanged(handler, testParticipant);

        expect(moduleProxyMock.subscribe).toHaveBeenCalledWith(
          {
            key: ContactTopicKey.ParticipantStateChanged,
            parameter: testParticipant,
          },
          handler,
        );
      });

      test("should unsubscribe from participant state changed events", () => {
        const handler = jest.fn();
        const testParticipant = "test-participant-id";

        sut.offParticipantStateChanged(handler, testParticipant);

        expect(moduleProxyMock.unsubscribe).toHaveBeenCalledWith(
          {
            key: ContactTopicKey.ParticipantStateChanged,
            parameter: testParticipant,
          },
          handler,
        );
      });
    });

    describe("onContactStateChanged / offContactStateChanged", () => {
      const testContactId = "test-contact-id";

      test("should subscribe to contact state changed events without contactId", () => {
        const handler = jest.fn();

        sut.onContactStateChanged(handler);

        expect(moduleProxyMock.subscribe).toHaveBeenCalledWith(
          { key: ContactTopicKey.ContactStateChanged, parameter: undefined },
          handler,
        );
      });

      test("should subscribe to contact state changed events with contactId", () => {
        const handler = jest.fn();

        sut.onContactStateChanged(handler, testContactId);

        expect(moduleProxyMock.subscribe).toHaveBeenCalledWith(
          { key: ContactTopicKey.ContactStateChanged, parameter: testContactId },
          handler,
        );
      });

      test("should unsubscribe from contact state changed events without contactId", () => {
        const handler = jest.fn();

        sut.offContactStateChanged(handler);

        expect(moduleProxyMock.unsubscribe).toHaveBeenCalledWith(
          { key: ContactTopicKey.ContactStateChanged, parameter: undefined },
          handler,
        );
      });

      test("should unsubscribe from contact state changed events with contactId", () => {
        const handler = jest.fn();

        sut.offContactStateChanged(handler, testContactId);

        expect(moduleProxyMock.unsubscribe).toHaveBeenCalledWith(
          { key: ContactTopicKey.ContactStateChanged, parameter: testContactId },
          handler,
        );
      });
    });
  });

  describe("getInitiationMethod", () => {
    const testContactId = "test-contact-id";

    test("should make proxy request with correct route and contactId", async () => {
      moduleProxyMock.request.mockResolvedValue({
        initiationMethod: "inbound",
      });

      const result = await sut.getInitiationMethod(testContactId);

      expect(moduleProxyMock.request).toHaveBeenCalledWith(
        ContactRoutes.getInitiationMethod,
        { contactId: testContactId },
      );
      expect(result).toBe("inbound");
    });

    test.each([
      "inbound",
      "outbound",
      "transfer",
      "queue_transfer",
      "callback",
      "api",
      "disconnect",
      "webrtc_api",
      "agent_reply",
      "flow",
      "internal",
    ] as const)(
      "should return the %s initiationMethod value from the proxy response",
      async (initiationMethod) => {
        moduleProxyMock.request.mockResolvedValue({ initiationMethod });

        const result = await sut.getInitiationMethod(testContactId);

        expect(result).toBe(initiationMethod);
      },
    );

    test("should return an unrecognized initiationMethod unchanged", async () => {
      moduleProxyMock.request.mockResolvedValue({
        initiationMethod: "some_future_method",
      });

      const result = await sut.getInitiationMethod(testContactId);

      expect(result).toBe("some_future_method");
    });
  });
});
