import { SubscriptionHandler } from "@amazon-connect/core";

export interface CreateOutboundCallOptions {
  queueARN?: string;
  relatedContactId?: string;
}

export type CreateOutboundCallResult = {
  contactId?: string;
};

export type DialableCountry = {
  countryCode: string;
  callingCode: string;
  label: string;
};

export type VoiceEnhancementMode =
  | "VOICE_ISOLATION"
  | "NOISE_SUPPRESSION"
  | "NONE";

export interface VoiceEnhancementPaths {
  processors: string;
  workers: string;
  wasm: string;
  models: string;
}

/** Event data for voice enhancement mode changes */
export interface VoiceEnhancementModeChanged {
  voiceEnhancementMode: VoiceEnhancementMode;
  previous: {
    voiceEnhancementMode: VoiceEnhancementMode;
  };
}

/** Handler for voice enhancement mode change events */
export type VoiceEnhancementModeChangedHandler =
  SubscriptionHandler<VoiceEnhancementModeChanged>;

/** Base event data for participant hold status changes */
export interface ParticipantHoldStatusChanged {
  /** The participant identifier */
  participantId: string;
  /** The contact identifier */
  contactId: string;
  /** Whether the participant is on hold */
  isOnHold: boolean;
}

/** Event data for participant hold */
export interface ParticipantHold extends ParticipantHoldStatusChanged {
  /** Whether the participant is on hold - always true for this event */
  isOnHold: true;
}

/** Event data for participant resume */
export interface ParticipantResume extends ParticipantHoldStatusChanged {
  /** Whether the participant is on hold - always false for this event */
  isOnHold: false;
}

/** Event data for the current user's participant being put on hold */
export interface SelfHold extends ParticipantHoldStatusChanged {
  /** Whether the participant is on hold - always true for this event */
  isOnHold: true;
}

/** Event data for the current user's participant being taken off hold */
export interface SelfResume extends ParticipantHoldStatusChanged {
  /** Whether the participant is on hold - always false for this event */
  isOnHold: false;
}

/** Handler for participant hold events */
export type ParticipantHoldHandler = SubscriptionHandler<ParticipantHold>;

/** Handler for participant resume events */
export type ParticipantResumeHandler = SubscriptionHandler<ParticipantResume>;

/** Handler for self hold events */
export type SelfHoldHandler = SubscriptionHandler<SelfHold>;

/** Handler for self resume events */
export type SelfResumeHandler = SubscriptionHandler<SelfResume>;

/** Where the agent takes calls. */
export type PhoneType = "softphone" | "deskPhone";

/** Event data for the current user's participant being muted */
export interface SelfMuted {
  /** The participant identifier */
  participantId: string;
  /** The contact identifier */
  contactId: string;
  /** Whether the participant is muted - always true for this event */
  isMuted: true;
}

/** Event data for the current user's participant being unmuted */
export interface SelfUnmuted {
  /** The participant identifier */
  participantId: string;
  /** The contact identifier */
  contactId: string;
  /** Whether the participant is muted - always false for this event */
  isMuted: false;
}

/** Handler for self muted events */
export type SelfMutedHandler = SubscriptionHandler<SelfMuted>;

/** Handler for self unmuted events */
export type SelfUnmutedHandler = SubscriptionHandler<SelfUnmuted>;

/** Event data when the agent's phone type changes. */
export interface PhoneTypeChanged {
  /** The new phone type after the change. */
  phoneType: PhoneType;
  /** The previous phone type before the change. */
  previous: {
    phoneType: PhoneType;
  };
}

/** Handler for phone type changed events */
export type PhoneTypeChangedHandler = SubscriptionHandler<PhoneTypeChanged>;

/** Result of checking whether the agent's phone type setting is restricted. */
export interface PhoneTypeRestrictionResult {
  /** Whether the phone type is restricted by the agent's security profile. */
  isRestricted: boolean;
}

/** Event data for participant resume capability changes */
export interface CanResumeParticipantChanged {
  /** The participant identifier */
  participantId: string;
  /** The contact identifier */
  contactId: string;
  /** Whether the participant can be resumed from hold */
  canResumeConnection: boolean;
}

/** Handler for participant resume capability change events */
export type CanResumeParticipantChangedHandler =
  SubscriptionHandler<CanResumeParticipantChanged>;

/** Event data for changes to whether the current user's participant can be taken off hold */
export interface CanResumeSelfChanged {
  /** The participant identifier */
  participantId: string;
  /** The contact identifier */
  contactId: string;
  /** Whether the participant can be resumed from hold */
  canResumeConnection: boolean;
}

/** Handler for self resume capability change events */
export type CanResumeSelfChangedHandler =
  SubscriptionHandler<CanResumeSelfChanged>;
