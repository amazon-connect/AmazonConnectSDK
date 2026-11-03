import { Locales } from "./locales";

beforeEach(jest.resetAllMocks);

describe("Locales", () => {
  test("lists the supported user display languages", () => {
    expect(Locales).toStrictEqual([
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
    ]);
  });

  test("has no duplicate entries", () => {
    expect(new Set(Locales).size).toBe(Locales.length);
  });
});
