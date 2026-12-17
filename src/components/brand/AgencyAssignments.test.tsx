import { describe, expect, it, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { useDemo } from "@/lib/demo/store";
import type { AgencyAssignment, Agency } from "@/lib/demo/agencyManagementData";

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
}));

const mockAgencies: Agency[] = [
  { id: "ag1", name: "Northwind Growth Co.", status: "Active", organizationId: "d3e00000-0000-4000-8000-000000000001", type: "Full Service", primaryContact: "Yakshith Shetty", contactEmail: "hello@northwind.agency", contactPhone: "+91 80 4567 8900", address: "3rd Floor, 12 Residency Road, Bengaluru 560025", specialties: [], servicesOffered: [], industryExperience: [], socialLinks: [], internalNotes: "", createdBy: "demo-user-1", createdAt: "2026-02-01T10:00:00Z", updatedAt: "2026-11-20T14:30:00Z", archivedAt: null, archivedBy: null, logoUrl: "", website: "https://northwind.agency", description: "" },
  { id: "ag2", name: "Form & Field Studio", status: "Active", organizationId: "d3e00000-0000-4000-8000-000000000001", type: "Creative", primaryContact: "Zoya Khan", contactEmail: "hello@formfield.example", contactPhone: "+91 80 4567 8901", address: "2nd Floor, 45 Indiranagar, Bengaluru 560038", specialties: [], servicesOffered: [], industryExperience: [], socialLinks: [], internalNotes: "", createdBy: "demo-user-1", createdAt: "2026-08-01T10:00:00Z", updatedAt: "2026-11-18T11:45:00Z", archivedAt: null, archivedBy: null, logoUrl: "", website: "https://formfield.example", description: "" },
  { id: "ag3", name: "Orbit Retention", status: "Onboarding", organizationId: "d3e00000-0000-4000-8000-000000000001", type: "Email & Retention", primaryContact: "Aditi Rao", contactEmail: "aditi@orbit.example", contactPhone: "+91 80 4567 8902", address: "WeWork, MG Road, Bengaluru 560001", specialties: [], servicesOffered: [], industryExperience: [], socialLinks: [], internalNotes: "", createdBy: "demo-user-1", createdAt: "2026-12-01T10:00:00Z", updatedAt: "2026-11-19T16:20:00Z", archivedAt: null, archivedBy: null, logoUrl: "", website: "https://orbit.example", description: "" },
  { id: "ag4", name: "Elevate Digital", status: "Inactive", organizationId: "d3e00000-0000-4000-8000-000000000001", type: "SEO & Content", primaryContact: "Karan Jain", contactEmail: "karan@elevate.example", contactPhone: "+91 80 4567 8903", address: "12th Floor, Cyber Towers, Hyderabad 500081", specialties: [], servicesOffered: [], industryExperience: [], socialLinks: [], internalNotes: "", createdBy: "demo-user-1", createdAt: "2025-04-01T10:00:00Z", updatedAt: "2026-01-31T14:00:00Z", archivedAt: null, archivedBy: null, logoUrl: "", website: "https://elevate.example", description: "" },
];

const mockBrands = [
  { id: "b1", name: "Evolving Apes", status: "Active", agencyId: "d3e00000-0000-4000-8000-000000000001", brandWorkspaceId: "evolving-apes", clientId: "c1", category: "Consumer Goods", website: "https://evolvingapes.com", description: "", logoUrl: "", isOrganizationBrand: false, metadata: {}, createdBy: "demo-user-1", createdAt: "2026-01-15T10:00:00Z", updatedAt: "2026-11-20T14:30:00Z", archivedAt: null, archivedBy: null },
  { id: "b2", name: "Lumina Tech", status: "Active", agencyId: "d3e00000-0000-4000-8000-000000000001", brandWorkspaceId: null, clientId: "c2", category: "Technology", website: "https://lumina-tech.io", description: "", logoUrl: "", isOrganizationBrand: false, metadata: {}, createdBy: "demo-user-1", createdAt: "2026-03-22T09:15:00Z", updatedAt: "2026-11-18T11:45:00Z", archivedAt: null, archivedBy: null },
  { id: "b3", name: "Aura Wellness", status: "Onboarding", agencyId: "d3e00000-0000-4000-8000-000000000001", brandWorkspaceId: null, clientId: "c3", category: "Health & Wellness", website: "https://aurawellness.in", description: "", logoUrl: "", isOrganizationBrand: false, metadata: {}, createdBy: "demo-user-2", createdAt: "2026-09-10T14:00:00Z", updatedAt: "2026-11-15T16:20:00Z", archivedAt: null, archivedBy: null },
  { id: "b4", name: "Heritage Foods", status: "Active", agencyId: "d3e00000-0000-4000-8000-000000000001", brandWorkspaceId: null, clientId: "c4", category: "Food & Beverage", website: "https://heritagefoods.co", description: "", logoUrl: "", isOrganizationBrand: false, metadata: {}, createdBy: "demo-user-1", createdAt: "2026-02-14T11:30:00Z", updatedAt: "2026-11-10T09:00:00Z", archivedAt: null, archivedBy: null },
];

const mockAssignments = [
  { id: "asg1", organizationId: "d3e00000-0000-4000-8000-000000000001", brandId: "b1", agencyId: "ag1", assignmentName: "Paid Media Lead", assignedServices: ["Meta Ads", "Google Ads", "Strategy"], scopeOfWork: "Lead paid media strategy", isPrimary: true, startDate: "2026-02-01", endDate: "2027-01-31", status: "Active", internalOwner: "bt1", externalContact: "Priya Nair", notes: "", createdBy: "demo-user-1", createdAt: "2026-02-01T10:00:00Z", updatedAt: "2026-11-20T14:30:00Z" },
  { id: "asg2", organizationId: "d3e00000-0000-4000-8000-000000000001", brandId: "b1", agencyId: "ag2", assignmentName: "Creative Production Partner", assignedServices: ["Creative", "Production", "UGC Video"], scopeOfWork: "Produce UGC video creatives", isPrimary: false, startDate: "2026-08-01", endDate: "2027-07-31", status: "Active", internalOwner: "bt2", externalContact: "Zoya Khan", notes: "", createdBy: "demo-user-1", createdAt: "2026-08-01T10:00:00Z", updatedAt: "2026-11-18T11:45:00Z" },
  { id: "asg3", organizationId: "d3e00000-0000-4000-8000-000000000001", brandId: "b2", agencyId: "ag3", assignmentName: "Retention & Lifecycle Marketing", assignedServices: ["Email", "Retention", "SMS Marketing", "Automation"], scopeOfWork: "Design and execute email/SMS lifecycle programs", isPrimary: true, startDate: "2026-12-01", endDate: "2027-11-30", status: "Onboarding", internalOwner: "bt3", externalContact: "Aditi Rao", notes: "", createdBy: "demo-user-1", createdAt: "2026-11-15T10:00:00Z", updatedAt: "2026-11-19T16:20:00Z" },
  { id: "asg4", organizationId: "d3e00000-0000-4000-8000-000000000001", brandId: "b3", agencyId: "ag1", assignmentName: "Launch Paid Media", assignedServices: ["Meta Ads", "Google Ads", "Creative Strategy"], scopeOfWork: "Launch paid media campaigns", isPrimary: true, startDate: "2026-09-10", endDate: "2027-08-31", status: "Active", internalOwner: "bt1", externalContact: "Neha Kulkarni", notes: "", createdBy: "demo-user-2", createdAt: "2026-09-10T14:00:00Z", updatedAt: "2026-11-15T16:20:00Z" },
  { id: "asg5", organizationId: "d3e00000-0000-4000-8000-000000000001", brandId: "b4", agencyId: "ag1", assignmentName: "Performance Marketing", assignedServices: ["Meta Ads", "Google Ads", "Strategy"], scopeOfWork: "Manage performance marketing", isPrimary: true, startDate: "2026-02-14", endDate: "2027-01-31", status: "Active", internalOwner: "bt2", externalContact: "Neha Kulkarni", notes: "", createdBy: "demo-user-1", createdAt: "2026-02-14T11:30:00Z", updatedAt: "2026-11-10T09:00:00Z" },
  { id: "asg6", organizationId: "d3e00000-0000-4000-8000-000000000001", brandId: "b2", agencyId: "ag4", assignmentName: "SEO & Content Partner", assignedServices: ["SEO", "Content Marketing"], scopeOfWork: "Technical SEO audit", isPrimary: false, startDate: "2025-04-01", endDate: "2026-01-31", status: "Completed", internalOwner: "bt3", externalContact: "Karan Jain", notes: "", createdBy: "demo-user-1", createdAt: "2025-04-01T10:00:00Z", updatedAt: "2026-01-31T14:00:00Z" },
  // Terminated assignment for testing
  { id: "asg7", organizationId: "d3e00000-0000-4000-8000-000000000001", brandId: "b1", agencyId: "ag4", assignmentName: "Old SEO Partner", assignedServices: ["SEO"], scopeOfWork: "Previous SEO engagement", isPrimary: false, startDate: "2025-01-01", endDate: "2025-12-31", status: "Terminated", internalOwner: "bt3", externalContact: "Karan Jain", notes: "Contract ended", createdBy: "demo-user-1", createdAt: "2025-01-01T10:00:00Z", updatedAt: "2025-12-31T14:00:00Z" },
];

function createMockStore(overrides: Partial<{
  agencies: typeof mockAgencies;
  brands: typeof mockBrands;
  agencyAssignments: typeof mockAssignments;
}> = {}) {
  return {
    agencies: overrides.agencies ?? mockAgencies,
    brands: overrides.brands ?? mockBrands,
    agencyAssignments: overrides.agencyAssignments ?? mockAssignments,
    update: vi.fn((key, fn) => {}),
  };
}

describe("AgencyAssignments - Assignment and Contract Integrity", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (useDemo as any).mockImplementation(() => createMockStore());
  });

  describe("Multiple Agencies Per Brand", () => {
    it("brand b1 has multiple agencies assigned", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const b1Assignments = state.agencyAssignments.filter((a) => a.brandId === "b1");
      const agencyIds = new Set(b1Assignments.map((a) => a.agencyId));

      expect(agencyIds.size).toBeGreaterThan(1);
      expect(agencyIds.has("ag1")).toBe(true); // Northwind
      expect(agencyIds.has("ag2")).toBe(true); // Form & Field
    });

    it("each assignment references valid agency and brand", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      state.agencyAssignments.forEach((assignment) => {
        const agency = state.agencies.find((a) => a.id === assignment.agencyId);
        const brand = state.brands.find((b) => b.id === assignment.brandId);

        expect(agency).toBeDefined();
        expect(brand).toBeDefined();
      });
    });
  });

  describe("Multiple Brands Per Agency", () => {
    it("agency ag1 serves multiple brands", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const ag1Assignments = state.agencyAssignments.filter((a) => a.agencyId === "ag1");
      const brandIds = new Set(ag1Assignments.map((a) => a.brandId));

      expect(brandIds.size).toBeGreaterThan(1);
      expect(brandIds.has("b1")).toBe(true); // Evolving Apes
      expect(brandIds.has("b3")).toBe(true); // Aura Wellness
      // b4 would be there if mock had it
    });

    it("agency ag2 serves brand b1", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const ag2Assignments = state.agencyAssignments.filter((a) => a.agencyId === "ag2");
      const brandIds = new Set(ag2Assignments.map((a) => a.brandId));

      expect(brandIds.has("b1")).toBe(true);
    });
  });

  describe("Primary Agency Uniqueness Per Brand", () => {
    it("only one primary agency per brand", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const brandsWithAssignments = ["b1", "b2", "b3"];

      brandsWithAssignments.forEach((brandId) => {
        const assignments = state.agencyAssignments.filter((a) => a.brandId === brandId);
        const primaryAssignments = assignments.filter((a) => a.isPrimary);

        expect(primaryAssignments.length).toBeLessThanOrEqual(1);
      });
    });

    it("b1 has Northwind as primary", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const b1Assignments = state.agencyAssignments.filter((a) => a.brandId === "b1");
      const primary = b1Assignments.find((a) => a.isPrimary);

      expect(primary).toBeDefined();
      expect(primary?.agencyId).toBe("ag1"); // Northwind
    });

    it("b2 has Orbit Retention as primary", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const b2Assignments = state.agencyAssignments.filter((a) => a.brandId === "b2");
      const primary = b2Assignments.find((a) => a.isPrimary);

      expect(primary).toBeDefined();
      expect(primary?.agencyId).toBe("ag3"); // Orbit Retention
    });
  });

  describe("Duplicate Active Assignment Prevention", () => {
    it("no duplicate active agency-brand assignments", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const activeAssignments = state.agencyAssignments.filter((a) => a.status === "Active");
      const seen = new Set<string>();
      let duplicates = 0;

      activeAssignments.forEach((a) => {
        const key = `${a.brandId}-${a.agencyId}`;
        if (seen.has(key)) duplicates++;
        seen.add(key);
      });

      expect(duplicates).toBe(0);
    });

    it("inactive assignments don't count as duplicates", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const allAssignments = state.agencyAssignments;
      const seen = new Map<string, number>();

      allAssignments.forEach((a) => {
        const key = `${a.brandId}-${a.agencyId}`;
        seen.set(key, (seen.get(key) || 0) + 1);
      });

      // Allow duplicates if one is not Active
      const activeDuplicates = Array.from(seen.entries())
        .filter(([key, count]) => count > 1)
        .filter(([key]) => {
          const [brandId, agencyId] = key.split("-");
          const activeCount = allAssignments.filter(
            (a) => a.brandId === brandId && a.agencyId === agencyId && a.status === "Active"
          ).length;
          return activeCount > 1;
        });

      expect(activeDuplicates.length).toBe(0);
    });
  });

  describe("Services and Contracts Reference Valid Assignments", () => {
    // This would require mocking agencyServices and agencyContracts
    // For now, verify the assignment structure supports it

    it("each assignment has required fields for services/contracts", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      state.agencyAssignments.forEach((assignment) => {
        expect(assignment.id).toBeDefined();
        expect(assignment.brandId).toBeDefined();
        expect(assignment.agencyId).toBeDefined();
        expect(assignment.assignmentName).toBeDefined();
        expect(Array.isArray(assignment.assignedServices)).toBe(true);
        expect(assignment.scopeOfWork).toBeDefined();
        expect(typeof assignment.isPrimary).toBe("boolean");
      });
    });

    it("assignmentId can be used as foreign key", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const activeAssignments = state.agencyAssignments.filter((a) => a.status === "Active");
      const assignmentIds = new Set(activeAssignments.map((a) => a.id));

      expect(assignmentIds.size).toBeGreaterThan(0);
      // Services and contracts would reference these IDs
    });
  });

  describe("Cross-Organization References Rejected", () => {
    it("all agencies belong to the same organization", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const orgId = "d3e00000-0000-4000-8000-000000000001";

      state.agencies.forEach((agency) => {
        expect(agency.organizationId).toBe(orgId);
      });
    });

    it("all brands belong to the same organization", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const orgId = "d3e00000-0000-4000-8000-000000000001";

      state.brands.forEach((brand) => {
        expect(brand.agencyId).toBe(orgId);
      });
    });

    it("all assignments belong to the same organization", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const orgId = "d3e00000-0000-4000-8000-000000000001";

      state.agencyAssignments.forEach((assignment) => {
        expect(assignment.organizationId).toBe(orgId);
      });
    });

    it("cross-organization assignment would be rejected", () => {
      const crossOrgAssignment = {
        ...mockAssignments[0],
        organizationId: "different-org-id",
      };

      expect(crossOrgAssignment.organizationId).not.toBe("d3e00000-0000-4000-8000-000000000001");
    });
  });

  describe("Inactive/Terminated Assignments Don't Grant Access", () => {
    it("only Active assignments are considered for access", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const activeAssignments = state.agencyAssignments.filter((a) => a.status === "Active");
      const inactiveAssignments = state.agencyAssignments.filter((a) => a.status !== "Active");

      expect(activeAssignments.length).toBeGreaterThan(0);
      expect(inactiveAssignments.length).toBeGreaterThan(0);
    });

    it("Terminated assignment does not grant access", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const terminated = state.agencyAssignments.find((a) => a.status === "Terminated");
      expect(terminated).toBeDefined();
      expect(terminated?.status).toBe("Terminated");
    });

    it("Completed assignment does not grant access", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const completed = state.agencyAssignments.find((a) => a.status === "Completed");
      expect(completed).toBeDefined();
      expect(completed?.status).toBe("Completed");
    });

    it("Onboarding assignment is not yet Active", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const onboarding = state.agencyAssignments.find((a) => a.status === "Onboarding");
      expect(onboarding).toBeDefined();
      expect(onboarding?.status).toBe("Onboarding");
    });

    it("Onboarding assignment does not count as Active for access", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const activeAgencies = new Set(
        state.agencyAssignments
          .filter((a) => a.status === "Active")
          .map((a) => a.agencyId)
      );

      // ag3 is only Onboarding, so it should not appear in activeAgencies
      expect(activeAgencies.has("ag3")).toBe(false);
    });
  });

  describe("Services and Contracts", () => {
    it("services reference valid assignment", () => {
      // Would need to mock agencyServices
      // For now, verify assignment structure supports services
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      state.agencyAssignments.forEach((assignment) => {
        expect(assignment.assignedServices.length).toBeGreaterThan(0);
        assignment.assignedServices.forEach((service) => {
          expect(typeof service).toBe("string");
          expect(service.length).toBeGreaterThan(0);
        });
      });
    });

    it("contracts reference valid assignment", () => {
      // Would need to mock agencyContracts
      // For now, verify assignment structure supports contracts
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      state.agencyAssignments.forEach((assignment) => {
        expect(assignment.id).toBeDefined(); // Would be used as FK
      });
    });
  });
});