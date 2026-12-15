import { describe, it, expect } from "vitest";
import { filterTeamMembers } from "@/lib/team/model";

function makeMember(overrides: {
  id?: string;
  display_name?: string;
  email?: string;
  department?: string;
  role_id?: string;
}) {
  return {
    id: overrides.id ?? "m1",
    user_id: "u1",
    display_name: overrides.display_name ?? "Alice Smith",
    email: overrides.email ?? "alice@example.com",
    department: overrides.department ?? "Engineering",
    role_id: overrides.role_id ?? "role-designer",
    agency_id: "a1",
    capacity_hours: 40,
    client_ids: [],
  };
}

describe("filterTeamMembers", () => {
  // 3.1 — name match
  it("matches members by display_name substring (case-insensitive)", () => {
    const members = [makeMember({ display_name: "Alice Smith", email: "alice@example.com" }), makeMember({ id: "m2", display_name: "Bob Jones", email: "bob@example.com" })];
    const result = filterTeamMembers(members, { query: "alice" });
    expect(result).toHaveLength(1);
    expect(result[0]?.display_name).toBe("Alice Smith");
  });

  // 3.2 — email match
  it("matches members by email substring (case-insensitive)", () => {
    const members = [makeMember({ email: "alice@example.com" }), makeMember({ id: "m2", email: "bob@other.com" })];
    const result = filterTeamMembers(members, { query: "BOB@OTHER" });
    expect(result).toHaveLength(1);
    expect(result[0]?.email).toBe("bob@other.com");
  });

  // 3.3 — department filter
  it("filters by department exact match", () => {
    const members = [
      makeMember({ department: "Engineering" }),
      makeMember({ id: "m2", department: "Design" }),
    ];
    const result = filterTeamMembers(members, { department: "Design" });
    expect(result).toHaveLength(1);
    expect(result[0]?.department).toBe("Design");
  });

  // 3.4 — role filter
  it("filters by role_id exact match", () => {
    const members = [
      makeMember({ role_id: "role-designer" }),
      makeMember({ id: "m2", role_id: "role-pm" }),
    ];
    const result = filterTeamMembers(members, { role_id: "role-pm" });
    expect(result).toHaveLength(1);
    expect(result[0]?.role_id).toBe("role-pm");
  });

  // 3.5 — combined filters
  it("applies query, department, and role_id simultaneously", () => {
    const members = [
      makeMember({ display_name: "Alice Smith", email: "alice@example.com", department: "Engineering", role_id: "role-dev" }),
      makeMember({ id: "m2", display_name: "Alice Brown", email: "alice.brown@example.com", department: "Design", role_id: "role-dev" }),
      makeMember({ id: "m3", display_name: "Bob Dev", email: "bob@example.com", department: "Engineering", role_id: "role-dev" }),
    ];
    const result = filterTeamMembers(members, { query: "alice", department: "Engineering", role_id: "role-dev" });
    expect(result).toHaveLength(1);
    expect(result[0]?.display_name).toBe("Alice Smith");
  });

  // 3.6 — all-clear
  it("returns all members when filters are empty", () => {
    const members = [makeMember({}), makeMember({ id: "m2" })];
    expect(filterTeamMembers(members, {})).toHaveLength(2);
    expect(filterTeamMembers(members, { query: "" })).toHaveLength(2);
  });

  // 3.7 — empty results
  it("returns empty array when no members match", () => {
    const members = [makeMember({ display_name: "Alice" })];
    expect(filterTeamMembers(members, { query: "xyz" })).toHaveLength(0);
  });
});
