// Brand OS Foundation - Brand entity types and demo data
// All records are fictional DEMO DATA for the Agency OS product demo.

export type BrandStatus = "Active" | "Onboarding" | "Paused" | "Archived";

export interface Brand {
  id: string;
  agencyId: string;
  clientId: string | null;
  name: string;
  category: string;
  website: string;
  description: string;
  logoUrl: string;
  status: BrandStatus;
  isOrganizationBrand: boolean;
  brandWorkspaceId: string | null;
  metadata: Record<string, unknown>;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
  archivedBy: string | null;
}

export const BRAND_STATUSES: BrandStatus[] = ["Active", "Onboarding", "Paused", "Archived"];

export const BRAND_CATEGORIES = [
  "Technology",
  "Fashion & Apparel",
  "Food & Beverage",
  "Health & Wellness",
  "Financial Services",
  "Automotive",
  "Real Estate",
  "Education",
  "Entertainment & Media",
  "Consumer Goods",
  "B2B Services",
  "Travel & Hospitality",
  "Non-Profit",
  "Other",
] as const;

export function getBrandStatusColor(status: BrandStatus): string {
  switch (status) {
    case "Active":
      return "bg-green-500";
    case "Onboarding":
      return "bg-blue-500";
    case "Paused":
      return "bg-yellow-500";
    case "Archived":
      return "bg-gray-500";
    default:
      return "bg-gray-500";
  }
}

export function getBrandStatusBadge(status: BrandStatus): string {
  switch (status) {
    case "Active":
      return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
    case "Onboarding":
      return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400";
    case "Paused":
      return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400";
    case "Archived":
      return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
    default:
      return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
  }
}

// Demo brand data
export const demoBrands: Brand[] = [
  {
    id: "b1",
    agencyId: "d3e00000-0000-4000-8000-000000000001",
    clientId: "c1",
    name: "Evolving Apes",
    category: "Consumer Goods",
    website: "https://evolvingapes.com",
    description: "Sustainable lifestyle brand offering eco-friendly apparel and accessories. Focus on organic materials and ethical manufacturing.",
    logoUrl: "",
    status: "Active",
    isOrganizationBrand: false,
    brandWorkspaceId: "evolving-apes",
    metadata: {
      colors: ["#2D5A3D", "#E8DCC8", "#1A3C2E"],
      tagline: "Wear the Change",
      founded: 2020,
    },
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
    description: "AI-powered productivity software for creative teams. Streamlining workflows with intelligent automation.",
    logoUrl: "",
    status: "Active",
    isOrganizationBrand: false,
    brandWorkspaceId: null,
    metadata: {
      colors: ["#6366F1", "#F8FAFC", "#1E1E2E"],
      tagline: "Illuminate Your Workflow",
      founded: 2021,
    },
    createdBy: "demo-user-1",
    createdAt: "2026-03-22T09:15:00Z",
    updatedAt: "2026-11-18T11:45:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "b3",
    agencyId: "d3e00000-0000-4000-8000-000000000001",
    clientId: "c3",
    name: "Aura Wellness",
    category: "Health & Wellness",
    website: "https://aurawellness.in",
    description: "Holistic wellness brand offering supplements, mindfulness apps, and retreat experiences.",
    logoUrl: "",
    status: "Onboarding",
    isOrganizationBrand: false,
    brandWorkspaceId: null,
    metadata: {
      colors: ["#0EA5E9", "#F0F9FF", "#0C4A6E"],
      tagline: "Find Your Balance",
      founded: 2023,
    },
    createdBy: "demo-user-2",
    createdAt: "2026-09-10T14:00:00Z",
    updatedAt: "2026-11-15T16:20:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "b4",
    agencyId: "d3e00000-0000-4000-8000-000000000001",
    clientId: "c4",
    name: "Heritage Foods",
    category: "Food & Beverage",
    website: "https://heritagefoods.co",
    description: "Artisanal food products celebrating regional Indian culinary traditions with modern packaging.",
    logoUrl: "",
    status: "Active",
    isOrganizationBrand: false,
    brandWorkspaceId: null,
    metadata: {
      colors: ["#EA580C", "#FFF7ED", "#9A3412"],
      tagline: "Taste the Tradition",
      founded: 2018,
    },
    createdBy: "demo-user-1",
    createdAt: "2026-02-14T11:30:00Z",
    updatedAt: "2026-11-10T09:00:00Z",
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
    description: "Internal innovation lab showcasing agency capabilities and experimental marketing approaches.",
    logoUrl: "",
    status: "Active",
    isOrganizationBrand: true,
    brandWorkspaceId: null,
    metadata: {
      colors: ["#7C3AED", "#F5F3FF", "#4C1D95"],
      tagline: "Build What's Next",
      founded: 2024,
    },
    createdBy: "demo-user-1",
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-11-01T12:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "b6",
    agencyId: "d3e00000-0000-4000-8000-000000000001",
    clientId: "c5",
    name: "Velvet & Vine",
    category: "Travel & Hospitality",
    website: "https://velvetandvine.com",
    description: "Boutique hotel chain blending luxury accommodation with local cultural experiences.",
    logoUrl: "",
    status: "Paused",
    isOrganizationBrand: false,
    brandWorkspaceId: null,
    metadata: {
      colors: ["#92400E", "#FEF3C7", "#78350F"],
      tagline: "Stay Curious",
      founded: 2019,
    },
    createdBy: "demo-user-2",
    createdAt: "2026-04-05T10:00:00Z",
    updatedAt: "2026-10-15T15:30:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "b7",
    agencyId: "d3e00000-0000-4000-8000-000000000001",
    clientId: "c1",
    name: "Evolving Apes Kids",
    category: "Consumer Goods",
    website: "https://evolvingapes.com/kids",
    description: "Children's line from Evolving Apes - organic cotton clothing and sustainable toys.",
    logoUrl: "",
    status: "Active",
    isOrganizationBrand: false,
    brandWorkspaceId: null,
    metadata: {
      colors: ["#2D5A3D", "#E8DCC8", "#1A3C2E"],
      tagline: "Little Steps, Big Impact",
      founded: 2022,
      parentBrandId: "b1",
    },
    createdBy: "demo-user-1",
    createdAt: "2026-06-20T13:00:00Z",
    updatedAt: "2026-11-12T10:00:00Z",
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
    description: "Scandinavian-inspired property development focusing on sustainable architecture and community living.",
    logoUrl: "",
    status: "Archived",
    isOrganizationBrand: false,
    brandWorkspaceId: null,
    metadata: {
      colors: ["#1F2937", "#F9FAFB", "#374151"],
      tagline: "Live Simply",
      founded: 2017,
    },
    createdBy: "demo-user-1",
    createdAt: "2026-02-28T09:00:00Z",
    updatedAt: "2026-08-01T14:00:00Z",
    archivedAt: "2026-08-01T14:00:00Z",
    archivedBy: "demo-user-1",
  },
];