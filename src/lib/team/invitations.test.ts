import { describe, expect, it } from "vitest";
import {
  buildInvitationLink,
  generateInvitationToken,
  hashInvitationToken,
  invitationStatus,
  invitationTokenFromSearch,
} from "./invitations";

describe("secure team invitations", () => {
  it("generates a unique token from 32 random bytes", () => {
    const first = generateInvitationToken();
    const second = generateInvitationToken();
    expect(first).toMatch(/^[0-9a-f]{64}$/);
    expect(second).toMatch(/^[0-9a-f]{64}$/);
    expect(first).not.toBe(second);
  });

  it("stores a deterministic SHA-256 hash rather than the raw token", async () => {
    const token = "000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f";
    await expect(hashInvitationToken(token)).resolves.toBe("6c86c6aac5fb24bcf5d9939cb7d7d5645ce39418f449e03b262dd4fa14b4b92b");
    expect(await hashInvitationToken(token)).not.toBe(token);
  });

  it("puts the raw token only in the invitation link", () => {
    const link = buildInvitationLink("https://agency.example", "abc123");
    expect(link).toBe("https://agency.example/team-members?invite=abc123");
    expect(invitationTokenFromSearch(new URL(link).search)).toBe("abc123");
    expect(invitationTokenFromSearch("?department=Design")).toBeNull();
  });

  it("classifies accepted, revoked, expired and active invitations", () => {
    const now = Date.parse("2026-01-02T00:00:00.000Z");
    expect(invitationStatus({
      revoked_at: null,
      used_at: "2026-01-01T00:00:00.000Z",
      expires_at: "2026-01-03T00:00:00.000Z",
    }, now)).toBe("Accepted");
    expect(invitationStatus({
      revoked_at: "2026-01-01T00:00:00.000Z",
      used_at: null,
      expires_at: "2026-01-03T00:00:00.000Z",
    }, now)).toBe("Revoked");
    expect(invitationStatus({
      revoked_at: null,
      used_at: null,
      expires_at: "2026-01-01T00:00:00.000Z",
    }, now)).toBe("Expired");
    expect(invitationStatus({
      revoked_at: null,
      used_at: null,
      expires_at: "2026-01-03T00:00:00.000Z",
    }, now)).toBe("Pending");
    expect(invitationStatus({
      revoked_at: null,
      used_at: null,
      expires_at: "invalid",
    }, now)).toBe("Expired");
  });
});
