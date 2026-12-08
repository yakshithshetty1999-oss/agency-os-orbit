import { describe, expect, it } from "vitest";
import {
  PLATFORM_ADMIN_NOT_CONFIGURED_MESSAGE,
  PLATFORM_ADMIN_REQUIRED_MESSAGE,
  assertPlatformAdmin,
  isPlatformAdmin,
} from "./authorization";

describe("platform administrator authorisation", () => {
  it("grants access only to the listed session user", () => {
    expect(isPlatformAdmin({ user_id: "admin-1" }, "admin-1")).toBe(true);
    expect(isPlatformAdmin({ user_id: "admin-1" }, "admin-2")).toBe(false);
    expect(isPlatformAdmin(null, "admin-1")).toBe(false);
    expect(isPlatformAdmin(undefined, "admin-1")).toBe(false);
  });

  it("fails closed when the authorisation result is negative", () => {
    expect(() => assertPlatformAdmin(true)).not.toThrow();
    expect(() => assertPlatformAdmin(false)).toThrowError(PLATFORM_ADMIN_REQUIRED_MESSAGE);
  });

  it("never falls back to an agency owner", () => {
    expect(PLATFORM_ADMIN_REQUIRED_MESSAGE).not.toMatch(/agency owner/i);
    expect(PLATFORM_ADMIN_NOT_CONFIGURED_MESSAGE).toMatch(/0030/);
  });
});
