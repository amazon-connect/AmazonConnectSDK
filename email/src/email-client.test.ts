import { AmazonConnectProvider, Proxy } from "@amazon-connect/core";
import { mock, MockProxy } from "jest-mock-extended";

import { EmailClient } from "./email-client";
import { emailNamespace } from "./email-namespace";
import { EmailRoute } from "./routes";
import { EmailContactEvents } from "./topic-keys";
import {
  CreateDraftEmailContact,
  DraftEmailContact,
  DraftEmailMessageContent,
  EmailContact,
  EmailContactId,
  EmailMetadata,
  EmailThreadContact,
} from "./types";

jest.mock("@amazon-connect/core/lib/logging/connect-logger");

describe("EmailClient", () => {
  let emailClient: EmailClient;
  let mockProxy: MockProxy<Proxy>;

  beforeEach(() => {
    jest.resetAllMocks();
    mockProxy = mock<Proxy>();
    const mockProvider = mock<AmazonConnectProvider>();
    mockProvider.getProxy.mockReturnValue(mockProxy);

    emailClient = new EmailClient({
      provider: mockProvider,
    });
  });

  describe("sendEmail", () => {
    const mockDraftContact = mock<DraftEmailContact>();

    test("should resolve when expected", async () => {
      mockProxy.request.mockResolvedValueOnce(undefined);

      await emailClient.sendEmail(mockDraftContact);

      expect(mockProxy.request).toHaveBeenCalledWith(
        emailNamespace,
        EmailRoute.sendEmail,
        mockDraftContact,
      );
    });

    test("should reject when expected", async () => {
      const testError = new Error("test error");
      mockProxy.request.mockRejectedValueOnce(testError);

      try {
        await emailClient.sendEmail(mockDraftContact);
      } catch (e) {
        expect(e).toEqual(testError);
        expect(mockProxy.request).toHaveBeenCalledWith(
          emailNamespace,
          EmailRoute.sendEmail,
          mockDraftContact,
        );
      }
      expect.hasAssertions();
    });
  });

  describe("getEmailData", () => {
    const mockRequest = {
      contactId: "contactIdToDescribe",
      activeContactId: "activeContactId",
    };

    test("should resolve when expected", async () => {
      const mockGetEmailDataResult = mock<EmailContact>();
      mockProxy.request.mockResolvedValueOnce(mockGetEmailDataResult);

      const res: EmailContact = await emailClient.getEmailData(mockRequest);

      expect(res).toStrictEqual(mockGetEmailDataResult);
      expect(mockProxy.request).toHaveBeenCalledWith(
        emailNamespace,
        EmailRoute.getEmailData,
        mockRequest,
      );
    });

    test("should reject when expected", async () => {
      const testError = new Error("test error");
      mockProxy.request.mockRejectedValueOnce(testError);

      try {
        await emailClient.getEmailData(mockRequest);
      } catch (e) {
        expect(e).toEqual(testError);
        expect(mockProxy.request).toHaveBeenCalledWith(
          emailNamespace,
          EmailRoute.getEmailData,
          mockRequest,
        );
      }
      expect.hasAssertions();
    });
  });

  describe("createDraftEmail", () => {
    const mockContactCreation = mock<CreateDraftEmailContact>();

    test("should resolve when expected", async () => {
      const mockCreateDraftEmailResult = mock<EmailContactId>();
      mockProxy.request.mockResolvedValueOnce(mockCreateDraftEmailResult);

      const res: EmailContactId =
        await emailClient.createDraftEmail(mockContactCreation);

      expect(res).toStrictEqual(mockCreateDraftEmailResult);
      expect(mockProxy.request).toHaveBeenCalledWith(
        emailNamespace,
        EmailRoute.createDraftEmail,
        mockContactCreation,
      );
    });

    test("should reject when expected", async () => {
      const testError = new Error("test error");
      mockProxy.request.mockRejectedValueOnce(testError);

      try {
        await emailClient.createDraftEmail(mockContactCreation);
      } catch (e) {
        expect(e).toEqual(testError);
        expect(mockProxy.request).toHaveBeenCalledWith(
          emailNamespace,
          EmailRoute.createDraftEmail,
          mockContactCreation,
        );
      }
      expect.hasAssertions();
    });
  });

  describe("saveDraftEmail", () => {
    const metadata: EmailMetadata = {
      to: { emailAddress: "customer@example.com" },
      from: { emailAddress: "agent@example.com" },
      cc: [],
      subject: "Re: Inquiry",
    };
    const message: DraftEmailMessageContent = {
      body: "<html><body>Content</body></html>",
      bodyType: "text/html",
    };

    test("should make proxy request with metadata and message", async () => {
      mockProxy.request.mockResolvedValueOnce(undefined);

      await emailClient.saveDraftEmail("contact-123", { metadata, message });

      expect(mockProxy.request).toHaveBeenCalledWith(
        emailNamespace,
        EmailRoute.saveDraftEmail,
        { contactId: "contact-123", metadata, message },
      );
    });

    test("should make proxy request with only metadata", async () => {
      mockProxy.request.mockResolvedValueOnce(undefined);

      await emailClient.saveDraftEmail("contact-456", { metadata });

      expect(mockProxy.request).toHaveBeenCalledWith(
        emailNamespace,
        EmailRoute.saveDraftEmail,
        { contactId: "contact-456", metadata },
      );
    });

    test("should make proxy request with only message", async () => {
      mockProxy.request.mockResolvedValueOnce(undefined);

      await emailClient.saveDraftEmail("contact-789", { message });

      expect(mockProxy.request).toHaveBeenCalledWith(
        emailNamespace,
        EmailRoute.saveDraftEmail,
        { contactId: "contact-789", message },
      );
    });

    test("should reject when expected", async () => {
      const testError = new Error("test error");
      mockProxy.request.mockRejectedValueOnce(testError);

      await expect(
        emailClient.saveDraftEmail("contact-err", { metadata }),
      ).rejects.toThrow(testError);
    });
  });

  describe("getEmailThread", () => {
    const mockContactAssociationId = "testId1234";
    const mockGetEmailThreadParams = {
      contactAssociationId: mockContactAssociationId,
    };

    test("should resolve when expected", async () => {
      const mockGetEmailThreadResult = mock<{
        contacts: EmailThreadContact[];
        nextToken?: string;
      }>();
      mockProxy.request.mockResolvedValueOnce(mockGetEmailThreadResult);

      const res = await emailClient.getEmailThread(mockGetEmailThreadParams);

      expect(res).toStrictEqual(mockGetEmailThreadResult);
      expect(mockProxy.request).toHaveBeenCalledWith(
        emailNamespace,
        EmailRoute.getEmailThread,
        mockGetEmailThreadParams,
      );
    });

    test("should reject when expected", async () => {
      const testError = new Error("test error");
      mockProxy.request.mockRejectedValueOnce(testError);

      try {
        await emailClient.getEmailThread(mockGetEmailThreadParams);
      } catch (e) {
        expect(e).toEqual(testError);
        expect(mockProxy.request).toHaveBeenCalledWith(
          emailNamespace,
          EmailRoute.getEmailThread,
          mockGetEmailThreadParams,
        );
      }
      expect.hasAssertions();
    });
  });

  describe("subscribe to incoming email contacts", () => {
    test("onAcceptedEmail subscribes", () => {
      const handler = jest.fn(async (contact: EmailContactId) => {
        await emailClient.getEmailData({
          contactId: contact.contactId,
          activeContactId: "testActiveContactId",
        });
      });

      emailClient.onAcceptedEmail(handler);

      expect(mockProxy.subscribe).toHaveBeenCalledWith(
        {
          key: EmailContactEvents.InboundContactConnected,
          namespace: emailNamespace,
          parameter: undefined,
        },
        handler,
        { options: undefined },
      );
    });

    test("offAcceptedEmail unsubscribes", () => {
      const handler = jest.fn(async (contact: EmailContactId) => {
        await emailClient.getEmailData({
          contactId: contact.contactId,
          activeContactId: "testActiveContactId",
        });
      });

      emailClient.offAcceptedEmail(handler);

      expect(mockProxy.unsubscribe).toHaveBeenCalledWith(
        {
          key: EmailContactEvents.InboundContactConnected,
          namespace: emailNamespace,
          parameter: undefined,
        },
        handler,
      );
    });
  });

  describe("subscribe to connected outbound contacts", () => {
    test("onDraftEmailCreated subscribes", () => {
      const handler = jest.fn(async (contact: EmailContactId) => {
        await emailClient.getEmailData({
          contactId: contact.contactId,
          activeContactId: "testActiveContactId",
        });
      });

      emailClient.onDraftEmailCreated(handler);

      expect(mockProxy.subscribe).toHaveBeenCalledWith(
        {
          key: EmailContactEvents.OutboundContactConnected,
          namespace: emailNamespace,
          parameter: undefined,
        },
        handler,
        { options: undefined },
      );
    });

    test("offDraftEmailCreated unsubscribes", () => {
      const handler = jest.fn(async (contact: EmailContactId) => {
        await emailClient.getEmailData({
          contactId: contact.contactId,
          activeContactId: "testActiveContactId",
        });
      });

      emailClient.offDraftEmailCreated(handler);

      expect(mockProxy.unsubscribe).toHaveBeenCalledWith(
        {
          key: EmailContactEvents.OutboundContactConnected,
          namespace: emailNamespace,
          parameter: undefined,
        },
        handler,
      );
    });
  });

  describe("listFromEmailAddresses", () => {
    test("should make proxy request with correct parameters", async () => {
      const testParams = {
        contactId: "test-contact-123",
        maxResults: 25,
        nextToken: "test-token"
      };

      const testResponse = {
        emailAddresses: [
          {
            emailAddress: "test@example.com",
            displayName: "Test User",
            id: "email-123",
            description: "Test email address",
            isDefaultOutboundEmail: true
          }
        ],
        nextToken: "next-token"
      };

      mockProxy.request.mockResolvedValueOnce(testResponse);

      const result = await emailClient.listFromEmailAddresses(testParams);

      expect(mockProxy.request).toHaveBeenCalledWith(
        emailNamespace,
        EmailRoute.listFromEmailAddresses,
        testParams
      );
      expect(result).toEqual(testResponse);
    });
  });
});
