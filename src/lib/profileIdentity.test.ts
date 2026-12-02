import { describe, expect, it } from "vitest";
import { getProfileFirstName, getProfileInitials, resolveProfileName } from "./profileIdentity";

describe("profile identity formatting", () => {
  it("uses the first and last initials for names with multiple parts", () => {
    expect(getProfileInitials("John David Smith")).toBe("JS");
  });

  it("uses two letters for a one-part name", () => {
    expect(getProfileInitials("  Neha  ")).toBe("NE");
  });

  it("handles missing names with a neutral fallback", () => {
    expect(getProfileInitials("  ")).toBe("?");
    expect(getProfileFirstName("  ")).toBe("User");
  });

  it("returns only the first name for compact dropdown identity", () => {
    expect(getProfileFirstName("John David Smith")).toBe("John");
  });

  it("prefers the first available profile value and skips blank values", () => {
    expect(resolveProfileName("  ", "Riya Kapoor", "riya@example.test")).toBe("Riya Kapoor");
    expect(resolveProfileName(undefined, null)).toBe("User");
  });
});
