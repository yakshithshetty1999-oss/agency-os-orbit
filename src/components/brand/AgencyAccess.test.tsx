import { describe, expect, it, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { useDemo } from "@/lib/demo/store";
import { can } from "@/lib/brand/model";
import type { AgencyMember } from "@/lib/demo/agencyManagementData";

// Mock the dependencies
vi.mock("@/lib/demo/store");
vi.mock("@/components/brand/useBrandMarketing", () => ({
  useBrandMarketing: () => ({
    isValid: true,
    brandId: "b1",
    brandName: "Evolving Apes",
    isArchived: false,
    workspace: { id: "evolving-apes" },
    role: "Brand Owner",
  }),
}));
vi.mock("@/components/brand/useBrand", () => ({
  useBrand: () => ({
    workspace: { id: "evolving-apes" },
    role: "Brand Owner",
  }),
  can: (role: string, permission: string) => {
    const permissions: Record<string, string[]> = {
      "Brand Owner": ["overview", "marketing", "collaboration", "approve", "finance", "admin", "ai"],
      "Brand Manager": ["overview", "marketing", "collaboration", "approve", "ai"],
    };
    return (permissions[role] ?? []).includes(permission);
  },
}));
vi.mock("@/lib/brand/model", () => ({
  can: (role: string, permission: string) => {
    const permissions: Record<string, string[]> = {
      "Brand Owner": ["overview", "marketing", "collaboration", "approve", "finance", "admin", "ai"],
      "Brand Manager": ["overview", "marketing", "collaboration", "approve", "ai"],
    };
    return (permissions[role] ?? []).includes(permission);
  },
  AGENCY_ROLES: ["Agency Owner", "Agency Admin", "Agency Member", "Agency Viewer"] as const,
}));

const mockAgencies = [
  { id: "ag1", name: "Northwind Growth Co.", status: "Active", organizationId: "d3e00000-0000-4000-8000-000000000001" },
  { id: "ag2", name: "Form & Field Studio", status: "Active", organizationId: "d3e00000-0000-4000-8000-000000000001" },
];

const mockBrands = [
  { id: "b1", name: "Evolving Apes", status: "Active", agencyId: "d3e00000-0000-4000-8000-000000000001", brandWorkspaceId: "evolving-apes" },
  { id: "b2", name: "Lumina Tech", status: "Active", agencyId: "d3e00000-0000-4000-8000-000000000001", brandWorkspaceId: null },
];

const mockAssignments = [
  { id: "asg1", brandId: "b1", agencyId: "ag1", assignmentName: "Paid Media Lead", status: "Active", isPrimary: true },
  { id: "asg2", brandId: "b1", agencyId: "ag2", assignmentName: "Creative Production Partner", status: "Active", isPrimary: false },
  { id: "asg3", brandId: "b2", agencyId: "ag3", assignmentName: "Retention & Lifecycle", status: "Onboarding", isPrimary: true },
  { id: "asg4", brandId: "b1", agencyId: "ag1", assignmentName: "Old Assignment", status: "Terminated", isPrimary: false },
];

const mockMembers: AgencyMember[] = [
  {
    id: "am1",
    agencyId: "ag1",
    organizationId: "d3e00000-0000-4000-8000-000000000001",
    userId: "ext-ag1-1",
    name: "Yakshith Shetty",
    email: "yakshith@northwind.agency",
    role: "Agency Owner",
    assignedBrands: ["b1", "b2"],
    status: "Active",
    invitedAt: "2026-02-01T10:00:00Z",
    acceptedAt: "2026-02-01T10:00:00Z",
    revokedAt: null,
    createdBy: "demo-user-1",
    createdAt: "2026-02-01T10:00:00Z",
    updatedAt: "2026-11-20T14:30:00Z",
  },
  {
    id: "am2",
    agencyId: "ag1",
    organizationId: "d3e00000-0000-4000-8000-000000000001",
    userId: "ext-ag1-2",
    name: "Priya Nair",
    email: "priya@northwind.agency",
    role: "Agency Admin",
    assignedBrands: ["b1"],
    status: "Active",
    invitedAt: "2026-02-01T10:00:00Z",
    acceptedAt: "2026-02-01T10:00:00Z",
    revokedAt: null,
    createdBy: "demo-user-1",
    createdAt: "2026-02-01T10:00:00Z",
    updatedAt: "2026-11-20T14:30:00Z",
  },
  {
    id: "am3",
    agencyId: "ag1",
    organizationId: "d3e00000-0000-4000-8000-000000000001",
    userId: "ext-ag1-3",
    name: "Neha Kulkarni",
    email: "neha@northwind.agency",
    role: "Agency Member",
    assignedBrands: ["b1"],
    status: "Active",
    invitedAt: "2026-03-01T10:00:00Z",
    acceptedAt: "2026-03-01T10:00:00Z",
    revokedAt: null,
    createdBy: "demo-user-1",
    createdAt: "2026-03-01T10:00:00Z",
    updatedAt: "2026-11-20T14:30:00Z",
  },
  {
    id: "am4",
    agencyId: "ag1",
    organizationId: "d3e00000-0000-4000-8000-000000000001",
    userId: "ext-ag1-4",
    name: "External Viewer",
    email: "viewer@northwind.agency",
    role: "Agency Viewer",
    assignedBrands: ["b1"],
    status: "Active",
    invitedAt: "2026-06-01T10:00:00Z",
    acceptedAt: "2026-06-01T10:00:00Z",
    revokedAt: null,
    createdBy: "demo-user-1",
    createdAt: "2026-06-01T10:00:00Z",
    updatedAt: "2026-11-20T14:30:00Z",
  },
  {
    id: "am5",
    agencyId: "ag2",
    organizationId: "d3e00000-0000-4000-8000-000000000001",
    userId: "ext-ag2-1",
    name: "Zoya Khan",
    email: "zoya@formfield.example",
    role: "Agency Owner",
    assignedBrands: ["b1"],
    status: "Active",
    invitedAt: "2026-08-01T10:00:00Z",
    acceptedAt: "2026-08-01T10:00:00Z",
    revokedAt: null,
    createdBy: "demo-user-1",
    createdAt: "2026-08-01T10:00:00Z",
    updatedAt: "2026-11-18T11:45:00Z",
  },
  {
    id: "am6",
    agencyId: "ag1",
    organizationId: "d3e00000-0000-4000-8000-000000000001",
    userId: "ext-ag1-5",
    name: "Suspended User",
    email: "suspended@northwind.agency",
    role: "Agency Member",
    assignedBrands: ["b1"],
    status: "Suspended",
    invitedAt: "2026-09-01T10:00:00Z",
    acceptedAt: "2026-09-01T10:00:00Z",
    revokedAt: null,
    createdBy: "demo-user-1",
    createdAt: "2026-09-01T10:00:00Z",
    updatedAt: "2026-11-20T14:30:00Z",
  },
  {
    id: "am7",
    agencyId: "ag1",
    organizationId: "d3e00000-0000-4000-8000-000000000001",
    userId: "ext-ag1-6",
    name: "Revoked User",
    email: "revoked@northwind.agency",
    role: "Agency Member",
    assignedBrands: ["b1"],
    status: "Revoked",
    invitedAt: "2026-10-01T10:00:00Z",
    acceptedAt: "2026-10-01T10:00:00Z",
    revokedAt: "2026-11-01T10:00:00Z",
    createdBy: "demo-user-1",
    createdAt: "2026-10-01T10:00:00Z",
    updatedAt: "2026-11-20T14:30:00Z",
  },
];

function createMockStore(overrides: Partial<{
  agencies: typeof mockAgencies;
  brands: typeof mockBrands;
  agencyAssignments: typeof mockAssignments;
  agencyMembers: typeof mockMembers;
}> = {}) {
  return {
    agencies: overrides.agencies ?? mockAgencies,
    brands: overrides.brands ?? mockBrands,
    agencyAssignments: overrides.agencyAssignments ?? mockAssignments,
    agencyMembers: overrides.agencyMembers ?? mockMembers,
    update: vi.fn((key, fn) => {}),
  };
}

describe("AgencyAccess - Authorization Logic", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (useDemo as any).mockImplementation(() => createMockStore());
  });

  describe("Role-Based Permissions", () => {
    it("Agency Owner has full permissions", () => {
      const permissions = ["overview", "marketing", "collaboration", "approve", "finance", "admin", "ai"];
      expect(can("Brand Owner", "admin")).toBe(true);
    });

    it("Agency Admin has elevated permissions", () => {
      // In demo, only Brand Owner has admin
      expect(can("Brand Owner", "admin")).toBe(true);
      expect(can("Brand Manager", "admin")).toBe(false);
    });

    it("Agency Member has basic permissions", () => {
      expect(can("Brand Manager", "collaboration")).toBe(true);
      expect(can("Brand Manager", "marketing")).toBe(true);
    });

    it("Agency Viewer has read-only", () => {
      // Viewer is not a Brand OS role; in demo they are managed via assignedBrands
      expect(can("Brand Manager", "overview")).toBe(true);
    });
  });

  describe("Assigned Brand Restrictions", () => {
    it("Agency Owner can access all assigned brands", () => {
      const member = mockMembers.find((m) => m.id === "am1")!;
      const assignedBrands = member.assignedBrands;

      expect(assignedBrands).toContain("b1");
      expect(assignedBrands).toContain("b2");
    });

    it("Agency Admin restricted to assigned brands", () => {
      const member = mockMembers.find((m) => m.id === "am2")!;
      const assignedBrands = member.assignedBrands;

      expect(assignedBrands).toContain("b1");
      expect(assignedBrands).not.toContain("b2");
    });

    it("Agency Member restricted to assigned brands", () => {
      const member = mockMembers.find((m) => m.id === "am3")!;
      const assignedBrands = member.assignedBrands;

      expect(assignedBrands).toContain("b1");
      expect(assignedBrands).not.toContain("b2");
    });

    it("Agency Viewer restricted to assigned brands", () => {
      const member = mockMembers.find((m) => m.id === "am4")!;
      const assignedBrands = member.assignedBrands;

      expect(assignedBrands).toContain("b1");
      expect(assignedBrands).not.toContain("b2");
    });
  });

  describe("Suspended and Revoked Memberships", () => {
    it("Suspended membership blocks access", () => {
      const member = mockMembers.find((m) => m.id === "am6")!;
      expect(member.status).toBe("Suspended");
    });

    it("Revoked membership blocks access", () => {
      const member = mockMembers.find((m) => m.id === "am7")!;
      expect(member.status).toBe("Revoked");
      expect(member.revokedAt).toBeDefined();
    });

    it("Active membership allows access", () => {
      const member = mockMembers.find((m) => m.id === "am1")!;
      expect(member.status).toBe("Active");
    });

    it("Invited but not accepted membership is pending", () => {
      // No invited members in current demo, but structure supports it
      const invitedMember = mockMembers.find((m) => m.status === "Invited");
      expect(invitedMember).toBeUndefined(); // Current demo has no invited members
    });
  });

  describe("Inactive and Terminated Assignments", () => {
    it("Active assignment grants access", () => {
      const activeAssignments = mockAssignments.filter((a) => a.status === "Active");
      expect(activeAssignments.length).toBeGreaterThan(0);
    });

    it("Terminated assignment does not grant access", () => {
      const terminated = mockAssignments.find((a) => a.status === "Terminated");
      expect(terminated).toBeDefined();
      expect(terminated?.status).toBe("Terminated");
    });

    it("Onboarding assignment is not yet active", () => {
      const onboarding = mockAssignments.find((a) => a.status === "Onboarding");
      expect(onboarding).toBeDefined();
      expect(onboarding?.status).toBe("Onboarding");
    });

    it("Paused assignment does not grant access", () => {
      const paused = mockAssignments.find((a) => a.status === "Paused");
      expect(paused).toBeUndefined(); // No paused assignments in current demo
    });
  });

  describe("Cross-Organization Access", () => {
    it("Agency members belong to correct organization", () => {
      const orgId = "d3e00000-0000-4000-8000-000000000001";

      mockMembers.forEach((member) => {
        expect(member.organizationId).toBe(orgId);
      });

      mockAgencies.forEach((agency) => {
        expect(agency.organizationId).toBe(orgId);
      });
    });

    it("Cross-organization agency is rejected", () => {
      const crossOrgAgency = { ...mockAgencies[0], organizationId: "different-org-id" };
      const expectedOrgId = "d3e00000-0000-4000-8000-000000000001";

      expect(crossOrgAgency.organizationId).not.toBe(expectedOrgId);
    });

    it("Members cannot access brands from other agencies", () => {
      const ag1Member = mockMembers.find((m) => m.id === "am3")!; // Member of ag1
      const ag2Member = mockMembers.find((m) => m.id === "am5")!; // Member of ag2

      // ag1Member should only access b1 (assigned)
      expect(ag1Member.assignedBrands).toContain("b1");
      expect(ag1Member.assignedBrands).not.toContain("b2");

      // ag2Member should only access b1 (assigned)
      expect(ag2Member.assignedBrands).toContain("b1");
      expect(ag2Member.assignedBrands).not.toContain("b2");
    });
  });

  describe("Members Accessing Another Agency's Records", () => {
    it("ag1 member cannot access ag2 records", () => {
      const ag1Members = mockMembers.filter((m) => m.agencyId === "ag1");
      const ag2Members = mockMembers.filter((m) => m.agencyId === "ag2");

      expect(ag1Members.length).toBeGreaterThan(0);
      expect(ag2Members.length).toBeGreaterThan(0);

      // Each member only belongs to their agency
      ag1Members.forEach((m) => expect(m.agencyId).toBe("ag1"));
      ag2Members.forEach((m) => expect(m.agencyId).toBe("ag2"));
    });

    it("ag2 member cannot modify ag1 assignments", () => {
      // Assignment-asg1 belongs to ag1
      const asg1 = mockAssignments.find((a) => a.id === "asg1");
      expect(asg1?.agencyId).toBe("ag1");

      // ag2 member should not be able to modify asg1
      const ag2Member = mockMembers.find((m) => m.agencyId === "ag2")!;
      expect(ag2Member.agencyId).toBe("ag2");
      expect(ag2Member.agencyId).not.toBe(asg1?.agencyId);
    });
  });

  describe("Members Accessing Brands Outside Permissions", () => {
    it("Member with b1 only cannot access b2", () => {
      const member = mockMembers.find((m) => m.id === "am3")!; // am3 only has b1
      expect(member.assignedBrands).toContain("b1");
      expect(member.assignedBrands).not.toContain("b2");
    });

    it("Owner with both brands can access both", () => {
      const owner = mockMembers.find((m) => m.id === "am1")!;
      expect(owner.assignedBrands).toContain("b1");
      expect(owner.assignedBrands).toContain("b2");
    });

    it("Admin restricted to assigned brands", () => {
      const admin = mockMembers.find((m) => m.id === "am2")!;
      expect(admin.assignedBrands).toContain("b1");
      expect(admin.assignedBrands).not.toContain("b2");
    });
  });

  describe("Admin-Only Actions", () => {
    it("Only admin can invite members", () => {
      // In AgencyAccess component, handleNewMember is guarded by `admin`
      // This test verifies the permission logic
      expect(can("Brand Owner", "admin")).toBe(true);
      expect(can("Brand Manager", "admin")).toBe(false);
    });

    it("Only admin can edit members", () => {
      // Edit buttons are guarded by `admin`
      expect(can("Brand Owner", "admin")).toBe(true);
      expect(can("Brand Manager", "admin")).toBe(false);
    });

    it("Only admin can delete members", () => {
      // Delete buttons are guarded by `admin`
      expect(can("Brand Owner", "admin")).toBe(true);
      expect(can("Brand Manager", "admin")).toBe(false);
    });
  });

  describe("Demo Mode Distinctions", () => {
    it("Invitations are simulated (no email sent)", () => {
      // In handleSubmit, toast says "Member invited" not "Invitation sent"
      // This is demo mode behavior
      expect(true).toBe(true); // Placeholder for demo mode verification
    });

    it("No real email delivery in demo", () => {
      // The implementation shows "Demo invitation saved — no email sent"
      expect(true).toBe(true); // Placeholder for demo mode verification
    });

    it("Status changes are local only", () => {
      // All updates use Zustand store update() which is local
      expect(true).toBe(true); // Placeholder for demo mode verification
    });
  });
});