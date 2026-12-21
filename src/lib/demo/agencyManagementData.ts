// Agency Management types and demo data
// All records are fictional DEMO DATA for the Agency OS product demo.

export type AgencyStatus = "Active" | "Onboarding" | "Paused" | "Inactive" | "Archived";

export type AgencyType =
  | "Full Service"
  | "Performance Marketing"
  | "Creative"
  | "Media Buying"
  | "PR & Communications"
  | "SEO & Content"
  | "Social Media"
  | "Email & Retention"
  | "Specialist"
  | "Other";

export type AssignmentStatus = "Pending" | "Active" | "Paused" | "Completed" | "Terminated" | "Onboarding";

export type ServiceStatus = "Planned" | "Active" | "Paused" | "Completed" | "Cancelled";

export type ContractType =
  | "MSA"
  | "SOW"
  | "Retainer"
  | "Project"
  | "Amendment"
  | "Other";

export type ContractStatus =
  | "Draft"
  | "Under Review"
  | "Active"
  | "Expiring Soon"
  | "Expired"
  | "Renewed"
  | "Terminated";

export interface Agency {
  /** Legacy saved demo records may carry a retainer. New records do not invent one. */
  retainer?: number;
  id: string;
  organizationId: string;
  name: string;
  logoUrl: string;
  website: string;
  description: string;
  primaryContact: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  type: AgencyType;
  specialties: string[];
  servicesOffered: string[];
  industryExperience: string[];
  socialLinks: { platform: string; url: string }[];
  internalNotes: string;
  status: AgencyStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
  archivedBy: string | null;
}

export interface AgencyAssignment {
  id: string;
  organizationId: string;
  brandId: string;
  agencyId: string;
  assignmentName: string;
  assignedServices: string[];
  scopeOfWork: string;
  isPrimary: boolean;
  startDate: string;
  endDate: string | null;
  status: AssignmentStatus;
  internalOwner: string; // Team member ID
  externalContact: string; // Agency team member name
  notes: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface AgencyService {
  id: string;
  agencyId: string;
  brandId: string;
  assignmentId: string;
  serviceName: string;
  description: string;
  category: string;
  deliveryFrequency: string;
  scope: string;
  status: ServiceStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface AgencyContract {
  id: string;
  agencyId: string;
  brandId: string;
  assignmentId: string;
  title: string;
  reference: string;
  type: ContractType;
  startDate: string;
  endDate: string;
  renewalDate: string | null;
  noticePeriod: string; // e.g., "30 days", "60 days"
  status: ContractStatus;
  documentRef: string; // Reference to document in existing file infrastructure
  internalOwner: string;
  notes: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface AgencyMember {
  id: string;
  agencyId: string;
  organizationId: string;
  userId: string; // Reference to auth user
  name: string;
  email: string;
  role: "Agency Owner" | "Agency Admin" | "Agency Member" | "Agency Viewer";
  assignedBrands: string[]; // Brand IDs this member can access
  status: "Active" | "Invited" | "Suspended" | "Revoked";
  invitedAt: string;
  acceptedAt: string | null;
  revokedAt: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface AgencyPerformanceReview {
  id: string;
  agencyId: string;
  brandId: string;
  reviewPeriodStart: string;
  reviewPeriodEnd: string;
  totalActiveAssignments: number;
  deliverablesCompleted: number;
  deliverablesOverdue: number;
  onTimeDeliveryRate: number; // percentage
  campaignPerformanceScore: number; // 1-5
  budgetUtilization: number; // percentage
  qualityScore: number; // 1-5
  overallScore: number; // 1-5
  internalNotes: string;
  reviewedBy: string;
  reviewedAt: string;
  createdAt: string;
  updatedAt: string;
}

// Status badge helpers
export const AGENCY_STATUSES: AgencyStatus[] = ["Active", "Onboarding", "Paused", "Inactive", "Archived"];
export const AGENCY_TYPES: AgencyType[] = [
  "Full Service", "Performance Marketing", "Creative", "Media Buying",
  "PR & Communications", "SEO & Content", "Social Media",
  "Email & Retention", "Specialist", "Other"
];
export const ASSIGNMENT_STATUSES: AssignmentStatus[] = ["Pending", "Active", "Paused", "Completed", "Terminated", "Onboarding"];
export const SERVICE_STATUSES: ServiceStatus[] = ["Planned", "Active", "Paused", "Completed", "Cancelled"];
export const CONTRACT_TYPES: ContractType[] = ["MSA", "SOW", "Retainer", "Project", "Amendment", "Other"];
export const CONTRACT_STATUSES: ContractStatus[] = ["Draft", "Under Review", "Active", "Expiring Soon", "Expired", "Renewed", "Terminated"];
export const AGENCY_ROLES = ["Agency Owner", "Agency Admin", "Agency Member", "Agency Viewer"] as const;

export function getAgencyStatusColor(status: AgencyStatus): string {
  switch (status) {
    case "Active": return "bg-green-500";
    case "Onboarding": return "bg-blue-500";
    case "Paused": return "bg-yellow-500";
    case "Inactive": return "bg-gray-500";
    case "Archived": return "bg-gray-400";
    default: return "bg-gray-500";
  }
}

export function getAgencyStatusBadge(status: AgencyStatus): string {
  switch (status) {
    case "Active": return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
    case "Onboarding": return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400";
    case "Paused": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400";
    case "Inactive": return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
    case "Archived": return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
    default: return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
  }
}

export function getAssignmentStatusColor(status: AssignmentStatus): string {
  switch (status) {
    case "Pending": return "bg-blue-500";
    case "Active": return "bg-green-500";
    case "Paused": return "bg-yellow-500";
    case "Completed": return "bg-purple-500";
    case "Terminated": return "bg-red-500";
    case "Onboarding": return "bg-orange-500";
    default: return "bg-gray-500";
  }
}

export function getAssignmentStatusBadge(status: AssignmentStatus): string {
  switch (status) {
    case "Pending": return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400";
    case "Active": return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
    case "Paused": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400";
    case "Completed": return "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400";
    case "Terminated": return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400";
    case "Onboarding": return "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400";
    default: return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
  }
}

export function getContractStatusColor(status: ContractStatus): string {
  switch (status) {
    case "Draft": return "bg-gray-500";
    case "Under Review": return "bg-blue-500";
    case "Active": return "bg-green-500";
    case "Expiring Soon": return "bg-yellow-500";
    case "Expired": return "bg-red-500";
    case "Renewed": return "bg-purple-500";
    case "Terminated": return "bg-gray-400";
    default: return "bg-gray-500";
  }
}

export function getContractStatusBadge(status: ContractStatus): string {
  switch (status) {
    case "Draft": return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
    case "Under Review": return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400";
    case "Active": return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
    case "Expiring Soon": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400";
    case "Expired": return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400";
    case "Renewed": return "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400";
    case "Terminated": return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
    default: return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
  }
}

// Demo data
export const demoAgencies: Agency[] = [
  {
    id: "ag1",
    organizationId: "d3e00000-0000-4000-8000-000000000001",
    name: "Northwind Growth Co.",
    logoUrl: "",
    website: "https://northwind.agency",
    description: "Full-service growth marketing agency specializing in D2C brands. Data-driven approach to paid media, creative, and retention.",
    primaryContact: "Yakshith Shetty",
    contactEmail: "hello@northwind.agency",
    contactPhone: "+91 80 4567 8900",
    address: "3rd Floor, 12 Residency Road, Bengaluru 560025",
    type: "Full Service",
    specialties: ["Meta Ads", "Google Ads", "Creative Strategy", "Retention"],
    servicesOffered: ["Meta Ads", "Google Ads", "Creative", "Strategy", "Email Marketing", "CRO"],
    industryExperience: ["Consumer Goods", "Health & Wellness", "Fashion & Apparel", "Food & Beverage"],
    socialLinks: [
      { platform: "LinkedIn", url: "https://linkedin.com/company/northwind-growth" },
      { platform: "Twitter", url: "https://twitter.com/northwindgrowth" },
    ],
    internalNotes: "Primary agency for Evolving Apes. Strong performance on search. Creative testing needed for prospecting.",
    status: "Active",
    createdBy: "demo-user-1",
    createdAt: "2026-02-01T10:00:00Z",
    updatedAt: "2026-11-20T14:30:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "ag2",
    organizationId: "d3e00000-0000-4000-8000-000000000001",
    name: "Form & Field Studio",
    logoUrl: "",
    website: "https://formfield.example",
    description: "Creative production studio focused on brand storytelling, UGC content, and design systems for D2C brands.",
    primaryContact: "Zoya Khan",
    contactEmail: "hello@formfield.example",
    contactPhone: "+91 80 4567 8901",
    address: "2nd Floor, 45 Indiranagar, Bengaluru 560038",
    type: "Creative",
    specialties: ["UGC Video", "Brand Design", "Creative Strategy", "Production"],
    servicesOffered: ["Creative", "Production", "Brand Design", "Storyboarding"],
    industryExperience: ["Consumer Goods", "Fashion & Apparel", "Health & Wellness"],
    socialLinks: [
      { platform: "Instagram", url: "https://instagram.com/formfieldstudio" },
      { platform: "Behance", url: "https://behance.net/formfieldstudio" },
    ],
    internalNotes: "Creative partner for Evolving Apes. Delivers high-quality UGC concepts. Good communication.",
    status: "Active",
    createdBy: "demo-user-1",
    createdAt: "2026-08-01T10:00:00Z",
    updatedAt: "2026-11-18T11:45:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "ag3",
    organizationId: "d3e00000-0000-4000-8000-000000000001",
    name: "Orbit Retention",
    logoUrl: "",
    website: "https://orbit.example",
    description: "Email and lifecycle marketing specialist. Helps D2C brands maximize LTV through retention strategies.",
    primaryContact: "Aditi Rao",
    contactEmail: "aditi@orbit.example",
    contactPhone: "+91 80 4567 8902",
    address: "WeWork, MG Road, Bengaluru 560001",
    type: "Email & Retention",
    specialties: ["Email Marketing", "SMS", "Lifecycle Automation", "LTV Optimization"],
    servicesOffered: ["Email", "Retention", "SMS Marketing", "Automation"],
    industryExperience: ["Consumer Goods", "Food & Beverage", "Health & Wellness", "Supplements"],
    socialLinks: [
      { platform: "LinkedIn", url: "https://linkedin.com/company/orbit-retention" },
    ],
    internalNotes: "New agency for Lumina Tech retention program. Onboarding in progress.",
    status: "Onboarding",
    createdBy: "demo-user-1",
    createdAt: "2026-12-01T10:00:00Z",
    updatedAt: "2026-11-19T16:20:00Z",
    archivedAt: null,
    archivedBy: null,
  },
  {
    id: "ag4",
    organizationId: "d3e00000-0000-4000-8000-000000000001",
    name: "Elevate Digital",
    logoUrl: "",
    website: "https://elevate.example",
    description: "SEO and content marketing agency. Previous partner for Aora Spectrum.",
    primaryContact: "Karan Jain",
    contactEmail: "karan@elevate.example",
    contactPhone: "+91 80 4567 8903",
    address: "12th Floor, Cyber Towers, Hyderabad 500081",
    type: "SEO & Content",
    specialties: ["Technical SEO", "Content Strategy", "Link Building", "Programmatic SEO"],
    servicesOffered: ["SEO", "Content Marketing", "Technical Audit"],
    industryExperience: ["Technology", "B2B Services", "SaaS"],
    socialLinks: [],
    internalNotes: "Previous agency for Aora Spectrum. Contract ended Jan 2026. Good SEO results.",
    status: "Inactive",
    createdBy: "demo-user-1",
    createdAt: "2025-04-01T10:00:00Z",
    updatedAt: "2026-01-31T14:00:00Z",
    archivedAt: null,
    archivedBy: null,
  },
];

export const demoAgencyAssignments: AgencyAssignment[] = [
  {
    id: "asg1",
    organizationId: "d3e00000-0000-4000-8000-000000000001",
    brandId: "b1", // Evolving Apes
    agencyId: "ag1", // Northwind Growth Co.
    assignmentName: "Paid Media Lead",
    assignedServices: ["Meta Ads", "Google Ads", "Strategy"],
    scopeOfWork: "Lead paid media strategy and execution for Evolving Apes across Meta and Google platforms. Includes campaign management, budget pacing, and performance reporting.",
    isPrimary: true,
    startDate: "2026-02-01",
    endDate: "2027-01-31",
    status: "Active",
    internalOwner: "bt1", // Rohan Mehta
    externalContact: "Priya Nair",
    notes: "Primary paid media agency. Strong search performance. Prospecting creative refresh needed.",
    createdBy: "demo-user-1",
    createdAt: "2026-02-01T10:00:00Z",
    updatedAt: "2026-11-20T14:30:00Z",
  },
  {
    id: "asg2",
    organizationId: "d3e00000-0000-4000-8000-000000000001",
    brandId: "b1", // Evolving Apes
    agencyId: "ag2", // Form & Field Studio
    assignmentName: "Creative Production Partner",
    assignedServices: ["Creative", "Production", "UGC Video"],
    scopeOfWork: "Produce UGC video creatives and brand design assets for Evolving Apes campaigns. Deliver concepts, storyboards, and final production files.",
    isPrimary: false,
    startDate: "2026-08-01",
    endDate: "2027-07-31",
    status: "Active",
    internalOwner: "bt2", // Sana Kapoor
    externalContact: "Zoya Khan",
    notes: "Creative partner for prospecting and retargeting creatives. Good turnaround on UGC concepts.",
    createdBy: "demo-user-1",
    createdAt: "2026-08-01T10:00:00Z",
    updatedAt: "2026-11-18T11:45:00Z",
  },
  {
    id: "asg3",
    organizationId: "d3e00000-0000-4000-8000-000000000001",
    brandId: "b2", // Lumina Tech
    agencyId: "ag3", // Orbit Retention
    assignmentName: "Retention & Lifecycle Marketing",
    assignedServices: ["Email", "Retention", "SMS Marketing", "Automation"],
    scopeOfWork: "Design and execute email/SMS lifecycle programs for Lumina Tech. Includes welcome series, win-back, and retention automation.",
    isPrimary: true,
    startDate: "2026-12-01",
    endDate: "2027-11-30",
    status: "Onboarding",
    internalOwner: "bt3", // Nisha Rao
    externalContact: "Aditi Rao",
    notes: "New assignment. Onboarding kickoff scheduled. Need to migrate existing email templates.",
    createdBy: "demo-user-1",
    createdAt: "2026-11-15T10:00:00Z",
    updatedAt: "2026-11-19T16:20:00Z",
  },
  {
    id: "asg4",
    organizationId: "d3e00000-0000-4000-8000-000000000001",
    brandId: "b3", // Aura Wellness
    agencyId: "ag1", // Northwind Growth Co.
    assignmentName: "Launch Paid Media",
    assignedServices: ["Meta Ads", "Google Ads", "Creative Strategy"],
    scopeOfWork: "Launch paid media campaigns for Aura Wellness brand launch. Includes prospecting, retargeting, and brand search.",
    isPrimary: true,
    startDate: "2026-09-10",
    endDate: "2027-08-31",
    status: "Active",
    internalOwner: "bt1", // Rohan Mehta
    externalContact: "Neha Kulkarni",
    notes: "Brand in onboarding phase. Paid media launch planned for Q1 2027.",
    createdBy: "demo-user-2",
    createdAt: "2026-09-10T14:00:00Z",
    updatedAt: "2026-11-15T16:20:00Z",
  },
  {
    id: "asg5",
    organizationId: "d3e00000-0000-4000-8000-000000000001",
    brandId: "b4", // Heritage Foods
    agencyId: "ag1", // Northwind Growth Co.
    assignmentName: "Performance Marketing",
    assignedServices: ["Meta Ads", "Google Ads", "Strategy"],
    scopeOfWork: "Manage performance marketing for Heritage Foods across Meta and Google. Focus on ROAS optimization and new customer acquisition.",
    isPrimary: true,
    startDate: "2026-02-14",
    endDate: "2027-01-31",
    status: "Active",
    internalOwner: "bt2", // Sana Kapoor
    externalContact: "Neha Kulkarni",
    notes: "Steady performance. Exploring expansion to new channels.",
    createdBy: "demo-user-1",
    createdAt: "2026-02-14T11:30:00Z",
    updatedAt: "2026-11-10T09:00:00Z",
  },
  {
    id: "asg6",
    organizationId: "d3e00000-0000-4000-8000-000000000001",
    brandId: "b2", // Lumina Tech (clientId: c2)
    agencyId: "ag4", // Elevate Digital (Inactive)
    assignmentName: "SEO & Content Partner",
    assignedServices: ["SEO", "Content Marketing"],
    scopeOfWork: "Technical SEO audit, content strategy, and link building for Lumina Tech.",
    isPrimary: true,
    startDate: "2025-04-01",
    endDate: "2026-01-31",
    status: "Completed",
    internalOwner: "bt3", // Nisha Rao
    externalContact: "Karan Jain",
    notes: "Contract completed. Good SEO results achieved. Agency now inactive.",
    createdBy: "demo-user-1",
    createdAt: "2025-04-01T10:00:00Z",
    updatedAt: "2026-01-31T14:00:00Z",
  },
];

export const demoAgencyServices: AgencyService[] = [
  {
    id: "svc1",
    agencyId: "ag1",
    brandId: "b1",
    assignmentId: "asg1",
    serviceName: "Meta Ads Management",
    description: "Full Meta Ads management including campaign setup, optimization, and reporting.",
    category: "Paid Media",
    deliveryFrequency: "Ongoing",
    scope: "Prospecting, retargeting, and Advantage+ campaigns across Meta platforms.",
    status: "Active",
    createdBy: "demo-user-1",
    createdAt: "2026-02-01T10:00:00Z",
    updatedAt: "2026-11-20T14:30:00Z",
  },
  {
    id: "svc2",
    agencyId: "ag1",
    brandId: "b1",
    assignmentId: "asg1",
    serviceName: "Google Ads Management",
    description: "Search, Shopping, and Performance Max campaign management.",
    category: "Paid Media",
    deliveryFrequency: "Ongoing",
    scope: "Brand search, generic search, and PMax campaigns.",
    status: "Active",
    createdBy: "demo-user-1",
    createdAt: "2026-02-01T10:00:00Z",
    updatedAt: "2026-11-20T14:30:00Z",
  },
  {
    id: "svc3",
    agencyId: "ag2",
    brandId: "b1",
    assignmentId: "asg2",
    serviceName: "UGC Video Production",
    description: "Concept, storyboard, and produce UGC-style video creatives.",
    category: "Creative",
    deliveryFrequency: "Monthly batch",
    scope: "3-5 UGC concepts per month with 2 revisions included.",
    status: "Active",
    createdBy: "demo-user-1",
    createdAt: "2026-08-01T10:00:00Z",
    updatedAt: "2026-11-18T11:45:00Z",
  },
  {
    id: "svc4",
    agencyId: "ag3",
    brandId: "b2",
    assignmentId: "asg3",
    serviceName: "Email Lifecycle Automation",
    description: "Design and build automated email flows for onboarding, retention, and win-back.",
    category: "Retention",
    deliveryFrequency: "Project-based",
    scope: "Welcome series, abandoned cart, post-purchase, and win-back flows.",
    status: "Planned",
    createdBy: "demo-user-1",
    createdAt: "2026-11-15T10:00:00Z",
    updatedAt: "2026-11-19T16:20:00Z",
  },
  {
    id: "svc5",
    agencyId: "ag1",
    brandId: "b4",
    assignmentId: "asg5",
    serviceName: "Performance Marketing Strategy",
    description: "Quarterly strategy reviews and budget allocation recommendations.",
    category: "Strategy",
    deliveryFrequency: "Quarterly",
    scope: "Channel mix optimization, budget pacing, and growth planning.",
    status: "Active",
    createdBy: "demo-user-1",
    createdAt: "2026-02-14T11:30:00Z",
    updatedAt: "2026-11-10T09:00:00Z",
  },
];

export const demoAgencyContracts: AgencyContract[] = [
  {
    id: "ctr1",
    agencyId: "ag1",
    brandId: "b1",
    assignmentId: "asg1",
    title: "Northwind Growth Co. - MSA",
    reference: "NW-MSA-2026-001",
    type: "MSA",
    startDate: "2026-02-01",
    endDate: "2027-01-31",
    renewalDate: "2026-12-01",
    noticePeriod: "60 days",
    status: "Active",
    documentRef: "Northwind_MSA.pdf",
    internalOwner: "bt1",
    notes: "Master services agreement covering all paid media services. Auto-renews unless terminated.",
    createdBy: "demo-user-1",
    createdAt: "2026-02-01T10:00:00Z",
    updatedAt: "2026-11-20T14:30:00Z",
  },
  {
    id: "ctr2",
    agencyId: "ag1",
    brandId: "b1",
    assignmentId: "asg1",
    title: "Northwind Growth Co. - SOW 2026",
    reference: "NW-SOW-2026-001",
    type: "SOW",
    startDate: "2026-02-01",
    endDate: "2027-01-31",
    renewalDate: "2026-12-01",
    noticePeriod: "60 days",
    status: "Active",
    documentRef: "Northwind_SOW_2026.pdf",
    internalOwner: "bt1",
    notes: "Statement of work for 2026 paid media services. Retainer ₹1,00,000/month.",
    createdBy: "demo-user-1",
    createdAt: "2026-02-01T10:00:00Z",
    updatedAt: "2026-11-20T14:30:00Z",
  },
  {
    id: "ctr3",
    agencyId: "ag2",
    brandId: "b1",
    assignmentId: "asg2",
    title: "Form & Field Studio - Creative Retainer",
    reference: "FF-RET-2026-001",
    type: "Retainer",
    startDate: "2026-08-01",
    endDate: "2027-07-31",
    renewalDate: "2027-06-01",
    noticePeriod: "30 days",
    status: "Active",
    documentRef: "FormField_Retainer.pdf",
    internalOwner: "bt2",
    notes: "Creative retainer for UGC production. ₹20,000/month for 3-5 concepts.",
    createdBy: "demo-user-1",
    createdAt: "2026-08-01T10:00:00Z",
    updatedAt: "2026-11-18T11:45:00Z",
  },
  {
    id: "ctr4",
    agencyId: "ag3",
    brandId: "b2",
    assignmentId: "asg3",
    title: "Orbit Retention - Lifecycle SOW",
    reference: "ORB-SOW-2026-001",
    type: "SOW",
    startDate: "2026-12-01",
    endDate: "2027-11-30",
    renewalDate: "2027-10-01",
    noticePeriod: "60 days",
    status: "Draft",
    documentRef: "Orbit_SOW_Draft.pdf",
    internalOwner: "bt3",
    notes: "SOW for email lifecycle program. Under legal review.",
    createdBy: "demo-user-1",
    createdAt: "2026-11-15T10:00:00Z",
    updatedAt: "2026-11-19T16:20:00Z",
  },
  {
    id: "ctr5",
    agencyId: "ag1",
    brandId: "b4",
    assignmentId: "asg5",
    title: "Northwind Growth Co. - Heritage Foods MSA",
    reference: "NW-MSA-2026-002",
    type: "MSA",
    startDate: "2026-02-14",
    endDate: "2027-01-31",
    renewalDate: "2026-12-14",
    noticePeriod: "60 days",
    status: "Active",
    documentRef: "Northwind_Heritage_MSA.pdf",
    internalOwner: "bt2",
    notes: "MSA for Heritage Foods performance marketing. Retainer ₹80,000/month.",
    createdBy: "demo-user-1",
    createdAt: "2026-02-14T11:30:00Z",
    updatedAt: "2026-11-10T09:00:00Z",
  },
  {
    id: "ctr6",
    agencyId: "ag4",
    brandId: "b2",
    assignmentId: "asg6",
    title: "Elevate Digital - SEO Retainer",
    reference: "ELV-RET-2025-001",
    type: "Retainer",
    startDate: "2025-04-01",
    endDate: "2026-01-31",
    renewalDate: null,
    noticePeriod: "30 days",
    status: "Expired",
    documentRef: "Elevate_Retainer.pdf",
    internalOwner: "bt3",
    notes: "Contract expired. Agency relationship completed.",
    createdBy: "demo-user-1",
    createdAt: "2025-04-01T10:00:00Z",
    updatedAt: "2026-01-31T14:00:00Z",
  },
];

export const demoAgencyMembers: AgencyMember[] = [
  {
    id: "am1",
    agencyId: "ag1",
    organizationId: "d3e00000-0000-4000-8000-000000000001",
    userId: "ext-ag1-1",
    name: "Yakshith Shetty",
    email: "yakshith@northwind.agency",
    role: "Agency Owner",
    assignedBrands: ["b1", "b4", "b3"],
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
    assignedBrands: ["b1", "b3", "b4"],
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
    id: "am5",
    agencyId: "ag2",
    organizationId: "d3e00000-0000-4000-8000-000000000001",
    userId: "ext-ag2-2",
    name: "Dev Shah",
    email: "dev@formfield.example",
    role: "Agency Member",
    assignedBrands: ["b1"],
    status: "Active",
    invitedAt: "2026-08-15T10:00:00Z",
    acceptedAt: "2026-08-15T10:00:00Z",
    revokedAt: null,
    createdBy: "demo-user-1",
    createdAt: "2026-08-15T10:00:00Z",
    updatedAt: "2026-11-18T11:45:00Z",
  },
  {
    id: "am6",
    agencyId: "ag3",
    organizationId: "d3e00000-0000-4000-8000-000000000001",
    userId: "ext-ag3-1",
    name: "Aditi Rao",
    email: "aditi@orbit.example",
    role: "Agency Owner",
    assignedBrands: ["b2"],
    status: "Invited",
    invitedAt: "2026-11-15T10:00:00Z",
    acceptedAt: null,
    revokedAt: null,
    createdBy: "demo-user-1",
    createdAt: "2026-11-15T10:00:00Z",
    updatedAt: "2026-11-19T16:20:00Z",
  },
];

export const demoAgencyPerformanceReviews: AgencyPerformanceReview[] = [
  {
    id: "perf1",
    agencyId: "ag1",
    brandId: "b1",
    reviewPeriodStart: "2026-08-01",
    reviewPeriodEnd: "2026-10-31",
    totalActiveAssignments: 2,
    deliverablesCompleted: 12,
    deliverablesOverdue: 1,
    onTimeDeliveryRate: 92,
    campaignPerformanceScore: 4,
    budgetUtilization: 88,
    qualityScore: 4,
    overallScore: 4,
    internalNotes: "Strong search performance (ROAS 2.50x). Prospecting needs creative refresh. Good communication and proactive reporting.",
    reviewedBy: "bt1",
    reviewedAt: "2026-11-05T10:00:00Z",
    createdAt: "2026-11-05T10:00:00Z",
    updatedAt: "2026-11-05T10:00:00Z",
  },
  {
    id: "perf2",
    agencyId: "ag2",
    brandId: "b1",
    reviewPeriodStart: "2026-08-01",
    reviewPeriodEnd: "2026-10-31",
    totalActiveAssignments: 1,
    deliverablesCompleted: 8,
    deliverablesOverdue: 0,
    onTimeDeliveryRate: 100,
    campaignPerformanceScore: 4,
    budgetUtilization: 75,
    qualityScore: 5,
    overallScore: 4,
    internalNotes: "Excellent creative quality. UGC concepts well-received. On-time delivery. Good collaboration on claims review.",
    reviewedBy: "bt2",
    reviewedAt: "2026-11-05T10:00:00Z",
    createdAt: "2026-11-05T10:00:00Z",
    updatedAt: "2026-11-05T10:00:00Z",
  },
  {
    id: "perf3",
    agencyId: "ag1",
    brandId: "b4",
    reviewPeriodStart: "2026-08-01",
    reviewPeriodEnd: "2026-10-31",
    totalActiveAssignments: 1,
    deliverablesCompleted: 6,
    deliverablesOverdue: 0,
    onTimeDeliveryRate: 100,
    campaignPerformanceScore: 3,
    budgetUtilization: 95,
    qualityScore: 4,
    overallScore: 4,
    internalNotes: "Steady performance on Heritage Foods. Budget utilization high. Exploring new channel expansion.",
    reviewedBy: "bt2",
    reviewedAt: "2026-11-05T10:00:00Z",
    createdAt: "2026-11-05T10:00:00Z",
    updatedAt: "2026-11-05T10:00:00Z",
  },
  {
    id: "perf4",
    agencyId: "ag4",
    brandId: "b2",
    reviewPeriodStart: "2025-10-01",
    reviewPeriodEnd: "2026-01-31",
    totalActiveAssignments: 1,
    deliverablesCompleted: 15,
    deliverablesOverdue: 0,
    onTimeDeliveryRate: 100,
    campaignPerformanceScore: 5,
    budgetUtilization: 80,
    qualityScore: 5,
    overallScore: 5,
    internalNotes: "Exceptional SEO results. Technical audit identified critical issues. Content strategy delivered measurable traffic growth. Contract completed successfully.",
    reviewedBy: "bt3",
    reviewedAt: "2026-02-01T10:00:00Z",
    createdAt: "2026-02-01T10:00:00Z",
    updatedAt: "2026-02-01T10:00:00Z",
  },
];