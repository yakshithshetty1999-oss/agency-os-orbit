// All records are fictional DEMO DATA for the Agency OS product demo.
export type ClientStatus = "Active" | "Onboarding" | "Paused" | "Churn risk";
export interface Client {
  id: string; name: string; industry: string; status: ClientStatus; manager: string;
  services: string[]; retainer: number; adBudget: number; spend: number; revenue: number;
  purchases: number; impressions: number; clicks: number; contractStart: string; contractEnd: string;
  website: string; city: string; color: string;
  contacts: { name: string; role: string; email: string; phone: string }[];
  costs: { employee: number; software: number; other: number };
  notes: string[];
}
export interface Employee { id: string; name: string; role: Role; email: string; clients: string[]; capacity: number; score: number; monthlyCost: number }
export type Role = "Agency Owner" | "Admin" | "Marketing Manager" | "Performance Marketer" | "Creative Strategist" | "Account Manager" | "Finance Manager";
/** Admin is retired from active role options; existing records keep their value. */
export const ROLES: Role[] = ["Agency Owner", "Marketing Manager", "Performance Marketer", "Creative Strategist", "Account Manager", "Finance Manager"];
export type TaskStatus = "Not Started" | "In Progress" | "Review" | "Completed";
export const TASK_STATUSES: TaskStatus[] = ["Not Started", "In Progress", "Review", "Completed"];
export type Priority = "Low" | "Medium" | "High" | "Urgent";
export interface Task { id: string; title: string; clientId: string; assignee: string; status: TaskStatus; priority: Priority; due: string; recurring?: "Weekly" | "Monthly"; project: string }
export interface Campaign { id: string; clientId: string; name: string; objective: string; status: "Active" | "Paused" | "Learning" | "Completed"; platform: "Meta" | "Google"; budget: number; spend: number; impressions: number; clicks: number; atc: number; checkout: number; purchases: number; revenue: number }
export interface AdSet { id: string; campaignId: string; name: string; audience: string; spend: number; impressions: number; clicks: number; purchases: number; revenue: number }
export interface Ad { id: string; adSetId: string; name: string; format: "Video" | "Static" | "Carousel" | "UGC"; hook: string; spend: number; impressions: number; clicks: number; purchases: number; revenue: number; hue: number }
export type ApprovalStatus = "Pending" | "Approved" | "Rejected" | "Changes requested";
export interface Approval { id: string; clientId: string; type: "Campaign" | "Creative" | "Budget" | "Strategy" | "Report"; title: string; requestedBy: string; submitted: string; deadline: string; description: string; attachment: string; status: ApprovalStatus; comments: { by: string; text: string; at: string }[] }
export type InvoiceStatus = "Draft" | "Sent" | "Paid" | "Overdue" | "Cancelled";
export interface Invoice { id: string; number: string; clientId: string; amount: number; issued: string; due: string; status: InvoiceStatus; description: string }
export interface Alert { id: string; category: "Performance" | "Client" | "Payment" | "Campaign" | "Approval" | "Task" | "Contract"; title: string; detail: string; at: string; read: boolean; severity: "critical" | "warning" | "info"; resolved?: boolean }
export interface Meeting { id: string; title: string; clientId?: string; type: "Client" | "Internal"; date: string; time: string; participants: string[]; notes: string; followUps: string[] }
export interface Report { id: string; clientId: string; type: "Weekly performance" | "Monthly performance" | "Campaign" | "Client growth" | "Marketing audit"; period: string; created: string; status: "Draft" | "Ready" | "Shared"; comments: { by: string; text: string }[] }
export interface Message { id: string; clientId: string; channel: "Email" | "WhatsApp" | "Meeting note" | "Portal"; from: string; text: string; at: string; status: "Awaiting reply" | "Replied" | "Follow-up" | "Closed" }
export interface Automation { id: string; name: string; trigger: string; condition: string; action: string; active: boolean; runs: number; lastRun: string }
export interface Integration { id: string; name: string; category: string; description: string; status: "Connected (demo)" | "Not connected" | "Needs attention"; mark: string }
export interface Doc { id: string; clientId: string; name: string; kind: string; size: string; date: string; shared: boolean }

export const TODAY = "2026-11-21";

const c = (o: Client) => o;
export const clients: Client[] = [
  c({ id: "evolving-apes", name: "Evolving Apes", industry: "Streetwear D2C", status: "Active", manager: "Priya Nair", services: ["Meta Ads", "Creative", "CRO"], retainer: 120000, adBudget: 500000, spend: 400000, revenue: 750000, purchases: 312, impressions: 3820000, clicks: 45840, contractStart: "2026-02-01", contractEnd: "2027-01-31", website: "evolvingapes.in", city: "Bengaluru", color: "oklch(0.55 0.13 40)",
    contacts: [{ name: "Rohan Mehta", role: "Founder", email: "rohan@evolvingapes.in", phone: "+91 98450 11223" }, { name: "Sana Kapoor", role: "Brand Lead", email: "sana@evolvingapes.in", phone: "+91 99001 44321" }],
    costs: { employee: 62000, software: 8000, other: 8000 }, notes: ["Founder prefers WhatsApp updates before 10am.", "ROAS below 2.2x target for 3 weeks — creative refresh planned."] }),
  c({ id: "aora-spectrum", name: "Aora Spectrum", industry: "Skincare", status: "Active", manager: "Arjun Rao", services: ["Meta Ads", "Google Ads", "Reporting"], retainer: 85000, adBudget: 320000, spend: 280000, revenue: 812000, purchases: 580, impressions: 2410000, clicks: 31330, contractStart: "2025-11-15", contractEnd: "2026-12-14", website: "aoraspectrum.com", city: "Mumbai", color: "oklch(0.55 0.12 300)",
    contacts: [{ name: "Meera Iyer", role: "CMO", email: "meera@aoraspectrum.com", phone: "+91 98200 55667" }],
    costs: { employee: 38000, software: 6000, other: 4000 }, notes: ["Contract renewal due 14 Dec — prepare QBR deck.", "Strong on Google Shopping; test Advantage+ on Meta."] }),
  c({ id: "roz-health", name: "ROZ Health", industry: "Nutrition & Supplements", status: "Active", manager: "Priya Nair", services: ["Meta Ads", "Google Ads", "Creative", "Email"], retainer: 150000, adBudget: 700000, spend: 650000, revenue: 1950000, purchases: 1625, impressions: 5900000, clicks: 70800, contractStart: "2025-06-01", contractEnd: "2027-05-31", website: "rozhealth.in", city: "Gurugram", color: "oklch(0.55 0.12 150)",
    contacts: [{ name: "Kabir Sethi", role: "CEO", email: "kabir@rozhealth.in", phone: "+91 98110 90876" }, { name: "Ananya Das", role: "Growth Manager", email: "ananya@rozhealth.in", phone: "+91 97170 22109" }],
    costs: { employee: 71000, software: 9000, other: 6000 }, notes: ["Largest account. Weekly sync on Mondays 11am.", "Considering expansion to quick-commerce ads."] }),
  c({ id: "gut-odos", name: "The Gut Odos", industry: "Gut-health foods", status: "Churn risk", manager: "Arjun Rao", services: ["Meta Ads", "Reporting"], retainer: 65000, adBudget: 200000, spend: 160000, revenue: 368000, purchases: 410, impressions: 1650000, clicks: 16500, contractStart: "2026-04-01", contractEnd: "2026-12-31", website: "thegutodos.com", city: "Pune", color: "oklch(0.6 0.13 85)",
    contacts: [{ name: "Ishita Bose", role: "Co-founder", email: "ishita@thegutodos.com", phone: "+91 98220 33445" }],
    costs: { employee: 41000, software: 5000, other: 3000 }, notes: ["Unhappy with CPA trend; escalate to founder call.", "Invoice INV-2026-0142 overdue 12 days."] }),
  c({ id: "kaveri-naturals", name: "Kaveri Naturals", industry: "Ayurvedic personal care", status: "Onboarding", manager: "Neha Kulkarni", services: ["Meta Ads", "Audit"], retainer: 55000, adBudget: 150000, spend: 90000, revenue: 207000, purchases: 230, impressions: 980000, clicks: 10780, contractStart: "2026-11-01", contractEnd: "2027-10-31", website: "kaverinaturals.in", city: "Chennai", color: "oklch(0.55 0.1 200)",
    contacts: [{ name: "Lakshmi Raman", role: "Founder", email: "lakshmi@kaverinaturals.in", phone: "+91 94440 12345" }],
    costs: { employee: 24000, software: 4000, other: 2000 }, notes: ["Pixel + CAPI setup pending from client dev team."] }),
];

export const employees: Employee[] = [
  { id: "e1", name: "Yakshith Shetty", role: "Agency Owner", email: "yakshith@northwind.agency", clients: ["evolving-apes", "aora-spectrum", "roz-health", "gut-odos", "kaveri-naturals"], capacity: 55, score: 94, monthlyCost: 0 },
  { id: "e2", name: "Priya Nair", role: "Marketing Manager", email: "priya@northwind.agency", clients: ["evolving-apes", "roz-health"], capacity: 88, score: 91, monthlyCost: 140000 },
  { id: "e3", name: "Arjun Rao", role: "Account Manager", email: "arjun@northwind.agency", clients: ["aora-spectrum", "gut-odos"], capacity: 76, score: 84, monthlyCost: 95000 },
  { id: "e4", name: "Neha Kulkarni", role: "Performance Marketer", email: "neha@northwind.agency", clients: ["roz-health", "kaveri-naturals", "evolving-apes"], capacity: 92, score: 89, monthlyCost: 110000 },
  { id: "e5", name: "Rahul Verma", role: "Performance Marketer", email: "rahul@northwind.agency", clients: ["aora-spectrum", "gut-odos"], capacity: 64, score: 80, monthlyCost: 90000 },
  { id: "e6", name: "Zoya Khan", role: "Creative Strategist", email: "zoya@northwind.agency", clients: ["evolving-apes", "aora-spectrum", "roz-health"], capacity: 81, score: 93, monthlyCost: 100000 },
  { id: "e7", name: "Karthik Iyer", role: "Finance Manager", email: "karthik@northwind.agency", clients: [], capacity: 45, score: 88, monthlyCost: 85000 },
  { id: "e8", name: "Divya Menon", role: "Admin", email: "divya@northwind.agency", clients: ["kaveri-naturals"], capacity: 50, score: 86, monthlyCost: 60000 },
];

export const tasks: Task[] = [
  { id: "t1", title: "Meta Ads account audit", clientId: "kaveri-naturals", assignee: "Neha Kulkarni", status: "In Progress", priority: "High", due: "2026-11-23", project: "Onboarding" },
  { id: "t2", title: "Creative research — winter drop", clientId: "evolving-apes", assignee: "Zoya Khan", status: "In Progress", priority: "High", due: "2026-11-24", project: "Q4 Creative Refresh" },
  { id: "t3", title: "Campaign launch — Black Friday", clientId: "roz-health", assignee: "Neha Kulkarni", status: "Review", priority: "Urgent", due: "2026-11-25", project: "BFCM 2026" },
  { id: "t4", title: "Weekly performance report", clientId: "aora-spectrum", assignee: "Arjun Rao", status: "Not Started", priority: "Medium", due: "2026-11-24", recurring: "Weekly", project: "Reporting" },
  { id: "t5", title: "Landing page review", clientId: "gut-odos", assignee: "Rahul Verma", status: "Not Started", priority: "High", due: "2026-11-19", project: "CRO Sprint" },
  { id: "t6", title: "Client meeting — QBR prep", clientId: "aora-spectrum", assignee: "Arjun Rao", status: "In Progress", priority: "Medium", due: "2026-11-27", project: "Renewal" },
  { id: "t7", title: "Retargeting campaign setup", clientId: "evolving-apes", assignee: "Neha Kulkarni", status: "Not Started", priority: "High", due: "2026-11-20", project: "Q4 Creative Refresh" },
  { id: "t8", title: "UGC script batch #4", clientId: "roz-health", assignee: "Zoya Khan", status: "Completed", priority: "Medium", due: "2026-11-18", project: "BFCM 2026" },
  { id: "t9", title: "Monthly performance report", clientId: "roz-health", assignee: "Priya Nair", status: "Not Started", priority: "Medium", due: "2026-12-02", recurring: "Monthly", project: "Reporting" },
  { id: "t10", title: "Checkout funnel analysis", clientId: "gut-odos", assignee: "Rahul Verma", status: "Review", priority: "High", due: "2026-11-22", project: "CRO Sprint" },
  { id: "t11", title: "Pixel & CAPI verification", clientId: "kaveri-naturals", assignee: "Divya Menon", status: "Not Started", priority: "Urgent", due: "2026-11-21", project: "Onboarding" },
  { id: "t12", title: "Static ad variations — serum", clientId: "aora-spectrum", assignee: "Zoya Khan", status: "Completed", priority: "Low", due: "2026-11-15", project: "Always-on" },
];

// Campaigns: totals per client match clients[].spend / revenue / purchases.
export const campaigns: Campaign[] = [
  { id: "c1", clientId: "evolving-apes", name: "EA | Prospecting | Winter Drop | ABO", objective: "Sales", status: "Active", platform: "Meta", budget: 260000, spend: 220000, impressions: 2280000, clicks: 25080, atc: 1640, checkout: 690, purchases: 160, revenue: 360000 },
  { id: "c2", clientId: "evolving-apes", name: "EA | Advantage+ Shopping", objective: "Sales", status: "Learning", platform: "Meta", budget: 150000, spend: 130000, impressions: 1180000, clicks: 15340, atc: 1180, checkout: 540, purchases: 122, revenue: 300000 },
  { id: "c3", clientId: "evolving-apes", name: "EA | Brand Search", objective: "Sales", status: "Active", platform: "Google", budget: 60000, spend: 50000, impressions: 360000, clicks: 5420, atc: 410, checkout: 160, purchases: 30, revenue: 90000 },
  { id: "c4", clientId: "aora-spectrum", name: "AS | Serum Launch | CBO", objective: "Sales", status: "Active", platform: "Meta", budget: 180000, spend: 165000, impressions: 1470000, clicks: 19110, atc: 1950, checkout: 820, purchases: 330, revenue: 462000 },
  { id: "c5", clientId: "aora-spectrum", name: "AS | Shopping | PMax", objective: "Sales", status: "Active", platform: "Google", budget: 120000, spend: 115000, impressions: 940000, clicks: 12220, atc: 1420, checkout: 610, purchases: 250, revenue: 350000 },
  { id: "c6", clientId: "roz-health", name: "ROZ | BFCM | Advantage+", objective: "Sales", status: "Active", platform: "Meta", budget: 350000, spend: 320000, impressions: 2950000, clicks: 37760, atc: 4120, checkout: 1850, purchases: 850, revenue: 1020000 },
  { id: "c7", clientId: "roz-health", name: "ROZ | Retargeting | DPA", objective: "Sales", status: "Active", platform: "Meta", budget: 120000, spend: 110000, impressions: 1050000, clicks: 13650, atc: 1480, checkout: 700, purchases: 365, revenue: 438000 },
  { id: "c8", clientId: "roz-health", name: "ROZ | Search | Generic Protein", objective: "Sales", status: "Active", platform: "Google", budget: 240000, spend: 220000, impressions: 1900000, clicks: 19390, atc: 1900, checkout: 880, purchases: 410, revenue: 492000 },
  { id: "c9", clientId: "gut-odos", name: "TGO | Prospecting | Interest Stack", objective: "Sales", status: "Active", platform: "Meta", budget: 140000, spend: 120000, impressions: 1240000, clicks: 11900, atc: 980, checkout: 420, purchases: 290, revenue: 252000 },
  { id: "c10", clientId: "gut-odos", name: "TGO | Awareness | Reels", objective: "Awareness", status: "Paused", platform: "Meta", budget: 60000, spend: 40000, impressions: 410000, clicks: 4600, atc: 300, checkout: 160, purchases: 120, revenue: 116000 },
  { id: "c11", clientId: "kaveri-naturals", name: "KN | Test | Broad Advantage+", objective: "Sales", status: "Learning", platform: "Meta", budget: 150000, spend: 90000, impressions: 980000, clicks: 10780, atc: 760, checkout: 390, purchases: 230, revenue: 207000 },
];

const split = (cid: string, parts: [string, string, number][]): AdSet[] =>
  parts.map(([name, audience, f], i) => {
    const cp = campaigns.find((x) => x.id === cid)!;
    return { id: `${cid}-as${i + 1}`, campaignId: cid, name, audience, spend: Math.round(cp.spend * f), impressions: Math.round(cp.impressions * f), clicks: Math.round(cp.clicks * f * (1 + (i - 1) * 0.08)), purchases: Math.round(cp.purchases * f * (1.1 - i * 0.1)), revenue: Math.round(cp.revenue * f * (1.1 - i * 0.1)) };
  });
export const adSets: AdSet[] = campaigns.flatMap((cp) =>
  split(cp.id, [["Broad 18–44", "Broad, India Tier 1+2", 0.5], ["Lookalike 3% Purchasers", "LAL 3% — 180d buyers", 0.3], ["Interest Stack", "Interests: fitness, D2C", 0.2]]),
);
const hooks = ["“I stopped buying from big brands…”", "Founder story — 30s", "Before / after split", "Price anchor: under ₹999", "Unboxing ASMR", "Doctor explains in 15s"];
const formats: Ad["format"][] = ["UGC", "Video", "Static", "Carousel"];
export const ads: Ad[] = adSets.flatMap((s, si) =>
  [0.55, 0.45].map((f, i) => ({ id: `${s.id}-ad${i + 1}`, adSetId: s.id, name: `${formats[(si + i) % 4]} — ${hooks[(si + i) % hooks.length]!.replace(/[“”]/g, "").slice(0, 28)}`, format: formats[(si + i) % 4]!, hook: hooks[(si + i) % hooks.length]!, spend: Math.round(s.spend * f), impressions: Math.round(s.impressions * f), clicks: Math.round(s.clicks * f * (i ? 0.85 : 1.12)), purchases: Math.round(s.purchases * f * (i ? 0.8 : 1.16)), revenue: Math.round(s.revenue * f * (i ? 0.8 : 1.16)), hue: (si * 47 + i * 120) % 360 })),
);

export const approvals: Approval[] = [
  { id: "a1", clientId: "evolving-apes", type: "Creative", title: "Winter Drop — 6 UGC ad creatives", requestedBy: "Zoya Khan", submitted: "2026-11-19", deadline: "2026-11-23", description: "Six UGC-style videos (9:16) for prospecting. Hooks tested against last month's top performer.", attachment: "EA_WinterDrop_UGC_v2.zip", status: "Pending", comments: [{ by: "Zoya Khan", text: "V3 and V5 use the new price-anchor hook.", at: "2026-11-19" }] },
  { id: "a2", clientId: "roz-health", type: "Budget", title: "BFCM budget increase to ₹4.5L", requestedBy: "Priya Nair", submitted: "2026-11-20", deadline: "2026-11-22", description: "Raise Advantage+ budget from ₹3.5L to ₹4.5L for 24–30 Nov. Current ROAS 3.19x vs 2.8x target.", attachment: "ROZ_BFCM_Budget_Plan.pdf", status: "Pending", comments: [] },
  { id: "a3", clientId: "aora-spectrum", type: "Strategy", title: "Q1 2027 growth strategy", requestedBy: "Arjun Rao", submitted: "2026-11-15", deadline: "2026-11-28", description: "Shift 20% budget to Advantage+ and launch influencer whitelisting.", attachment: "Aora_Q1_Strategy.pdf", status: "Changes requested", comments: [{ by: "Meera Iyer (client)", text: "Please add expected CAC impact.", at: "2026-11-17" }] },
  { id: "a4", clientId: "gut-odos", type: "Campaign", title: "Retargeting campaign launch", requestedBy: "Rahul Verma", submitted: "2026-11-18", deadline: "2026-11-21", description: "New 7-day site visitor + ATC retargeting with testimonial creatives.", attachment: "TGO_Retargeting_Brief.pdf", status: "Pending", comments: [] },
  { id: "a5", clientId: "roz-health", type: "Report", title: "October monthly performance report", requestedBy: "Priya Nair", submitted: "2026-11-05", deadline: "2026-11-08", description: "Monthly report covering Meta + Google performance.", attachment: "ROZ_Oct_2026_Report.pdf", status: "Approved", comments: [{ by: "Kabir Sethi (client)", text: "Great month. Approved.", at: "2026-11-06" }] },
  { id: "a6", clientId: "evolving-apes", type: "Campaign", title: "Advantage+ Shopping restructure", requestedBy: "Neha Kulkarni", submitted: "2026-11-10", deadline: "2026-11-12", description: "Consolidate 4 ABO campaigns into one Advantage+ campaign.", attachment: "EA_Restructure.pdf", status: "Approved", comments: [] },
  { id: "a7", clientId: "aora-spectrum", type: "Creative", title: "Serum carousel — 3 variations", requestedBy: "Zoya Khan", submitted: "2026-11-20", deadline: "2026-11-24", description: "Ingredient-led carousel; claims reviewed by client's compliance team.", attachment: "Aora_Serum_Carousel.fig", status: "Pending", comments: [] },
];

export const invoices: Invoice[] = [
  { id: "i1", number: "INV-2026-0151", clientId: "roz-health", amount: 177000, issued: "2026-11-01", due: "2026-11-15", status: "Paid", description: "November retainer (incl. 18% GST)" },
  { id: "i2", number: "INV-2026-0152", clientId: "evolving-apes", amount: 141600, issued: "2026-11-01", due: "2026-11-15", status: "Paid", description: "November retainer (incl. 18% GST)" },
  { id: "i3", number: "INV-2026-0153", clientId: "aora-spectrum", amount: 100300, issued: "2026-11-01", due: "2026-11-25", status: "Sent", description: "November retainer (incl. 18% GST)" },
  { id: "i4", number: "INV-2026-0142", clientId: "gut-odos", amount: 76700, issued: "2026-10-25", due: "2026-11-09", status: "Overdue", description: "November retainer (incl. 18% GST)" },
  { id: "i5", number: "INV-2026-0154", clientId: "kaveri-naturals", amount: 64900, issued: "2026-11-03", due: "2026-11-18", status: "Overdue", description: "Onboarding + November retainer" },
  { id: "i6", number: "INV-2026-0155", clientId: "roz-health", amount: 45000, issued: "2026-11-20", due: "2026-12-05", status: "Draft", description: "BFCM creative production (additional)" },
  { id: "i7", number: "INV-2026-0139", clientId: "evolving-apes", amount: 141600, issued: "2026-10-01", due: "2026-10-15", status: "Paid", description: "October retainer" },
  { id: "i8", number: "INV-2026-0131", clientId: "aora-spectrum", amount: 18000, issued: "2026-09-28", due: "2026-10-12", status: "Cancelled", description: "Duplicate — reissued as INV-2026-0137" },
];

export const alerts: Alert[] = [
  { id: "al1", category: "Performance", title: "ROAS dropped below target — Evolving Apes", detail: "7-day ROAS 1.74x vs 2.2x target (platform-reported).", at: "2026-11-21T09:12", read: false, severity: "critical" },
  { id: "al2", category: "Campaign", title: "Budget 92% spent — ROZ | BFCM | Advantage+", detail: "₹3.2L of ₹3.5L monthly budget used with 9 days left.", at: "2026-11-21T08:40", read: false, severity: "warning" },
  { id: "al3", category: "Approval", title: "Client approval pending — Winter Drop UGC", detail: "Evolving Apes has not reviewed 6 creatives. Deadline 23 Nov.", at: "2026-11-20T18:05", read: false, severity: "warning" },
  { id: "al4", category: "Task", title: "Monthly report due — ROZ Health", detail: "November report due 2 Dec.", at: "2026-11-20T10:00", read: true, severity: "info" },
  { id: "al5", category: "Payment", title: "Invoice overdue — INV-2026-0142", detail: "The Gut Odos · ₹76,700 · 12 days overdue.", at: "2026-11-21T07:00", read: false, severity: "critical" },
  { id: "al6", category: "Contract", title: "Contract renewal in 23 days — Aora Spectrum", detail: "Ends 14 Dec 2026. Schedule QBR.", at: "2026-11-19T09:00", read: true, severity: "info" },
  { id: "al7", category: "Client", title: "Follow up with Ishita (The Gut Odos)", detail: "Promised revised CPA plan by Friday.", at: "2026-11-19T15:30", read: false, severity: "warning" },
  { id: "al8", category: "Performance", title: "CPA up 28% — TGO Prospecting", detail: "CPA ₹414 vs ₹323 previous 14 days.", at: "2026-11-18T11:20", read: true, severity: "warning" },
];

export const meetings: Meeting[] = [
  { id: "m1", title: "ROZ Health weekly sync", clientId: "roz-health", type: "Client", date: "2026-11-23", time: "11:00", participants: ["Priya Nair", "Neha Kulkarni"], notes: "BFCM pacing, budget increase approval.", followUps: ["Send pacing sheet"] },
  { id: "m2", title: "Aora Spectrum QBR", clientId: "aora-spectrum", type: "Client", date: "2026-11-26", time: "15:30", participants: ["Arjun Rao", "Yakshith Shetty"], notes: "", followUps: [] },
  { id: "m3", title: "Creative standup", type: "Internal", date: "2026-11-24", time: "10:00", participants: ["Zoya Khan", "Neha Kulkarni", "Rahul Verma"], notes: "Review winning hooks across accounts.", followUps: [] },
  { id: "m4", title: "The Gut Odos — CPA escalation", clientId: "gut-odos", type: "Client", date: "2026-11-22", time: "12:00", participants: ["Arjun Rao", "Rahul Verma", "Yakshith Shetty"], notes: "", followUps: ["Share checkout funnel analysis"] },
  { id: "m5", title: "Kaveri Naturals kickoff", clientId: "kaveri-naturals", type: "Client", date: "2026-11-04", time: "14:00", participants: ["Neha Kulkarni", "Divya Menon"], notes: "Agreed on 60-day test budget ₹1.5L/month. Pixel setup pending.", followUps: ["Pixel & CAPI verification"] },
  { id: "m6", title: "Monthly finance review", type: "Internal", date: "2026-11-28", time: "17:00", participants: ["Yakshith Shetty", "Karthik Iyer"], notes: "", followUps: [] },
  { id: "m7", title: "Evolving Apes creative review", clientId: "evolving-apes", type: "Client", date: "2026-11-25", time: "16:00", participants: ["Zoya Khan", "Priya Nair"], notes: "", followUps: [] },
];

export const reports: Report[] = [
  { id: "r1", clientId: "roz-health", type: "Monthly performance", period: "October 2026", created: "2026-11-04", status: "Shared", comments: [{ by: "Kabir Sethi", text: "Great month. Approved." }] },
  { id: "r2", clientId: "evolving-apes", type: "Weekly performance", period: "11–17 Nov 2026", created: "2026-11-18", status: "Shared", comments: [] },
  { id: "r3", clientId: "aora-spectrum", type: "Campaign", period: "Serum Launch", created: "2026-11-12", status: "Ready", comments: [] },
  { id: "r4", clientId: "gut-odos", type: "Marketing audit", period: "Nov 2026", created: "2026-11-16", status: "Draft", comments: [] },
  { id: "r5", clientId: "roz-health", type: "Client growth", period: "Jun–Nov 2026", created: "2026-11-10", status: "Ready", comments: [] },
];

export const messages: Message[] = [
  { id: "ms1", clientId: "evolving-apes", channel: "WhatsApp", from: "Rohan Mehta", text: "Saw the ROAS dip — what's the plan for this week?", at: "2026-11-21T08:55", status: "Awaiting reply" },
  { id: "ms2", clientId: "evolving-apes", channel: "Email", from: "Priya Nair", text: "Sharing the weekly report and creative refresh plan.", at: "2026-11-18T17:20", status: "Replied" },
  { id: "ms3", clientId: "roz-health", channel: "Email", from: "Ananya Das", text: "Can we push the BFCM budget? Inventory is healthy.", at: "2026-11-20T12:10", status: "Replied" },
  { id: "ms4", clientId: "roz-health", channel: "Meeting note", from: "Priya Nair", text: "Weekly sync: agreed to test 3 new UGC hooks; Kabir wants Q-comm proposal.", at: "2026-11-16T12:00", status: "Closed" },
  { id: "ms5", clientId: "gut-odos", channel: "WhatsApp", from: "Ishita Bose", text: "CPA is too high. Need a call this week.", at: "2026-11-19T14:40", status: "Follow-up" },
  { id: "ms6", clientId: "aora-spectrum", channel: "Portal", from: "Meera Iyer", text: "Please add expected CAC impact to the Q1 strategy.", at: "2026-11-17T10:05", status: "Awaiting reply" },
  { id: "ms7", clientId: "kaveri-naturals", channel: "Email", from: "Lakshmi Raman", text: "Our developer will finish pixel setup by Monday.", at: "2026-11-20T09:30", status: "Closed" },
];

export const automations: Automation[] = [
  { id: "au1", name: "ROAS guardrail", trigger: "ROAS falls below target", condition: "7-day ROAS < client target for 2 days", action: "Create optimisation task for performance marketer", active: true, runs: 14, lastRun: "2026-11-21T09:12" },
  { id: "au2", name: "Report due reminder", trigger: "Report is due", condition: "3 days before due date", action: "Send report reminder to account manager", active: true, runs: 32, lastRun: "2026-11-20T10:00" },
  { id: "au3", name: "Overdue invoice escalation", trigger: "Invoice becomes overdue", condition: "Status = Overdue", action: "Notify account manager and finance", active: true, runs: 6, lastRun: "2026-11-21T07:00" },
  { id: "au4", name: "Creative approved → project", trigger: "Client approves creative", condition: "Approval type = Creative", action: "Move linked task to Completed", active: false, runs: 9, lastRun: "2026-11-10T13:30" },
  { id: "au5", name: "Budget threshold alert", trigger: "Campaign reaches budget threshold", condition: "Spend ≥ 90% of monthly budget", action: "Trigger alert in notification centre", active: true, runs: 11, lastRun: "2026-11-21T08:40" },
];

export const integrations: Integration[] = [
  { id: "meta", name: "Meta Ads", category: "Advertising", description: "Pull campaign, ad set and ad metrics from Meta Ads Manager.", status: "Connected (demo)", mark: "M" },
  { id: "google-ads", name: "Google Ads", category: "Advertising", description: "Sync Search, Shopping and PMax performance.", status: "Connected (demo)", mark: "G" },
  { id: "ga4", name: "Google Analytics 4", category: "Analytics", description: "Sessions, conversion rate and attribution from GA4.", status: "Needs attention", mark: "GA" },
  { id: "shopify", name: "Shopify", category: "Commerce", description: "Store-reported orders and revenue for true ROAS.", status: "Not connected", mark: "S" },
  { id: "whatsapp", name: "WhatsApp Business", category: "Communication", description: "Log client conversations in the Communication Hub.", status: "Not connected", mark: "W" },
  { id: "gmail", name: "Gmail", category: "Communication", description: "Track client email threads and follow-ups.", status: "Not connected", mark: "@" },
  { id: "gcal", name: "Google Calendar", category: "Productivity", description: "Two-way sync for meetings and reminders.", status: "Not connected", mark: "31" },
  { id: "slack", name: "Slack", category: "Productivity", description: "Send alerts and approvals to Slack channels.", status: "Not connected", mark: "#" },
];

export const documents: Doc[] = [
  { id: "d1", clientId: "evolving-apes", name: "Master Services Agreement.pdf", kind: "Contract", size: "412 KB", date: "2026-02-01", shared: true },
  { id: "d2", clientId: "evolving-apes", name: "Brand Guidelines 2026.pdf", kind: "Brand", size: "8.2 MB", date: "2026-02-03", shared: true },
  { id: "d3", clientId: "evolving-apes", name: "Internal margin sheet.xlsx", kind: "Internal", size: "64 KB", date: "2026-10-30", shared: false },
  { id: "d4", clientId: "roz-health", name: "MSA + SOW v3.pdf", kind: "Contract", size: "520 KB", date: "2025-06-01", shared: true },
  { id: "d5", clientId: "roz-health", name: "BFCM Media Plan.pdf", kind: "Strategy", size: "1.1 MB", date: "2026-11-02", shared: true },
  { id: "d6", clientId: "aora-spectrum", name: "Contract 2025-26.pdf", kind: "Contract", size: "390 KB", date: "2025-11-15", shared: true },
  { id: "d7", clientId: "gut-odos", name: "Contract 2026.pdf", kind: "Contract", size: "350 KB", date: "2026-04-01", shared: true },
  { id: "d8", clientId: "kaveri-naturals", name: "Onboarding checklist.pdf", kind: "Onboarding", size: "120 KB", date: "2026-11-01", shared: true },
];

// 12-month agency financials (INR)
export const revenueTrend = [
  ["Dec", 342000, 248000], ["Jan", 358000, 251000], ["Feb", 410000, 268000], ["Mar", 418000, 272000],
  ["Apr", 455000, 284000], ["May", 462000, 290000], ["Jun", 498000, 301000], ["Jul", 505000, 305000],
  ["Aug", 512000, 309000], ["Sep", 520000, 312000], ["Oct", 535000, 318000], ["Nov", 475000, 322000],
].map(([m, rev, exp]) => ({ month: m as string, revenue: rev as number, expenses: exp as number, profit: (rev as number) - (exp as number) }));

// 30-day daily series for the performance dashboard, scaled to campaign totals
export const daily = Array.from({ length: 30 }, (_, i) => {
  const d = new Date("2026-10-23"); d.setDate(d.getDate() + i);
  const wave = 1 + 0.18 * Math.sin(i / 3.2) + (i > 22 ? 0.15 : 0);
  const roasW = 2.75 - 0.012 * i + 0.15 * Math.cos(i / 2.5);
  const spend = Math.round((1580000 / 30) * wave);
  return { date: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }), spend, revenue: Math.round(spend * roasW), roas: +roasW.toFixed(2), cpa: Math.round(470 + i * 3 + 30 * Math.sin(i / 2)), ctr: +(1.25 - i * 0.004 + 0.06 * Math.sin(i / 3)).toFixed(2), purchases: Math.round((spend / (470 + i * 3)) ) };
});

export const plans = [
  { id: "starter", name: "Starter", price: 1499, clients: 5, team: 3, ai: 200, features: ["Client CRM", "Projects & tasks", "Basic reports", "Meta Ads (1 account)"] },
  { id: "growth", name: "Growth", price: 3999, clients: 20, team: 10, ai: 1500, features: ["Everything in Starter", "Brand OS", "Approvals", "Automation (10 workflows)", "Profitability"] },
  { id: "ai-pro", name: "AI Pro", price: 9999, clients: 75, team: 30, ai: 10000, features: ["Everything in Growth", "AI Marketing Assistant (5 modes)", "Unlimited automations", "White-label portal", "Priority support"] },
];

export const AUDIT_CATEGORIES = ["Meta Ads", "Website", "Landing Page", "Instagram", "Creative", "Conversion Funnel", "Retention"] as const;
export interface Finding { id: string; category: (typeof AUDIT_CATEGORIES)[number]; clientId: string; problem: string; evidence: string; basis: "Evidence" | "Hypothesis"; severity: "Critical" | "High" | "Medium" | "Low"; action: string; priority: "P1" | "P2" | "P3"; impact: string; assignee: string; status: "Open" | "In progress" | "Resolved" }
export const findings: Finding[] = [
  { id: "f1", category: "Meta Ads", clientId: "evolving-apes", problem: "CTR is declining", evidence: "Link CTR fell from 1.38% to 1.12% over 30 days (platform-reported).", basis: "Evidence", severity: "High", action: "Rotate in 4 new hooks; pause ads with frequency > 3.5", priority: "P1", impact: "+0.2pp CTR, ~8% lower CPC", assignee: "Neha Kulkarni", status: "In progress" },
  { id: "f2", category: "Meta Ads", clientId: "gut-odos", problem: "CPA is increasing", evidence: "CPA ₹414 vs ₹323 previous 14 days (+28%).", basis: "Evidence", severity: "Critical", action: "Consolidate interest ad sets into broad; add exclusions", priority: "P1", impact: "CPA back to ~₹340", assignee: "Rahul Verma", status: "Open" },
  { id: "f3", category: "Creative", clientId: "evolving-apes", problem: "Creative fatigue detected", evidence: "Top 3 ads frequency 4.1; CTR down 31% since launch.", basis: "Evidence", severity: "High", action: "Brief 6 new UGC creatives (Winter Drop)", priority: "P1", impact: "Restore ROAS to 2.2x target", assignee: "Zoya Khan", status: "In progress" },
  { id: "f4", category: "Meta Ads", clientId: "gut-odos", problem: "Retargeting campaigns are missing", evidence: "No active campaign targets site visitors or ATC audiences.", basis: "Evidence", severity: "High", action: "Launch 7-day visitor + ATC retargeting", priority: "P1", impact: "Est. +12–18% blended ROAS", assignee: "Rahul Verma", status: "Open" },
  { id: "f5", category: "Website", clientId: "gut-odos", problem: "Website loading speed needs improvement", evidence: "Mobile LCP 4.8s on product pages (sample Lighthouse run).", basis: "Evidence", severity: "Medium", action: "Compress hero images, lazy-load reviews widget", priority: "P2", impact: "Est. +5–10% CVR", assignee: "Divya Menon", status: "Open" },
  { id: "f6", category: "Landing Page", clientId: "evolving-apes", problem: "Product pages lack trust signals", evidence: "No reviews, return policy or payment badges above the fold.", basis: "Hypothesis", severity: "Medium", action: "Add rating stars, COD/returns badges near CTA", priority: "P2", impact: "Hypothesis: +6% ATC rate", assignee: "Zoya Khan", status: "Open" },
  { id: "f7", category: "Conversion Funnel", clientId: "gut-odos", problem: "Checkout conversion needs optimisation", evidence: "Checkout → purchase 41% vs 60%+ benchmark for food D2C.", basis: "Evidence", severity: "High", action: "Enable 1-click checkout, show shipping cost earlier", priority: "P1", impact: "Est. +15% purchases", assignee: "Rahul Verma", status: "In progress" },
  { id: "f8", category: "Instagram", clientId: "aora-spectrum", problem: "Low Reels cadence", evidence: "4 Reels in 30 days; engagement rate 1.1%.", basis: "Evidence", severity: "Low", action: "Move to 3 Reels/week with ingredient education", priority: "P3", impact: "Organic reach growth", assignee: "Zoya Khan", status: "Open" },
  { id: "f9", category: "Retention", clientId: "roz-health", problem: "No post-purchase replenishment flow", evidence: "Repeat purchase rate 18% at 60 days; no reminder emails configured.", basis: "Evidence", severity: "Medium", action: "Build day-25 replenishment email + WhatsApp nudge", priority: "P2", impact: "Est. +4pp repeat rate", assignee: "Priya Nair", status: "Open" },
  { id: "f10", category: "Creative", clientId: "roz-health", problem: "Static ads underperform video", evidence: "Statics ROAS 2.1x vs video 3.4x (last 30 days).", basis: "Evidence", severity: "Low", action: "Shift 15% of creative budget from static to UGC video", priority: "P3", impact: "+0.2x blended ROAS", assignee: "Zoya Khan", status: "Resolved" },
];
