import { isUpstreamMessageOrigin } from "./upstream-message-origin";

describe("isUpstreamMessageOrigin", () => {
  test("should return true for an object with a string _type", () => {
    expect(
      isUpstreamMessageOrigin({ _type: "app", providerId: "provider-1" }),
    ).toBe(true);
  });

  test("should return false for a subscribe params object", () => {
    expect(
      isUpstreamMessageOrigin({ options: { _type: "not-an-origin" } }),
    ).toBe(false);
  });

  test("should return false for a non-string _type", () => {
    expect(isUpstreamMessageOrigin({ _type: 1 })).toBe(false);
  });

  test("should return false for undefined and null", () => {
    expect(isUpstreamMessageOrigin(undefined)).toBe(false);
    expect(isUpstreamMessageOrigin(null)).toBe(false);
  });
});
