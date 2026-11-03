import { SubscriptionHandler } from "@amazon-connect/core";

import type { Locale } from "./locales";

export type { Locale } from "./locales";

export type UserLanguageChanged = {
  language: Locale;
  previous: {
    language: Locale | null;
  };
};

export type UserLanguageChangedHandler =
  SubscriptionHandler<UserLanguageChanged>;

export type SetLanguageResult = {
  language?: Locale;
};

/**
 * Network type of an Amazon Connect instance.
 */
export type NetworkType = "DUAL_STACK" | "IPV4";

export type VisualMode = "light" | "dark" | "auto";

export type VisualModeChanged = {
  visualMode: VisualMode;
  previous: {
    visualMode: VisualMode | null;
  };
};

export type VisualModeChangedHandler = SubscriptionHandler<VisualModeChanged>;
