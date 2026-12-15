export const PENDING_INVITATION_KEY = "agency-os.pending-invitation";

export type InvitationStatus = "Pending" | "Accepted" | "Expired" | "Revoked";

export function invitationStatus(
  invite: { revoked_at: string | null; used_at: string | null; expires_at: string },
  now = Date.now(),
): InvitationStatus {
  if (invite.used_at) return "Accepted";
  if (invite.revoked_at) return "Revoked";
  if (!(Date.parse(invite.expires_at) > now)) return "Expired";
  return "Pending";
}

/** Generates 32 bytes of cryptographic randomness as a URL-safe hexadecimal token. */
export function generateInvitationToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Only this SHA-256 hash is stored in the database; the raw token stays in the invitation link. */
export async function hashInvitationToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function buildInvitationLink(origin: string, token: string): string {
  const url = new URL("/team-members", origin);
  url.searchParams.set("invite", token);
  return url.toString();
}

export function invitationTokenFromSearch(search: string): string | null {
  const token = new URLSearchParams(search).get("invite")?.trim();
  return token || null;
}
