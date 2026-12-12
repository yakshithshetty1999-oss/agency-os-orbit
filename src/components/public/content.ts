import {
  BarChart3,
  Briefcase,
  Building2,
  CheckSquare,
  Layers,
  LineChart,
  Monitor,
  Tag,
  TrendingUp,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";

export type PublicModule = {
  id: string;
  name: string;
  menuDescription: string;
  description: string;
  icon: LucideIcon;
};

export const PUBLIC_MODULES: readonly PublicModule[] = [
  {
    id: "agency-os",
    name: "Agency OS",
    menuDescription: "Manage clients, projects and operations",
    description: "Organise agency operations, clients, projects and business activities.",
    icon: Layers,
  },
  {
    id: "brand-os",
    name: "Brand OS",
    menuDescription: "Organise brand marketing and campaigns",
    description: "Manage brand operations, marketing activities and collaboration.",
    icon: Tag,
  },
  {
    id: "marketing-intelligence",
    name: "Marketing Intelligence",
    menuDescription: "Insights, audits and performance analysis",
    description: "Access marketing insights, audits and growth opportunities where implemented.",
    icon: BarChart3,
  },
  {
    id: "performance-reporting",
    name: "Performance & Reporting",
    menuDescription: "Track performance and marketing metrics",
    description: "Track marketing performance and review available results and reports.",
    icon: TrendingUp,
  },
  {
    id: "tasks-workflow",
    name: "Tasks & Workflow Management",
    menuDescription: "Tasks, milestones and work tracking",
    description: "Create, assign and track tasks, deadlines, priorities and project progress.",
    icon: CheckSquare,
  },
  {
    id: "team-workspace",
    name: "Team Workspace",
    menuDescription: "Manage team, roles and collaboration",
    description: "Manage team members, membership, roles, permissions and collaboration.",
    icon: Users,
  },
];

export const OPERATING_FLOW = [
  { name: "Plan", description: "Set priorities and organise the work ahead." },
  { name: "Manage", description: "Bring clients, brands, projects and teams together." },
  { name: "Execute", description: "Coordinate tasks, deadlines and marketing activity." },
  { name: "Measure", description: "Review available performance and reports." },
  { name: "Optimise", description: "Use available insights to identify the next opportunity." },
] as const;

export type PublicAudience = {
  name: string;
  icon: LucideIcon;
};

export const PRODUCT_AUDIENCES: readonly PublicAudience[] = [
  { name: "Marketing and growth agencies", icon: Briefcase },
  { name: "Performance marketing teams", icon: LineChart },
  { name: "In-house marketing teams", icon: Building2 },
  { name: "Freelancers and consultants", icon: User },
  { name: "Multi-brand businesses", icon: Layers },
];

export const ABOUT_AUDIENCES: readonly PublicAudience[] = [
  { name: "Agencies", icon: Briefcase },
  { name: "Marketing teams", icon: Monitor },
  { name: "Performance marketers", icon: LineChart },
  { name: "Freelancers and consultants", icon: User },
  { name: "Multi-brand businesses", icon: Layers },
];
