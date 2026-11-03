/**
 * The languages the SDK can persist as a user's display language.
 *
 * Exported as a runtime value so consumers can enumerate the supported locales
 * (for example, to build a language picker) instead of hard-coding the set.
 * `Locale` is derived from this array, so the type and the runtime list never
 * drift.
 */
export const Locales = [
  "en_US",
  "de_DE",
  "es_ES",
  "fr_FR",
  "ja_JP",
  "it_IT",
  "ko_KR",
  "pt_BR",
  "zh_CN",
  "zh_TW",
] as const;

/** A language the SDK can persist as the user's display language. */
export type Locale = (typeof Locales)[number];
