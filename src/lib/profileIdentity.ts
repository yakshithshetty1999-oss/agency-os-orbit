/** Return the first non-empty profile value, trimmed for consistent display. */
export function resolveProfileName(...candidates: unknown[]): string {
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) return candidate.trim();
  }
  return "User";
}

/** Return the first non-empty name token for compact identity labels. */
export function getProfileFirstName(name: string): string {
  return name.trim().split(/\s+/).filter(Boolean)[0] ?? "User";
}

/** Use first and last initials, or two letters when only one name is present. */
export function getProfileInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0]}${parts[parts.length - 1]![0]}`.toUpperCase();
}
