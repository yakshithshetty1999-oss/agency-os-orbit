import { describe, expect, it, vi, beforeEach } from "vitest";
import type { Brand } from "@/lib/demo/brandData";
import type { Workspace } from "@/lib/brand/model";

// Test the brand resolution logic directly without React hooks
// by extracting the core logic

const EXPECTED_AGENCY_ID = "d3e00000-0000-4000-8000-000000000001";

function resolveBrand(workspace: Workspace, brands: Brand[]): Brand | null {
  // Only resolve by explicit brandWorkspaceId relationship
  const brandByWorkspace = brands.find((b) => b.brandWorkspaceId === workspace.id);
  if (!brandByWorkspace) {
    return null;
  }

  // Verify the brand belongs to the active organization
  if (brandByWorkspace.agencyId !== EXPECTED_AGENCY_ID) {
    return null;
  }

  return brandByWorkspace;
}

const demoBrands: Brand[] = [
  {
    id: "b1",
    agencyId: "d3e00000-0000-4000-8000-000000000001",
    clientId: "c1",
    name: "Evolving Apes",
    category: "Consumer Goods",
    website: "https://evolvingapes.com",
    description: "Sustainable lifestyle brand",
    logoUrl: "",
    status: "Active",
    isOrganizationBrand: false,
    brandWorkspaceId: "evolving-apes",
    metadata: {},
    createdBy: "demo-user-1",
    createdAt: "2026-01-15T10:00:00Z",
    updatedAt: "2026-11-20T14:30:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "b2",
    agencyId: "d3e00000-0000-4000-8000-000000000001",
    clientId: "c2",
    name: "Lumina Tech",
    category: "Technology",
    website: "https://lumina-tech.io",
    description: "AI-powered productivity software",
    logoUrl: "",
    status: "Active",
    isOrganizationBrand: false,
    brandWorkspaceId: null,
    metadata: {},
    createdBy: "demo-user-1",
    createdAt: "2026-03-22T09:15:00Z",
    updatedAt: "2026-11-18T11:45:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "b5",
    agencyId: "d3e00000-0000-4000-8000-000000000001",
    clientId: null,
    name: "Agency OS Labs",
    category: "B2B Services",
    website: "https://agencyos.io",
    description: "Internal innovation lab",
    logoUrl: "",
    status: "Active",
    isOrganizationBrand: true,
    brandWorkspaceId: null,
    metadata: {},
    createdBy: "demo-user-1",
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-11-01T12:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "b8",
    agencyId: "d3e00000-0000-4000-8000-000000000001",
    clientId: "c6",
    name: "Nordic Nest",
    category: "Real Estate",
    website: "https://nordicnest.se",
    description: "Scandinavian property development",
    logoUrl: "",
    status: "Archived",
    isOrganizationBrand: false,
    brandWorkspaceId: null,
    metadata: {},
    createdBy: "demo-user-1",
    createdAt: "2026-02-28T09:00:00Z",
    updatedAt: "2026-08-01T14:00:00Z",
    archivedAt: "2026-08-01T14:00:00Z",
    archivedBy: "demo-user-1",
  },
];

const makeWorkspace = (id: string, name = "Test"): Workspace => ({
  id,
  profile: { name, website: "", industry: "", email: "", contact: "", phone: "", size: "", country: "India", currency: "INR", timezone: "Asia/Kolkata", logo: "", budget: 0, allocations: [], preferences: {} },
  campaigns: [],
  agencies: [],
  reports: [],
  deliverables: [],
  approvals: [],
  meetings: [],
  documents: [],
  invoices: [],
  expenses: [],
  payments: [],
  messages: [],
  team: [],
  decisions: [],
  activity: [],
  notifications: [],
  insights: [],
  chats: [],
  plan: "pro",
  billingCycle: "Monthly",
  cancelled: false,
  onboarded: true,
});

describe("Brand Context Security - resolveBrand", () => {
  it("resolves valid workspace to correct brand via brandWorkspaceId", () => {
    const workspace = makeWorkspace("evolving-apes", "Evolving Apes");
    const brand = resolveBrand(workspace, demoBrands);

    expect(brand).not.toBeNull();
    expect(brand?.id).toBe("b1");
    expect(brand?.name).toBe("Evolving Apes");
    expect(brand?.brandWorkspaceId).toBe("evolving-apes");
  });

  it("returns null for unknown workspace ID", () => {
    const workspace = makeWorkspace("unknown-workspace", "Unknown");
    const brand = resolveBrand(workspace, demoBrands);

    expect(brand).toBeNull();
  });

  it("returns null when brand has different agencyId (cross-organization)", () => {
    const brandsWithDifferentAgency: Brand[] = [
      {
        ...demoBrands[0]!,
        agencyId: "different-agency-id",
      },
    ];
    const workspace = makeWorkspace("evolving-apes", "Evolving Apes");
    const brand = resolveBrand(workspace, brandsWithDifferentAgency);

    expect(brand).toBeNull();
  });

  it("returns archived brand but marks it as archived", () => {
    const brandsWithArchived: Brand[] = [
      {
        ...demoBrands[3]!,
        brandWorkspaceId: "nordic-nest",
      },
    ];
    const workspace = makeWorkspace("nordic-nest", "Nordic Nest");
    const brand = resolveBrand(workspace, brandsWithArchived);

    expect(brand).not.toBeNull();
    expect(brand?.id).toBe("b8");
    expect(brand?.status).toBe("Archived");
  });

  it("does NOT fall back to brand name matching", () => {
    // Workspace with name matching b2 but brandWorkspaceId not set
    const workspace = makeWorkspace("some-other-workspace", "Lumina Tech");
    const brand = resolveBrand(workspace, demoBrands);

    // Should NOT resolve to b2 via name matching
    expect(brand).toBeNull();
  });

  it("does NOT fall back to organization brand", () => {
    // Workspace with no matching brandWorkspaceId, but org brand exists
    const workspace = makeWorkspace("no-match-workspace", "No Match");
    const brand = resolveBrand(workspace, demoBrands);

    // Should NOT resolve to b5 (org brand)
    expect(brand).toBeNull();
  });

  it("does NOT fall back to first available brand", () => {
    // Workspace with no matching brandWorkspaceId
    const workspace = makeWorkspace("empty-workspace", "Empty");
    const brand = resolveBrand(workspace, demoBrands);

    // Should NOT resolve to first brand (b1)
    expect(brand).toBeNull();
  });

  it("does NOT resolve brand when brandWorkspaceId is null", () => {
    // b2 has brandWorkspaceId: null, should not match any workspace
    const workspace = makeWorkspace("some-id", "Lumina Tech");
    const brand = resolveBrand(workspace, demoBrands);

    expect(brand).toBeNull();
  });
});

describe("Brand Context Security - Organization Isolation", () => {
  it("rejects brand from different organization even with matching workspace", () => {
    const brandsCrossOrg: Brand[] = [
      {
        ...demoBrands[0]!,
        agencyId: "different-organization-id",
      },
    ];
    const workspace = makeWorkspace("evolving-apes", "Evolving Apes");
    const brand = resolveBrand(workspace, brandsCrossOrg);

    expect(brand).toBeNull();
  });

  it("accepts brand from correct organization with matching workspace", () => {
    const workspace = makeWorkspace("evolving-apes", "Evolving Apes");
    const brand = resolveBrand(workspace, demoBrands);

    expect(brand).not.toBeNull();
    expect(brand?.agencyId).toBe(EXPECTED_AGENCY_ID);
  });
});

describe("Brand Context Security - Archived Brand Handling", () => {
  it("resolves archived brand but caller must enforce read-only", () => {
    const brandsWithArchived: Brand[] = [
      {
        ...demoBrands[3]!,
        brandWorkspaceId: "nordic-nest",
      },
    ];
    const workspace = makeWorkspace("nordic-nest", "Nordic Nest");
    const brand = resolveBrand(workspace, brandsWithArchived);

    expect(brand).not.toBeNull();
    expect(brand?.id).toBe("b8");
    expect(brand?.status).toBe("Archived");
    expect(brand?.archivedAt).toBe("2026-08-01T14:00:00Z");
  });
});

describe("Brand Context Security - Cross-Workspace Isolation", () => {
  it("switching between two valid brands preserves isolation", () => {
    const workspace1 = makeWorkspace("evolving-apes", "Evolving Apes");
    const workspace2 = makeWorkspace("some-other-id", "Lumina Tech");

    // Add brandWorkspaceId to b2 for this test
    const brandsWithTwoValid: Brand[] = [
      demoBrands[0]!, // b1 with brandWorkspaceId: "evolving-apes"
      { ...demoBrands[1]!, brandWorkspaceId: "some-other-id" }, // b2 with brandWorkspaceId
    ];

    const brand1 = resolveBrand(workspace1, brandsWithTwoValid);
    const brand2 = resolveBrand(workspace2, brandsWithTwoValid);

    expect(brand1).not.toBeNull();
    expect(brand2).not.toBeNull();
    expect(brand1?.id).toBe("b1");
    expect(brand2?.id).toBe("b2");
    expect(brand1?.id).not.toBe(brand2?.id);
  });

  it("workspace without brandWorkspaceId gets no brand even if org brand exists", () => {
    const workspace = makeWorkspace("no-brand-workspace", "No Brand");
    const brand = resolveBrand(workspace, demoBrands);

    expect(brand).toBeNull();
    // Should NOT fall back to b5 (org brand)
  });
});