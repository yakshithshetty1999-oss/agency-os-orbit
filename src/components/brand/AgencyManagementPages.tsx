import { Modal } from "@/components/brand/ui";
// Agency Management Pages for Brand OS
// Provides comprehensive agency management functionality

import { useMemo, useState } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import {
  AlertCircle,
  AlertTriangle,
  Archive,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Building2,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ClipboardCheck,
  ClipboardList,
  Edit,
  Eye,
  ExternalLink,
  FileText,
  Filter,
  Globe,
  Loader,
  Mail,
  MapPin,
  MoreHorizontal,
  Paperclip,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Send,
  Shield,
  Star,
  Target,
  Trash2,
  TrendingUp,
  User,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { FormField } from "@/components/brand/ui";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader, StatusBadge, EmptyState, Bar, Kpi } from "@/components/app/ui-bits";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { useDemo } from "@/lib/demo/store";
import { useBrandMarketing } from "@/components/brand/useBrandMarketing";
import { useBrand } from "@/components/brand/useBrand";
import { can, type BrandRole } from "@/lib/brand/model";
import { inr, fmtDate, fmtRoas, pct, num } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  type Agency,
  type AgencyAssignment,
  type AssignmentStatus,
  type ServiceStatus,
  type ContractType,
  type ContractStatus,
  type AgencyService,
  type AgencyContract,
  type AgencyMember,
  type AgencyPerformanceReview,
  AGENCY_STATUSES,
  AGENCY_TYPES,
  ASSIGNMENT_STATUSES,
  SERVICE_STATUSES,
  CONTRACT_TYPES,
  CONTRACT_STATUSES,
  AGENCY_ROLES,
  getAgencyStatusBadge,
  getAgencyStatusColor,
  getAssignmentStatusBadge,
  getAssignmentStatusColor,
  getContractStatusBadge,
  getContractStatusColor,
  demoAgencies,
  demoAgencyAssignments,
  demoAgencyServices,
  demoAgencyContracts,
  demoAgencyMembers,
  demoAgencyPerformanceReviews,
} from "@/lib/demo/agencyManagementData";

const SERVICE_CATEGORIES = ["Paid Media", "Creative", "Strategy", "Retention", "SEO", "Email", "Social Media", "Production", "Analytics", "Other"];
const CONTRACT_CATEGORIES = ["MSA", "SOW", "Retainer", "Project", "Amendment", "Other"];
const NOTICE_PERIODS = ["15 days", "30 days", "60 days", "90 days", "120 days"];

// ============================================================
// AGENCY DIRECTORY
// ============================================================

export interface AgencyDirectorySearchParams {
  query?: string;
  status?: string;
  type?: string;
  brandId?: string;
}

export function AgencyDirectory() {
  const { isValid, brandId } = useBrandMarketing();
  const navigate = useNavigate();
  const search = useSearch({ from: "/brand/agencies/" });
  const { update, agencies: allAgencies, agencyAssignments } = useDemo();
  const b = useBrand();

  if (!isValid) {
    return (
      <div className="min-w-0">
        <PageHeader title="Agency Directory" description="Manage your agency relationships." />
        <EmptyState title="No Valid Brand Context" hint="Please select a workspace that has a brand association configured." />
      </div>
    );
  }

  const query = search.query || "";
  const status = search.status || "all";
  const type = search.type || "all";
  const filterBrandId = search.brandId || "all";

  const agencies = useMemo(
    () => allAgencies.filter((a) => {
      if (status !== "all" && a.status !== status) return false;
      if (type !== "all" && a.type !== type) return false;
      if (filterBrandId !== "all") {
        const hasAssignment = agencyAssignments.some(
          (asg) => asg.agencyId === a.id && asg.brandId === filterBrandId && asg.status === "Active"
        );
        if (!hasAssignment) return false;
      }
      if (query.trim()) {
        const q = query.toLowerCase();
        if (!a.name.toLowerCase().includes(q) &&
            !a.primaryContact.toLowerCase().includes(q) &&
            !a.servicesOffered.some((s) => s.toLowerCase().includes(q)) &&
            !a.specialties.some((s) => s.toLowerCase().includes(q))) {
          return false;
        }
      }
      return true;
    }),
    [allAgencies, agencyAssignments, query, status, type, filterBrandId]
  );

  const brands = useDemo((s) => s.brands);
  const activeAssignments = agencyAssignments.filter((a) => a.status === "Active");
  const connectedCount = allAgencies.filter((a) => a.status === "Active" || a.status === "Onboarding").length;
  const totalServices = new Set(allAgencies.flatMap((a) => a.servicesOffered)).size;
  const totalBrandsServed = new Set(activeAssignments.map((a) => a.brandId)).size;

  const updateSearch = (patch: Partial<AgencyDirectorySearchParams>) => {
    void navigate({
      to: `/brand/agencies`,
      search: (prev) => {
        const next = { ...prev, ...patch };
        Object.keys(next).forEach((key) => {
          if (!next[key as keyof AgencyDirectorySearchParams]) delete next[key as keyof AgencyDirectorySearchParams];
        });
        return next;
      },
      replace: true,
    });
  };

  const admin = can(b.role, "admin");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAgency, setEditingAgency] = useState<Agency | null>(null);
  const [deleteAgencyId, setDeleteAgencyId] = useState<string | null>(null);
  const [archiveAgencyId, setArchiveAgencyId] = useState<string | null>(null);
  const [view, setView] = useState<"grid" | "table">("grid");

  const [formData, setFormData] = useState({
    name: "",
    logoUrl: "",
    website: "",
    description: "",
    primaryContact: "",
    contactEmail: "",
    contactPhone: "",
    address: "",
    type: "Full Service" as Agency["type"],
    specialties: [] as string[],
    servicesOffered: [] as string[],
    industryExperience: [] as string[],
    socialLinks: [] as { platform: string; url: string }[],
    internalNotes: "",
    status: "Active" as Agency["status"],
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingAgency) {
      update("agencies", (current: Agency[]) =>
        current.map((a) =>
          a.id === editingAgency.id ? { ...a, ...formData, updatedAt: new Date().toISOString() } : a
        )
      );
      toast.success("Agency updated");
    } else {
      const newAgency: Agency = {
        id: `ag${Date.now()}`,
        organizationId: "d3e00000-0000-4000-8000-000000000001",
        ...formData,
        createdBy: "demo-user-1",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        archivedAt: null,
        archivedBy: null,
      };
      update("agencies", (current: Agency[]) => [...current, newAgency]);
      toast.success("Agency created");
    }
    setDialogOpen(false);
    setEditingAgency(null);
    resetForm();
  };

  const handleDelete = () => {
    if (!deleteAgencyId) return;
    update("agencies", (current: Agency[]) => current.filter((a) => a.id !== deleteAgencyId));
    toast.success("Agency deleted");
    setDeleteAgencyId(null);
  };

  const handleArchive = () => {
    if (!archiveAgencyId) return;
    update("agencies", (current: Agency[]) =>
      current.map((a) =>
        a.id === archiveAgencyId
          ? { ...a, status: a.status === "Archived" ? "Active" : "Archived", archivedAt: a.status === "Archived" ? null : new Date().toISOString(), archivedBy: a.status === "Archived" ? null : "demo-user-1" }
          : a
      )
    );
    toast.success("Agency status updated");
    setArchiveAgencyId(null);
  };

  const handleEdit = (agency: Agency) => {
    setEditingAgency(agency);
    setFormData({
      name: agency.name,
      logoUrl: agency.logoUrl,
      website: agency.website,
      description: agency.description,
      primaryContact: agency.primaryContact,
      contactEmail: agency.contactEmail,
      contactPhone: agency.contactPhone,
      address: agency.address,
      type: agency.type,
      specialties: [...agency.specialties],
      servicesOffered: [...agency.servicesOffered],
      industryExperience: [...agency.industryExperience],
      socialLinks: [...agency.socialLinks],
      internalNotes: agency.internalNotes,
      status: agency.status,
    });
    setDialogOpen(true);
  };

  const handleNewAgency = () => {
    setEditingAgency(null);
    resetForm();
    setDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      name: "",
      logoUrl: "",
      website: "",
      description: "",
      primaryContact: "",
      contactEmail: "",
      contactPhone: "",
      address: "",
      type: "Full Service",
      specialties: [],
      servicesOffered: [],
      industryExperience: [],
      socialLinks: [],
      internalNotes: "",
      status: "Active",
    });
  };

  return (
    <div className="min-w-0">
      <PageHeader
        title="Agency Directory"
        description="Manage your external agency relationships, view capabilities, and track status."
        actions={
          <Button size="sm" onClick={handleNewAgency}>
            <Plus className="size-3.5 mr-1" />
            Add Agency
          </Button>
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-4">
        <Kpi label="Total Agencies" value={String(allAgencies.length)} icon={Building2} iconClassName="text-blue-500" />
        <Kpi label="Active / Onboarding" value={String(connectedCount)} icon={Check} iconClassName="text-green-500" hint="Connected" />
        <Kpi label="Services Offered" value={String(totalServices)} icon={Target} iconClassName="text-purple-500" />
        <Kpi label="Brands Served" value={String(totalBrandsServed)} icon={Building2} iconClassName="text-orange-500" />
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 border-b pb-1">
            {["grid", "table"].map((v) => (
              <Button
                key={v}
                variant={view === v ? "default" : "outline"}
                size="icon"
                onClick={() => setView(v === "grid" ? "grid" : "table")}
                className="h-8 w-8"
                aria-label={v === "grid" ? "Grid view" : "Table view"}
              >
                {v === "grid" ? (
                  <div className="grid grid-cols-2 gap-1">
                    <div className="h-3 w-3 rounded bg-current/50" />
                    <div className="h-3 w-3 rounded bg-current/50" />
                    <div className="h-3 w-3 rounded bg-current/50" />
                    <div className="h-3 w-3 rounded bg-current/50" />
                  </div>
                ) : (
                  <div className="space-y-1">
                    <div className="h-1 w-full rounded bg-current/50" />
                    <div className="h-1 w-full rounded bg-current/50" />
                    <div className="h-1 w-full rounded bg-current/50" />
                    <div className="h-1 w-full rounded bg-current/50" />
                  </div>
                )}
              </Button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={query}
            onChange={(e) => updateSearch({ query: e.target.value })}
            placeholder="Search agencies, contacts, services…"
            className="w-72"
          />
          <Select value={status} onValueChange={(v) => updateSearch({ status: v })}>
            <SelectTrigger className="w-40"><SelectValue placeholder="All statuses" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {AGENCY_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={type} onValueChange={(v) => updateSearch({ type: v === "services" ? "services" : "contracts" })}>
            <SelectTrigger className="w-44"><SelectValue placeholder="All types" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              {AGENCY_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filterBrandId} onValueChange={(v) => updateSearch({ brandId: v })}>
            <SelectTrigger className="w-48"><SelectValue placeholder="All brands" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All brands</SelectItem>
              {brands.filter((b) => b.status === "Active").map((b) => (
                <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {view === "grid" ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {agencies.map((agency) => (
            <AgencyCard
              key={agency.id}
              agency={agency}
              onEdit={() => handleEdit(agency)}
              onDelete={() => setDeleteAgencyId(agency.id)}
              onArchive={() => setArchiveAgencyId(agency.id)}
              isArchived={agency.status === "Archived"}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Agency</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="hidden md:table-cell">Contact</TableHead>
                <TableHead className="hidden lg:table-cell">Services</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden lg:table-cell">Brands</TableHead>
                <TableHead className="w-32"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {agencies.map((agency) => (
                <TableRow key={agency.id}>
                  <TableCell>
                    <Link to="/brand/agencies" search={{ record: agency.id }} className="font-medium hover:text-primary">{agency.name}</Link>
                    <p className="text-xs text-muted-foreground">{agency.primaryContact} · {agency.contactEmail}</p>
                  </TableCell>
                  <TableCell><Badge variant="secondary">{agency.type}</Badge></TableCell>
                  <TableCell className="hidden md:table-cell">{agency.servicesOffered.slice(0, 3).join(", ")}{agency.servicesOffered.length > 3 ? "…" : ""}</TableCell>
                  <TableCell className="hidden lg:table-cell">{agency.specialties.slice(0, 2).join(", ")}{agency.specialties.length > 2 ? "…" : ""}</TableCell>
                  <TableCell><StatusBadge status={agency.status} /></TableCell>
                  <TableCell className="hidden lg:table-cell">
                    {activeAssignments.filter((a) => a.agencyId === agency.id).map((a) => brands.find((b) => b.id === a.brandId)?.name).filter(Boolean).join(", ") || "—"}
                  </TableCell>
                  <TableCell className="w-32">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(agency)} aria-label="Edit agency"><Edit className="size-3.5" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => setArchiveAgencyId(agency.id)} aria-label={agency.status === "Archived" ? "Restore agency" : "Archive agency"}><X className="size-3.5" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => setDeleteAgencyId(agency.id)} aria-label="Delete agency" className="text-red-500"><Trash2 className="size-3.5" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {agencies.length === 0 && (
        <EmptyState
          title={allAgencies.length === 0 ? "No agencies yet" : "No agencies match filters"}
          hint={allAgencies.length === 0 ? "Add your first agency to start building relationships." : "Try adjusting your search or filters."}
          action={allAgencies.length === 0 ? { label: "Add Agency", onClick: handleNewAgency, icon: Plus } : undefined}
        />
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingAgency ? "Edit Agency" : "Add Agency"}</DialogTitle>
            <DialogDescription>{editingAgency ? "Update agency details and settings." : "Create a new agency relationship."}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Agency Name" required><Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="Agency name" /></FormField>
              <FormField label="Website"><Input value={formData.website} onChange={(e) => setFormData({ ...formData, website: e.target.value })} placeholder="https://agency.example" /></FormField>
              <FormField label="Type" required>
                <Select value={formData.type} onValueChange={(v) => setFormData({ ...formData, type: v as Agency["type"] })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{AGENCY_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </FormField>
              <FormField label="Status" required>
                <Select value={formData.status} onValueChange={(v) => setFormData({ ...formData, status: v as Agency["status"] })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{AGENCY_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </FormField>
              <FormField label="Primary Contact"><Input value={formData.primaryContact} onChange={(e) => setFormData({ ...formData, primaryContact: e.target.value })} placeholder="Contact name" /></FormField>
              <FormField label="Contact Email"><Input type="email" value={formData.contactEmail} onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })} placeholder="contact@agency.example" /></FormField>
              <FormField label="Contact Phone"><Input value={formData.contactPhone} onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })} placeholder="+91 80 4567 8900" /></FormField>
              <FormField label="Address"><Input value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} placeholder="Agency address" className="sm:col-span-2" /></FormField>
            </div>
            <FormField label="Description"><Textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="Agency description and capabilities" rows={3} /></FormField>
            <FormField label="Internal Notes"><Textarea value={formData.internalNotes} onChange={(e) => setFormData({ ...formData, internalNotes: e.target.value })} placeholder="Internal notes (not shared with agency)" rows={2} /></FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Specialties (comma separated)"><Input value={formData.specialties.join(", ")} onChange={(e) => setFormData({ ...formData, specialties: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} placeholder="Meta Ads, Creative Strategy" /></FormField>
              <FormField label="Services Offered (comma separated)"><Input value={formData.servicesOffered.join(", ")} onChange={(e) => setFormData({ ...formData, servicesOffered: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} placeholder="Meta Ads, Google Ads, Creative" /></FormField>
              <FormField label="Industry Experience (comma separated)"><Input value={formData.industryExperience.join(", ")} onChange={(e) => setFormData({ ...formData, industryExperience: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} placeholder="Consumer Goods, Health & Wellness" /></FormField>
            </div>
            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => { setDialogOpen(false); setEditingAgency(null); resetForm(); }}>Cancel</Button>
              <Button type="submit">{editingAgency ? "Save Changes" : "Create Agency"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Modal open={!!deleteAgencyId} onOpenChange={(open) => !open && setDeleteAgencyId(null)} title="Delete Agency?" description="This action cannot be undone. All assignments and history will be removed.">
        <div className="flex justify-end gap-2 p-4">
          <Button variant="outline" onClick={() => setDeleteAgencyId(null)}>Cancel</Button>
          <Button variant="destructive" onClick={handleDelete}>Delete Permanently</Button>
        </div>
      </Modal>

      <Modal open={!!archiveAgencyId} onOpenChange={(open) => !open && setArchiveAgencyId(null)} title={agencies.find((a) => a.id === archiveAgencyId)?.status === "Archived" ? "Restore Agency?" : "Archive Agency?"} description={agencies.find((a) => a.id === archiveAgencyId)?.status === "Archived" ? "This will restore the agency to active status." : "This will archive the agency. Assignments will be paused."}>
        <div className="flex justify-end gap-2 p-4">
          <Button variant="outline" onClick={() => setArchiveAgencyId(null)}>Cancel</Button>
          <Button variant={agencies.find((a) => a.id === archiveAgencyId)?.status === "Archived" ? "default" : "destructive"} onClick={handleArchive}>{agencies.find((a) => a.id === archiveAgencyId)?.status === "Archived" ? "Restore" : "Archive"}</Button>
        </div>
      </Modal>
    </div>
  );
}

function AgencyCard({ agency, onEdit, onDelete, onArchive, isArchived }: { agency: Agency; onEdit: () => void; onDelete: () => void; onArchive: () => void; isArchived: boolean }) {
  const assignments = demoAgencyAssignments.filter((a) => a.agencyId === agency.id && a.status === "Active");
  return (
    <Card className={cn("hover:border-primary/40 transition-colors", isArchived && "opacity-60")}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-md bg-secondary text-lg font-semibold">
              {agency.name.split(" ").map((s) => s[0]).join("").slice(0, 2)}
            </div>
            <div>
              <h3 className="font-semibold">{agency.name}</h3>
              <p className="text-xs text-muted-foreground">{agency.type}</p>
            </div>
          </div>
          <StatusBadge status={agency.status} />
        </div>
      </CardHeader>
      <CardContent className="space-y-3 pt-0">
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-muted-foreground">Contact</dt><dd>{agency.primaryContact} · {agency.contactEmail}</dd></div>
          <div className="flex justify-between"><dt className="text-muted-foreground">Phone</dt><dd>{agency.contactPhone}</dd></div>
          <div className="flex justify-between"><dt className="text-muted-foreground">Address</dt><dd className="text-right max-w-[200px] truncate">{agency.address}</dd></div>
        </dl>
        <div className="flex flex-wrap gap-1.5">
          {agency.specialties.slice(0, 4).map((s) => (
            <Badge key={s} variant="outline" className="text-[10px]">{s}</Badge>
          ))}
          {agency.specialties.length > 4 && <Badge variant="outline" className="text-[10px]">+{agency.specialties.length - 4} more</Badge>}
        </div>
        <div className="border-t pt-3 flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={onEdit}><Edit className="size-3.5 mr-1" />Edit</Button>
          <Button variant="ghost" size="sm" onClick={onArchive} className={isArchived ? "text-green-600" : "text-orange-600"}>
            {isArchived ? <> <ArrowRight className="size-3.5 mr-1" />Restore </> : <> <Archive className="size-3.5 mr-1" />Archive </>}
          </Button>
          <Button variant="ghost" size="icon" onClick={onDelete} className="text-red-500 ml-auto" aria-label="Delete agency"><Trash2 className="size-3.5" /></Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================================
// BRAND-AGENCY ASSIGNMENTS
// ============================================================

export interface AssignmentSearchParams {
  query?: string;
  status?: string;
  brandId?: string;
  agencyId?: string;
}

export function AgencyAssignments() {
  const { isValid, brandId: contextBrandId } = useBrandMarketing();
  const navigate = useNavigate();
  const search = useSearch({ from: "/brand/agencies/assignments" });
  const { update, agencyAssignments: allAssignments, agencies, brands } = useDemo();
  const b = useBrand();

  if (!isValid) {
    return (
      <div className="min-w-0">
        <PageHeader title="Brand–Agency Assignments" description="Manage which agencies serve which brands." />
        <EmptyState title="No Valid Brand Context" hint="Please select a workspace that has a brand association configured." />
      </div>
    );
  }

  const query = search.query || "";
  const status = search.status || "all";
  const filterBrandId = search.brandId || "all";
  const filterAgencyId = search.agencyId || "all";

  const assignments = useMemo(
    () => allAssignments.filter((a) => {
      if (status !== "all" && a.status !== status) return false;
      if (filterBrandId !== "all" && a.brandId !== filterBrandId) return false;
      if (filterAgencyId !== "all" && a.agencyId !== filterAgencyId) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        const agency = agencies.find((ag) => ag.id === a.agencyId);
        const brand = brands.find((b) => b.id === a.brandId);
        if (!a.assignmentName.toLowerCase().includes(q) &&
            !a.scopeOfWork.toLowerCase().includes(q) &&
            !agency?.name.toLowerCase().includes(q) &&
            !brand?.name.toLowerCase().includes(q)) return false;
      }
      return true;
    }),
    [allAssignments, agencies, brands, query, status, filterBrandId, filterAgencyId]
  );

  const activeAssignments = allAssignments.filter((a) => a.status === "Active");
  const primaryCount = activeAssignments.filter((a) => a.isPrimary).length;
  const brandsWithAgencies = new Set(activeAssignments.map((a) => a.brandId)).size;
  const agenciesWithAssignments = new Set(activeAssignments.map((a) => a.agencyId)).size;

  const updateSearch = (patch: Partial<AssignmentSearchParams>) => {
    void navigate({
      to: `/brand/agencies/assignments`,
      search: (prev) => {
        const next = { ...prev, ...patch };
        Object.keys(next).forEach((key) => { if (!next[key as keyof AssignmentSearchParams]) delete next[key as keyof AssignmentSearchParams]; });
        return next;
      },
      replace: true,
    });
  };

  const admin = can(b.role, "admin");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<AgencyAssignment | null>(null);
  const [deleteAssignmentId, setDeleteAssignmentId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    brandId: "",
    agencyId: "",
    assignmentName: "",
    assignedServices: [] as string[],
    scopeOfWork: "",
    isPrimary: false,
    startDate: new Date().toISOString().split("T")[0]!,
    endDate: "",
    status: "Active" as AssignmentStatus,
    internalOwner: "",
    externalContact: "",
    notes: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingAssignment) {
      update("agencyAssignments", (current: AgencyAssignment[]) =>
        current.map((a) => a.id === editingAssignment.id ? { ...a, ...formData, updatedAt: new Date().toISOString() } : a)
      );
      toast.success("Assignment updated");
    } else {
      const newAssignment: AgencyAssignment = {
        id: `asg${Date.now()}`,
        organizationId: "d3e00000-0000-4000-8000-000000000001",
        ...formData,
        createdBy: "demo-user-1",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      update("agencyAssignments", (current: AgencyAssignment[]) => [...current, newAssignment]);
      toast.success("Assignment created");
    }
    setDialogOpen(false);
    setEditingAssignment(null);
    resetForm();
  };

  const handleDelete = () => {
    if (!deleteAssignmentId) return;
    update("agencyAssignments", (current: AgencyAssignment[]) => current.filter((a) => a.id !== deleteAssignmentId));
    toast.success("Assignment deleted");
    setDeleteAssignmentId(null);
  };

  const handleEdit = (assignment: AgencyAssignment) => {
    setEditingAssignment(assignment);
    setFormData({
      brandId: assignment.brandId,
      agencyId: assignment.agencyId,
      assignmentName: assignment.assignmentName,
      assignedServices: [...assignment.assignedServices],
      scopeOfWork: assignment.scopeOfWork,
      isPrimary: assignment.isPrimary,
      startDate: assignment.startDate,
      endDate: assignment.endDate || "",
      status: assignment.status,
      internalOwner: assignment.internalOwner,
      externalContact: assignment.externalContact,
      notes: assignment.notes,
    });
    setDialogOpen(true);
  };

  const handleNewAssignment = () => {
    setEditingAssignment(null);
    resetForm();
    setDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      brandId: contextBrandId || "",
      agencyId: "",
      assignmentName: "",
      assignedServices: [],
      scopeOfWork: "",
      isPrimary: false,
      startDate: new Date().toISOString().split("T")[0]!,
      endDate: "",
      status: "Active",
      internalOwner: "",
      externalContact: "",
      notes: "",
    });
  };

  return (
    <div className="min-w-0">
      <PageHeader
        title="Brand–Agency Assignments"
        description="Manage which agencies serve which brands. One agency can serve multiple brands; one brand can work with multiple agencies."
        actions={
          <Button size="sm" onClick={handleNewAssignment}>
            <Plus className="size-3.5 mr-1" />
            New Assignment
          </Button>
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-4">
        <Kpi label="Total Assignments" value={String(allAssignments.length)} icon={Users} iconClassName="text-blue-500" />
        <Kpi label="Active" value={String(activeAssignments.length)} icon={Check} iconClassName="text-green-500" />
        <Kpi label="Primary" value={String(primaryCount)} icon={Star} iconClassName="text-yellow-500" hint="Per brand" />
        <Kpi label="Brands with Agencies" value={String(brandsWithAgencies)} icon={Building2} iconClassName="text-purple-500" />
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Input value={query} onChange={(e) => updateSearch({ query: e.target.value })} placeholder="Search assignments, brands, agencies…" className="w-72" />
          <Select value={status} onValueChange={(v) => updateSearch({ status: v })}>
            <SelectTrigger className="w-40"><SelectValue placeholder="All statuses" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {ASSIGNMENT_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filterBrandId} onValueChange={(v) => updateSearch({ brandId: v })}>
            <SelectTrigger className="w-48"><SelectValue placeholder="All brands" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All brands</SelectItem>
              {brands.filter((b) => b.status === "Active").map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filterAgencyId} onValueChange={(v) => updateSearch({ agencyId: v })}>
            <SelectTrigger className="w-48"><SelectValue placeholder="All agencies" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All agencies</SelectItem>
              {agencies.filter((a) => a.status === "Active").map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="rounded-xl border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Assignment</TableHead>
              <TableHead>Brand</TableHead>
              <TableHead>Agency</TableHead>
              <TableHead className="hidden md:table-cell">Services</TableHead>
              <TableHead className="hidden lg:table-cell">Primary</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden lg:table-cell">Dates</TableHead>
              <TableHead className="w-24"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {assignments.map((assignment) => {
              const brand = brands.find((b) => b.id === assignment.brandId);
              const agency = agencies.find((a) => a.id === assignment.agencyId);
              return (
                <TableRow key={assignment.id}>
                  <TableCell>
                    <Link to="/brand/agencies/assignments" search={{ record: assignment.id }} className="font-medium hover:text-primary">{assignment.assignmentName}</Link>
                    <p className="text-xs text-muted-foreground">{assignment.scopeOfWork.slice(0, 80)}{assignment.scopeOfWork.length > 80 ? "…" : ""}</p>
                  </TableCell>
                  <TableCell>{brand?.name || "Unknown Brand"}</TableCell>
                  <TableCell>{agency?.name || "Unknown Agency"}</TableCell>
                  <TableCell className="hidden md:table-cell">{assignment.assignedServices.slice(0, 3).join(", ")}{assignment.assignedServices.length > 3 ? "…" : ""}</TableCell>
                  <TableCell className="hidden lg:table-cell">{assignment.isPrimary ? <Badge variant="default">Primary</Badge> : <Badge variant="secondary">Secondary</Badge>}</TableCell>
                  <TableCell><StatusBadge status={assignment.status} /></TableCell>
                  <TableCell className="hidden lg:table-cell">{fmtDate(assignment.startDate)} – {assignment.endDate ? fmtDate(assignment.endDate) : "Ongoing"}</TableCell>
                  <TableCell className="w-24">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(assignment)} aria-label="Edit assignment"><Edit className="size-3.5" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => setDeleteAssignmentId(assignment.id)} aria-label="Delete assignment" className="text-red-500"><Trash2 className="size-3.5" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {assignments.length === 0 && (
        <EmptyState
          title={allAssignments.length === 0 ? "No assignments yet" : "No assignments match filters"}
          hint={allAssignments.length === 0 ? "Create your first brand–agency assignment to start collaborating." : "Try adjusting your search or filters."}
          action={allAssignments.length === 0 ? { label: "New Assignment", onClick: handleNewAssignment, icon: Plus } : undefined}
        />
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingAssignment ? "Edit Assignment" : "New Assignment"}</DialogTitle>
            <DialogDescription>{editingAssignment ? "Update assignment details and scope." : "Assign an agency to a brand with specific services and scope."}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Brand" required>
                <Select value={formData.brandId} onValueChange={(v) => setFormData({ ...formData, brandId: v })}>
                  <SelectTrigger><SelectValue placeholder="Select brand" /></SelectTrigger>
                  <SelectContent>
                    {brands.filter((b) => b.status === "Active").map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </FormField>
              <FormField label="Agency" required>
                <Select value={formData.agencyId} onValueChange={(v) => setFormData({ ...formData, agencyId: v })}>
                  <SelectTrigger><SelectValue placeholder="Select agency" /></SelectTrigger>
                  <SelectContent>
                    {agencies.filter((a) => a.status === "Active").map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </FormField>
              <FormField label="Assignment Name" required><Input value={formData.assignmentName} onChange={(e) => setFormData({ ...formData, assignmentName: e.target.value })} placeholder="e.g., Paid Media Lead" /></FormField>
              <FormField label="Primary Agency"><div className="flex items-center gap-2"><input type="checkbox" checked={formData.isPrimary} onChange={(e) => setFormData({ ...formData, isPrimary: e.target.checked })} className="size-4 shrink-0" /><Label className="cursor-pointer">This is the primary agency for this brand</Label></div></FormField>
              <FormField label="Start Date" required><Input type="date" value={formData.startDate} onChange={(e) => setFormData({ ...formData, startDate: e.target.value })} /></FormField>
              <FormField label="End Date (optional)"><Input type="date" value={formData.endDate} onChange={(e) => setFormData({ ...formData, endDate: e.target.value })} placeholder="Optional" /></FormField>
              <FormField label="Status" required>
                <Select value={formData.status} onValueChange={(v) => setFormData({ ...formData, status: v as AssignmentStatus })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{ASSIGNMENT_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </FormField>
            </div>
            <FormField label="Assigned Services (comma separated)"><Input value={formData.assignedServices.join(", ")} onChange={(e) => setFormData({ ...formData, assignedServices: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} placeholder="Meta Ads, Google Ads, Strategy" /></FormField>
            <FormField label="Scope of Work"><Textarea value={formData.scopeOfWork} onChange={(e) => setFormData({ ...formData, scopeOfWork: e.target.value })} placeholder="Describe the scope of work for this assignment" rows={3} /></FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Internal Owner (Team Member)"><Input value={formData.internalOwner} onChange={(e) => setFormData({ ...formData, internalOwner: e.target.value })} placeholder="Team member ID" /></FormField>
              <FormField label="External Contact (Agency)"><Input value={formData.externalContact} onChange={(e) => setFormData({ ...formData, externalContact: e.target.value })} placeholder="Agency team member name" /></FormField>
            </div>
            <FormField label="Notes"><Textarea value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} placeholder="Additional notes" rows={2} /></FormField>
            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => { setDialogOpen(false); setEditingAssignment(null); resetForm(); }}>Cancel</Button>
              <Button type="submit">{editingAssignment ? "Save Changes" : "Create Assignment"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Modal open={!!deleteAssignmentId} onOpenChange={(open) => !open && setDeleteAssignmentId(null)} title="Delete Assignment?" description="This action cannot be undone. Related services and contracts will be unlinked.">
        <div className="flex justify-end gap-2 p-4">
          <Button variant="outline" onClick={() => setDeleteAssignmentId(null)}>Cancel</Button>
          <Button variant="destructive" onClick={handleDelete}>Delete Permanently</Button>
        </div>
      </Modal>
    </div>
  );
}

// ============================================================
// SERVICES & CONTRACTS
// ============================================================

export interface ServicesContractsSearchParams {
  query?: string;
  type?: "services" | "contracts";
  status?: string;
  brandId?: string;
  agencyId?: string;
}

export function ServicesContracts() {
  const { isValid } = useBrandMarketing();
  const navigate = useNavigate();
  const search = useSearch({ from: "/brand/agencies/services-contracts" });
  const { update, agencyServices: allServices, agencyContracts: allContracts, agencies, brands, agencyAssignments } = useDemo();
  const b = useBrand();

  if (!isValid) {
    return (
      <div className="min-w-0">
        <PageHeader title="Services & Contracts" description="Manage agency services and contracts." />
        <EmptyState title="No Valid Brand Context" hint="Please select a workspace that has a brand association configured." />
      </div>
    );
  }

  const query = search.query || "";
  const type = (search.type as "services" | "contracts") || "services";
  const status = search.status || "all";
  const filterBrandId = search.brandId || "all";
  const filterAgencyId = search.agencyId || "all";

  const services = useMemo(() => allServices.filter((s) => {
    if (status !== "all" && s.status !== status) return false;
    if (filterBrandId !== "all" && s.brandId !== filterBrandId) return false;
    if (filterAgencyId !== "all" && s.agencyId !== filterAgencyId) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      if (!s.serviceName.toLowerCase().includes(q) && !s.description.toLowerCase().includes(q) && !s.category.toLowerCase().includes(q)) return false;
    }
    return true;
  }), [allServices, query, status, filterBrandId, filterAgencyId]);

  const contracts = useMemo(() => allContracts.filter((c) => {
    if (status !== "all" && c.status !== status) return false;
    if (filterBrandId !== "all" && c.brandId !== filterBrandId) return false;
    if (filterAgencyId !== "all" && c.agencyId !== filterAgencyId) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      if (!c.title.toLowerCase().includes(q) && !c.reference.toLowerCase().includes(q) && !c.type.toLowerCase().includes(q)) return false;
    }
    return true;
  }), [allContracts, query, status, filterBrandId, filterAgencyId]);

  const activeServices = allServices.filter((s) => s.status === "Active").length;
  const activeContracts = allContracts.filter((c) => c.status === "Active").length;
  const expiringSoon = allContracts.filter((c) => c.status === "Expiring Soon").length;
  const expired = allContracts.filter((c) => c.status === "Expired").length;

  const updateSearch = (patch: Partial<ServicesContractsSearchParams>) => {
    void navigate({
      to: `/brand/agencies/services-contracts`,
      search: (prev) => {
        const next = { ...prev, ...patch };
        Object.keys(next).forEach((key) => { if (!next[key as keyof ServicesContractsSearchParams]) delete next[key as keyof ServicesContractsSearchParams]; });
        return next;
      },
      replace: true,
    });
  };

  const admin = can(b.role, "admin");
  const [serviceDialogOpen, setServiceDialogOpen] = useState(false);
  const [editingService, setEditingService] = useState<typeof allServices[0] | null>(null);
  const [contractDialogOpen, setContractDialogOpen] = useState(false);
  const [editingContract, setEditingContract] = useState<typeof allContracts[0] | null>(null);
  const [deleteServiceId, setDeleteServiceId] = useState<string | null>(null);
  const [deleteContractId, setDeleteContractId] = useState<string | null>(null);

  const [serviceFormData, setServiceFormData] = useState({
    agencyId: "",
    brandId: "",
    assignmentId: "",
    serviceName: "",
    description: "",
    category: "Paid Media",
    deliveryFrequency: "Ongoing",
    scope: "",
    status: "Active" as ServiceStatus,
  });

  const [contractFormData, setContractFormData] = useState({
    agencyId: "",
    brandId: "",
    assignmentId: "",
    title: "",
    reference: "",
    type: "SOW" as ContractType,
    startDate: new Date().toISOString().split("T")[0]!,
    endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]!,
    renewalDate: "",
    noticePeriod: "60 days",
    status: "Draft" as ContractStatus,
    documentRef: "",
    internalOwner: "",
    notes: "",
  });

  const handleServiceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingService) {
      update("agencyServices", (current: typeof allServices) => current.map((s) => s.id === editingService.id ? { ...s, ...serviceFormData, updatedAt: new Date().toISOString() } : s));
      toast.success("Service updated");
    } else {
      const newService = { id: `svc${Date.now()}`, ...serviceFormData, createdBy: "demo-user-1", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      update("agencyServices", (current: typeof allServices) => [...current, newService]);
      toast.success("Service created");
    }
    setServiceDialogOpen(false);
    setEditingService(null);
    resetServiceForm();
  };

  const handleContractSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingContract) {
      update("agencyContracts", (current: typeof allContracts) => current.map((c) => c.id === editingContract.id ? { ...c, ...contractFormData, updatedAt: new Date().toISOString() } : c));
      toast.success("Contract updated");
    } else {
      const newContract = { id: `ctr${Date.now()}`, ...contractFormData, createdBy: "demo-user-1", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      update("agencyContracts", (current: typeof allContracts) => [...current, newContract]);
      toast.success("Contract created");
    }
    setContractDialogOpen(false);
    setEditingContract(null);
    resetContractForm();
  };

  const handleServiceDelete = () => { if (!deleteServiceId) return; update("agencyServices", (current: typeof allServices) => current.filter((s) => s.id !== deleteServiceId)); toast.success("Service deleted"); setDeleteServiceId(null); };
  const handleContractDelete = () => { if (!deleteContractId) return; update("agencyContracts", (current: typeof allContracts) => current.filter((c) => c.id !== deleteContractId)); toast.success("Contract deleted"); setDeleteContractId(null); };

  const handleServiceEdit = (service: typeof allServices[0]) => { setEditingService(service); setServiceFormData({ agencyId: service.agencyId, brandId: service.brandId, assignmentId: service.assignmentId, serviceName: service.serviceName, description: service.description, category: service.category, deliveryFrequency: service.deliveryFrequency, scope: service.scope, status: service.status }); setServiceDialogOpen(true); };
  const handleContractEdit = (contract: typeof allContracts[0]) => { setEditingContract(contract); setContractFormData({ agencyId: contract.agencyId, brandId: contract.brandId, assignmentId: contract.assignmentId, title: contract.title, reference: contract.reference, type: contract.type, startDate: contract.startDate, endDate: contract.endDate, renewalDate: contract.renewalDate || "", noticePeriod: contract.noticePeriod, status: contract.status, documentRef: contract.documentRef, internalOwner: contract.internalOwner, notes: contract.notes }); setContractDialogOpen(true); };

  const handleNewService = () => { setEditingService(null); resetServiceForm(); setServiceDialogOpen(true); };
  const handleNewContract = () => { setEditingContract(null); resetContractForm(); setContractDialogOpen(true); };

  const resetServiceForm = () => setServiceFormData({ agencyId: "", brandId: "", assignmentId: "", serviceName: "", description: "", category: "Paid Media", deliveryFrequency: "Ongoing", scope: "", status: "Active" });
  const resetContractForm = () => setContractFormData({ agencyId: "", brandId: "", assignmentId: "", title: "", reference: "", type: "SOW", startDate: new Date().toISOString().split("T")[0]!, endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]!, renewalDate: "", noticePeriod: "60 days", status: "Draft", documentRef: "", internalOwner: "", notes: "" });

  const activeAssignments = agencyAssignments.filter((a) => a.status === "Active");

  return (
    <div className="min-w-0">
      <PageHeader
        title="Services & Contracts"
        description="Manage agency services, deliverables, and contractual agreements."
        actions={
          <div className="flex gap-2">
            <Button size="sm" onClick={handleNewService}><Plus className="size-3.5 mr-1" />Add Service</Button>
            <Button size="sm" onClick={handleNewContract}><Plus className="size-3.5 mr-1" />Add Contract</Button>
          </div>
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-4">
        <Kpi label="Active Services" value={String(activeServices)} icon={Target} iconClassName="text-blue-500" />
        <Kpi label="Active Contracts" value={String(activeContracts)} icon={FileText} iconClassName="text-green-500" />
        <Kpi label="Expiring Soon" value={String(expiringSoon)} icon={Calendar} iconClassName="text-yellow-500" hint="Alert" />
        <Kpi label="Expired" value={String(expired)} icon={X} iconClassName="text-red-500" />
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 border-b pb-1">
          {["services", "contracts"].map((v) => (
            <Button key={v} variant={type === v ? "default" : "outline"} size="sm" onClick={() => updateSearch({ type: v === "services" ? "services" : "contracts" })}>
              {v.charAt(0).toUpperCase() + v.slice(1)} <span className="ml-1 rounded bg-muted px-1.5 py-0.5 text-[10px]">{type === "services" ? services.length : contracts.length}</span>
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input value={query} onChange={(e) => updateSearch({ query: e.target.value })} placeholder="Search services, contracts…" className="w-72" />
          <Select value={status} onValueChange={(v) => updateSearch({ status: v })}>
            <SelectTrigger className="w-40"><SelectValue placeholder="All statuses" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {type === "services" ? SERVICE_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>) : CONTRACT_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filterBrandId} onValueChange={(v) => updateSearch({ brandId: v })}>
            <SelectTrigger className="w-48"><SelectValue placeholder="All brands" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All brands</SelectItem>
              {brands.filter((b) => b.status === "Active").map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filterAgencyId} onValueChange={(v) => updateSearch({ agencyId: v })}>
            <SelectTrigger className="w-48"><SelectValue placeholder="All agencies" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All agencies</SelectItem>
              {agencies.filter((a) => a.status === "Active").map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {type === "services" ? (
        <div className="rounded-xl border bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Service</TableHead>
                <TableHead>Agency</TableHead>
                <TableHead>Brand</TableHead>
                <TableHead className="hidden md:table-cell">Category</TableHead>
                <TableHead className="hidden lg:table-cell">Frequency</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-24"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {services.map((service) => {
                const agency = agencies.find((a) => a.id === service.agencyId);
                const brand = brands.find((b) => b.id === service.brandId);
                return (
                  <TableRow key={service.id}>
                    <TableCell>
                      <Link to="/brand/agencies/services-contracts" search={{ record: service.id }} className="font-medium hover:text-primary">{service.serviceName}</Link>
                      <p className="text-xs text-muted-foreground">{service.description.slice(0, 60)}…</p>
                    </TableCell>
                    <TableCell>{agency?.name || "Unknown"}</TableCell>
                    <TableCell>{brand?.name || "Unknown"}</TableCell>
                    <TableCell className="hidden md:table-cell"><Badge variant="secondary">{service.category}</Badge></TableCell>
                    <TableCell className="hidden lg:table-cell">{service.deliveryFrequency}</TableCell>
                    <TableCell><StatusBadge status={service.status} /></TableCell>
                    <TableCell className="w-24">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => handleServiceEdit(service)} aria-label="Edit service"><Edit className="size-3.5" /></Button>
                        <Button variant="ghost" size="icon" onClick={() => setDeleteServiceId(service.id)} aria-label="Delete service" className="text-red-500"><Trash2 className="size-3.5" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="rounded-xl border bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Contract</TableHead>
                <TableHead>Agency</TableHead>
                <TableHead>Brand</TableHead>
                <TableHead className="hidden md:table-cell">Type</TableHead>
                <TableHead className="hidden lg:table-cell">Reference</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden lg:table-cell">End Date</TableHead>
                <TableHead className="w-24"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {contracts.map((contract) => {
                const agency = agencies.find((a) => a.id === contract.agencyId);
                const brand = brands.find((b) => b.id === contract.brandId);
                return (
                  <TableRow key={contract.id}>
                    <TableCell>
                      <Link to="/brand/agencies/services-contracts" search={{ record: contract.id }} className="font-medium hover:text-primary">{contract.title}</Link>
                      <p className="text-xs text-muted-foreground">{contract.reference}</p>
                    </TableCell>
                    <TableCell>{agency?.name || "Unknown"}</TableCell>
                    <TableCell>{brand?.name || "Unknown"}</TableCell>
                    <TableCell className="hidden md:table-cell"><Badge variant="secondary">{contract.type}</Badge></TableCell>
                    <TableCell className="hidden lg:table-cell">{contract.reference}</TableCell>
                    <TableCell><StatusBadge status={contract.status} /></TableCell>
                    <TableCell className="hidden lg:table-cell">{fmtDate(contract.endDate)}</TableCell>
                    <TableCell className="w-24">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => handleContractEdit(contract)} aria-label="Edit contract"><Edit className="size-3.5" /></Button>
                        <Button variant="ghost" size="icon" onClick={() => setDeleteContractId(contract.id)} aria-label="Delete contract" className="text-red-500"><Trash2 className="size-3.5" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {(type === "services" ? services : contracts).length === 0 && (
        <EmptyState
          title={(type === "services" ? allServices : allContracts).length === 0 ? `No ${type} yet` : `No ${type} match filters`}
          hint={(type === "services" ? allServices : allContracts).length === 0 ? `Create your first ${type.slice(0, -1)} to start tracking.` : "Try adjusting your search or filters."}
          action={(type === "services" ? allServices : allContracts).length === 0 ? { label: `Add ${type.slice(0, -1)}`, onClick: type === "services" ? handleNewService : handleNewContract, icon: Plus } : undefined}
        />
      )}

      {/* Service Dialog */}
      <Dialog open={serviceDialogOpen} onOpenChange={setServiceDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingService ? "Edit Service" : "Add Service"}</DialogTitle>
            <DialogDescription>{editingService ? "Update service details and scope." : "Define a new agency service for a brand assignment."}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleServiceSubmit} className="space-y-4 p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Agency" required>
                <Select value={serviceFormData.agencyId} onValueChange={(v) => setServiceFormData({ ...serviceFormData, agencyId: v })}>
                  <SelectTrigger><SelectValue placeholder="Select agency" /></SelectTrigger>
                  <SelectContent>{agencies.filter((a) => a.status === "Active").map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent>
                </Select>
              </FormField>
              <FormField label="Brand" required>
                <Select value={serviceFormData.brandId} onValueChange={(v) => setServiceFormData({ ...serviceFormData, brandId: v })}>
                  <SelectTrigger><SelectValue placeholder="Select brand" /></SelectTrigger>
                  <SelectContent>{brands.filter((b) => b.status === "Active").map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}</SelectContent>
                </Select>
              </FormField>
              <FormField label="Assignment (optional)">
                <Select value={serviceFormData.assignmentId} onValueChange={(v) => setServiceFormData({ ...serviceFormData, assignmentId: v })}>
                  <SelectTrigger><SelectValue placeholder="Link to assignment" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">No assignment</SelectItem>
                    {activeAssignments.map((a) => {
                      const agency = agencies.find((ag) => ag.id === a.agencyId);
                      const brand = brands.find((b) => b.id === a.brandId);
                      return <SelectItem key={a.id} value={a.id}>{agency?.name} → {brand?.name} ({a.assignmentName})</SelectItem>;
                    })}
                  </SelectContent>
                </Select>
              </FormField>
              <FormField label="Category" required>
                <Select value={serviceFormData.category} onValueChange={(v) => setServiceFormData({ ...serviceFormData, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{SERVICE_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </FormField>
              <FormField label="Service Name" required><Input value={serviceFormData.serviceName} onChange={(e) => setServiceFormData({ ...serviceFormData, serviceName: e.target.value })} placeholder="e.g., Meta Ads Management" /></FormField>
              <FormField label="Delivery Frequency"><Input value={serviceFormData.deliveryFrequency} onChange={(e) => setServiceFormData({ ...serviceFormData, deliveryFrequency: e.target.value })} placeholder="Ongoing, Monthly, Quarterly" /></FormField>
              <FormField label="Status" required>
                <Select value={serviceFormData.status} onValueChange={(v) => setServiceFormData({ ...serviceFormData, status: v as ServiceStatus })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{SERVICE_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </FormField>
            </div>
            <FormField label="Description"><Textarea value={serviceFormData.description} onChange={(e) => setServiceFormData({ ...serviceFormData, description: e.target.value })} placeholder="Service description and deliverables" rows={3} /></FormField>
            <FormField label="Scope"><Textarea value={serviceFormData.scope} onChange={(e) => setServiceFormData({ ...serviceFormData, scope: e.target.value })} placeholder="Detailed scope of work" rows={2} /></FormField>
            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => { setServiceDialogOpen(false); setEditingService(null); resetServiceForm(); }}>Cancel</Button>
              <Button type="submit">{editingService ? "Save Changes" : "Create Service"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Contract Dialog */}
      <Dialog open={contractDialogOpen} onOpenChange={setContractDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingContract ? "Edit Contract" : "Add Contract"}</DialogTitle>
            <DialogDescription>{editingContract ? "Update contract details and terms." : "Create a new agency contract for a brand assignment."}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleContractSubmit} className="space-y-4 p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Agency" required>
                <Select value={contractFormData.agencyId} onValueChange={(v) => setContractFormData({ ...contractFormData, agencyId: v })}>
                  <SelectTrigger><SelectValue placeholder="Select agency" /></SelectTrigger>
                  <SelectContent>{agencies.filter((a) => a.status === "Active").map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent>
                </Select>
              </FormField>
              <FormField label="Brand" required>
                <Select value={contractFormData.brandId} onValueChange={(v) => setContractFormData({ ...contractFormData, brandId: v })}>
                  <SelectTrigger><SelectValue placeholder="Select brand" /></SelectTrigger>
                  <SelectContent>{brands.filter((b) => b.status === "Active").map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}</SelectContent>
                </Select>
              </FormField>
              <FormField label="Assignment (optional)">
                <Select value={contractFormData.assignmentId} onValueChange={(v) => setContractFormData({ ...contractFormData, assignmentId: v })}>
                  <SelectTrigger><SelectValue placeholder="Link to assignment" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">No assignment</SelectItem>
                    {activeAssignments.map((a) => {
                      const agency = agencies.find((ag) => ag.id === a.agencyId);
                      const brand = brands.find((b) => b.id === a.brandId);
                      return <SelectItem key={a.id} value={a.id}>{agency?.name} → {brand?.name} ({a.assignmentName})</SelectItem>;
                    })}
                  </SelectContent>
                </Select>
              </FormField>
              <FormField label="Type" required>
                <Select value={contractFormData.type} onValueChange={(v) => setContractFormData({ ...contractFormData, type: v as ContractType })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{CONTRACT_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </FormField>
              <FormField label="Contract Title" required><Input value={contractFormData.title} onChange={(e) => setContractFormData({ ...contractFormData, title: e.target.value })} placeholder="e.g., Northwind MSA 2026" /></FormField>
              <FormField label="Reference" required><Input value={contractFormData.reference} onChange={(e) => setContractFormData({ ...contractFormData, reference: e.target.value })} placeholder="e.g., NW-MSA-2026-001" /></FormField>
              <FormField label="Start Date" required><Input type="date" value={contractFormData.startDate} onChange={(e) => setContractFormData({ ...contractFormData, startDate: e.target.value })} /></FormField>
              <FormField label="End Date" required><Input type="date" value={contractFormData.endDate} onChange={(e) => setContractFormData({ ...contractFormData, endDate: e.target.value })} /></FormField>
              <FormField label="Renewal Date (optional)"><Input type="date" value={contractFormData.renewalDate} onChange={(e) => setContractFormData({ ...contractFormData, renewalDate: e.target.value })} placeholder="Optional" /></FormField>
              <FormField label="Notice Period" required>
                <Select value={contractFormData.noticePeriod} onValueChange={(v) => setContractFormData({ ...contractFormData, noticePeriod: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{NOTICE_PERIODS.map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}</SelectContent>
                </Select>
              </FormField>
              <FormField label="Status" required>
                <Select value={contractFormData.status} onValueChange={(v) => setContractFormData({ ...contractFormData, status: v as ContractStatus })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{CONTRACT_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </FormField>
            </div>
            <FormField label="Document Reference"><Input value={contractFormData.documentRef} onChange={(e) => setContractFormData({ ...contractFormData, documentRef: e.target.value })} placeholder="e.g., Northwind_MSA.pdf" /></FormField>
            <FormField label="Internal Owner"><Input value={contractFormData.internalOwner} onChange={(e) => setContractFormData({ ...contractFormData, internalOwner: e.target.value })} placeholder="Team member ID" /></FormField>
            <FormField label="Notes"><Textarea value={contractFormData.notes} onChange={(e) => setContractFormData({ ...contractFormData, notes: e.target.value })} placeholder="Contract notes and special terms" rows={2} /></FormField>
            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => { setContractDialogOpen(false); setEditingContract(null); resetContractForm(); }}>Cancel</Button>
              <Button type="submit">{editingContract ? "Save Changes" : "Create Contract"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Modal open={!!deleteServiceId} onOpenChange={(open) => !open && setDeleteServiceId(null)} title="Delete Service?" description="This action cannot be undone.">
        <div className="flex justify-end gap-2 p-4"><Button variant="outline" onClick={() => setDeleteServiceId(null)}>Cancel</Button><Button variant="destructive" onClick={handleServiceDelete}>Delete Permanently</Button></div>
      </Modal>

      <Modal open={!!deleteContractId} onOpenChange={(open) => !open && setDeleteContractId(null)} title="Delete Contract?" description="This action cannot be undone.">
        <div className="flex justify-end gap-2 p-4"><Button variant="outline" onClick={() => setDeleteContractId(null)}>Cancel</Button><Button variant="destructive" onClick={handleContractDelete}>Delete Permanently</Button></div>
      </Modal>
    </div>
  );
}

// ============================================================
// DELIVERABLES (integrated with existing Task system)
// ============================================================

export interface DeliverablesSearchParams {
  query?: string;
  status?: string;
  deliverableStatus?: string;
  brandId?: string;
  agencyId?: string;
  assignmentId?: string;
  dueFrom?: string;
  dueTo?: string;
}

export function AgencyDeliverables() {
  const { isValid, brandId: contextBrandId } = useBrandMarketing();
  const navigate = useNavigate();
  const search = useSearch({ from: "/brand/agencies/deliverables" });
  const { update, tasks: allTasks, agencies, brands, agencyAssignments } = useDemo();
  const b = useBrand();

  if (!isValid) {
    return (
      <div className="min-w-0">
        <PageHeader title="Agency Deliverables" description="Track agency deliverables linked to existing tasks." />
        <EmptyState title="No Valid Brand Context" hint="Please select a workspace that has a brand association configured." />
      </div>
    );
  }

  const query = search.query || "";
  const status = search.status || "all";
  const deliverableStatus = search.deliverableStatus || "all";
  const filterBrandId = search.brandId || "all";
  const filterAgencyId = search.agencyId || "all";
  const filterAssignmentId = search.assignmentId || "all";

  // Deliverables are tasks with isAgencyDeliverable flag
  const deliverables = useMemo(() => allTasks.filter((t) => t.isAgencyDeliverable), [allTasks]);

  const filteredDeliverables = useMemo(() => deliverables.filter((d) => {
    if (status !== "all" && d.status !== status) return false;
    if (deliverableStatus !== "all" && d.deliverableStatus !== deliverableStatus) return false;
    if (filterBrandId !== "all" && d.brandId !== filterBrandId) return false;
    if (filterAgencyId !== "all" && d.agencyId !== filterAgencyId) return false;
    if (filterAssignmentId !== "all" && d.assignmentId !== filterAssignmentId) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      const agency = agencies.find((a) => a.id === d.agencyId);
      const brand = brands.find((b) => b.id === d.brandId);
      if (!d.title.toLowerCase().includes(q) &&
          !agency?.name.toLowerCase().includes(q) &&
          !brand?.name.toLowerCase().includes(q)) return false;
    }
    return true;
  }), [deliverables, query, status, deliverableStatus, filterBrandId, filterAgencyId, filterAssignmentId]);

  const sortedDeliverables = useMemo(() =>
    [...filteredDeliverables].sort((a, b) => new Date(a.due).getTime() - new Date(b.due).getTime()),
    [filteredDeliverables]
  );

  // KPIs
  const totalCount = deliverables.length;
  const pendingCount = deliverables.filter((d) => d.status === "Not Started").length;
  const inProgressCount = deliverables.filter((d) => d.status === "In Progress").length;
  const reviewCount = deliverables.filter((d) => d.status === "Review").length;
  const completedCount = deliverables.filter((d) => d.status === "Completed").length;
  const overdueCount = deliverables.filter((d) => d.status !== "Completed" && new Date(d.due) < new Date()).length;

  const submittedCount = deliverables.filter((d) => d.deliverableStatus === "Submitted").length;
  const underReviewCount = deliverables.filter((d) => d.deliverableStatus === "Under Review").length;
  const approvedCount = deliverables.filter((d) => d.deliverableStatus === "Approved").length;
  const changesRequestedCount = deliverables.filter((d) => d.deliverableStatus === "Changes Requested").length;
  const rejectedCount = deliverables.filter((d) => d.deliverableStatus === "Rejected").length;

  const admin = can(b.role, "admin");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingDeliverable, setEditingDeliverable] = useState<typeof allTasks[0] | null>(null);
  const [deleteDeliverableId, setDeleteDeliverableId] = useState<string | null>(null);
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false);
  const [reviewingDeliverable, setReviewingDeliverable] = useState<typeof allTasks[0] | null>(null);
  const [reviewAction, setReviewAction] = useState<"approve" | "request_changes" | "reject" | null>(null);
  const [reviewComments, setReviewComments] = useState("");

  const [formData, setFormData] = useState({
    title: "",
    clientId: "",
    assignee: "",
    status: "Not Started" as "Not Started" | "In Progress" | "Review" | "Completed",
    priority: "Medium" as "Low" | "Medium" | "High" | "Urgent",
    due: new Date().toISOString().split("T")[0]!,
    project: "Agency deliverable",
    isAgencyDeliverable: true,
    agencyId: "",
    brandId: "",
    assignmentId: "",
    deliverableStatus: "Draft" as "Draft" | "Submitted" | "Under Review" | "Approved" | "Changes Requested" | "Rejected",
  });

  const updateSearch = (patch: Partial<DeliverablesSearchParams>) => {
    void navigate({
      to: `/brand/agencies/deliverables`,
      search: (prev) => {
        const next = { ...prev, ...patch };
        Object.keys(next).forEach((key) => {
          if (!next[key as keyof DeliverablesSearchParams]) delete next[key as keyof DeliverablesSearchParams];
        });
        return next;
      },
      replace: true,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingDeliverable) {
      update("tasks", (current: typeof allTasks) =>
        current.map((t) =>
          t.id === editingDeliverable.id ? { ...t, ...formData, updatedAt: new Date().toISOString() } : t
        )
      );
      toast.success("Deliverable updated");
    } else {
      const newDeliverable = {
        id: `td${Date.now()}`,
        ...formData,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      update("tasks", (current: typeof allTasks) => [...current, newDeliverable]);
      toast.success("Deliverable created");
    }
    setDialogOpen(false);
    setEditingDeliverable(null);
    resetForm();
  };

  const handleDelete = () => {
    if (!deleteDeliverableId) return;
    update("tasks", (current: typeof allTasks) => current.filter((t) => t.id !== deleteDeliverableId));
    toast.success("Deliverable deleted");
    setDeleteDeliverableId(null);
  };

  const handleEdit = (deliverable: typeof allTasks[0]) => {
    setEditingDeliverable(deliverable);
    setFormData({
      title: deliverable.title,
      clientId: deliverable.clientId || "",
      assignee: deliverable.assignee,
      status: deliverable.status,
      priority: deliverable.priority,
      due: deliverable.due,
      project: deliverable.project,
      isAgencyDeliverable: true,
      agencyId: deliverable.agencyId || "",
      brandId: deliverable.brandId || "",
      assignmentId: deliverable.assignmentId || "",
      deliverableStatus: deliverable.deliverableStatus || "Draft",
    });
    setDialogOpen(true);
  };

  const handleNewDeliverable = () => {
    setEditingDeliverable(null);
    resetForm();
    setDialogOpen(true);
  };

  const handleOpenReview = (deliverable: typeof allTasks[0], action: "approve" | "request_changes" | "reject") => {
    setReviewingDeliverable(deliverable);
    setReviewAction(action);
    setReviewComments("");
    setReviewDialogOpen(true);
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewingDeliverable || !reviewAction) return;

    const updates: Partial<typeof allTasks[0]> = {
      deliverableStatus: reviewAction === "approve" ? "Approved" : reviewAction === "request_changes" ? "Changes Requested" : "Rejected",
      reviewedAt: new Date().toISOString(),
      reviewedBy: "demo-user-1",
      reviewComments,
      updatedAt: new Date().toISOString(),
    };

    if (reviewAction === "approve") {
      updates.status = "Completed";
    } else if (reviewAction === "request_changes") {
      updates.status = "In Progress";
    }

    update("tasks", (current: typeof allTasks) =>
      current.map((t) =>
        t.id === reviewingDeliverable!.id ? { ...t, ...updates } : t
      )
    );

    toast.success(`Deliverable ${reviewAction === "approve" ? "approved" : reviewAction === "request_changes" ? "marked for changes" : "rejected"}`);
    setReviewDialogOpen(false);
    setReviewingDeliverable(null);
    setReviewAction(null);
    setReviewComments("");
  };

  const resetForm = () => {
    setFormData({
      title: "",
      clientId: contextBrandId || "",
      assignee: "",
      status: "Not Started",
      priority: "Medium",
      due: new Date().toISOString().split("T")[0]!,
      project: "Agency deliverable",
      isAgencyDeliverable: true,
      agencyId: "",
      brandId: "",
      assignmentId: "",
      deliverableStatus: "Draft",
    });
  };

  // Get unique brands and agencies from deliverables
  const deliverableBrands = useMemo(() => {
    const brandIds = new Set(deliverables.map((d) => d.brandId).filter(Boolean));
    return brands.filter((b) => brandIds.has(b.id));
  }, [deliverables, brands]);

  const deliverableAgencies = useMemo(() => {
    const agencyIds = new Set(deliverables.map((d) => d.agencyId).filter(Boolean));
    return agencies.filter((a) => agencyIds.has(a.id));
  }, [deliverables, agencies]);

  const deliverableAssignments = useMemo(() => {
    const assignmentIds = new Set(deliverables.map((d) => d.assignmentId).filter(Boolean));
    return agencyAssignments.filter((a) => assignmentIds.has(a.id));
  }, [deliverables, agencyAssignments]);

  return (
    <div className="min-w-0">
      <PageHeader
        title="Agency Deliverables"
        description="Track deliverables from agencies. Linked to existing task records with full workflow support."
        actions={
          <Button size="sm" onClick={handleNewDeliverable}>
            <Plus className="size-3.5 mr-1" />
            New Deliverable
          </Button>
        }
      />

      {/* KPIs */}
      <div className="mb-6 grid gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7">
        <Kpi label="Total" value={String(totalCount)} icon={ClipboardList} iconClassName="text-blue-500" />
        <Kpi label="Pending" value={String(pendingCount)} icon={Clock} iconClassName="text-gray-500" hint={pendingCount > 0 ? "Draft" : "—"} />
        <Kpi label="In Progress" value={String(inProgressCount)} icon={Loader} iconClassName="text-blue-500" />
        <Kpi label="In Review" value={String(reviewCount)} icon={Eye} iconClassName="text-yellow-500" />
        <Kpi label="Completed" value={String(completedCount)} icon={CheckCircle2} iconClassName="text-green-500" />
        <Kpi label="Overdue" value={String(overdueCount)} icon={AlertTriangle} iconClassName="text-red-500" hint={overdueCount > 0 ? "Attention" : "Clear"} />
      </div>

      {/* Deliverable Status KPIs */}
      <div className="mb-6 grid gap-3 sm:grid-cols-3 md:grid-cols-6">
        <Kpi label="Draft" value={String(deliverables.filter(d => d.deliverableStatus === "Draft").length)} icon={FileText} iconClassName="text-gray-500" />
        <Kpi label="Submitted" value={String(submittedCount)} icon={Send} iconClassName="text-blue-500" />
        <Kpi label="Under Review" value={String(underReviewCount)} icon={Eye} iconClassName="text-yellow-500" />
        <Kpi label="Approved" value={String(approvedCount)} icon={CheckCircle2} iconClassName="text-green-500" />
        <Kpi label="Changes Req." value={String(changesRequestedCount)} icon={RotateCcw} iconClassName="text-orange-500" />
        <Kpi label="Rejected" value={String(rejectedCount)} icon={XCircle} iconClassName="text-red-500" />
      </div>

      {/* Filters */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={query}
            onChange={(e) => updateSearch({ query: e.target.value })}
            placeholder="Search deliverables, agencies, brands…"
            className="w-72"
          />
          <Select value={status} onValueChange={(v) => updateSearch({ status: v })}>
            <SelectTrigger className="w-36"><SelectValue placeholder="Task Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              {["Not Started", "In Progress", "Review", "Completed"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={deliverableStatus} onValueChange={(v) => updateSearch({ deliverableStatus: v })}>
            <SelectTrigger className="w-40"><SelectValue placeholder="Deliverable Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              {["Draft", "Submitted", "Under Review", "Approved", "Changes Requested", "Rejected"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filterBrandId} onValueChange={(v) => updateSearch({ brandId: v })}>
            <SelectTrigger className="w-44"><SelectValue placeholder="Brand" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All brands</SelectItem>
              {deliverableBrands.map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filterAgencyId} onValueChange={(v) => updateSearch({ agencyId: v })}>
            <SelectTrigger className="w-44"><SelectValue placeholder="Agency" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All agencies</SelectItem>
              {deliverableAgencies.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filterAssignmentId} onValueChange={(v) => updateSearch({ assignmentId: v })}>
            <SelectTrigger className="w-48"><SelectValue placeholder="Assignment" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All assignments</SelectItem>
              {deliverableAssignments.map((a) => {
                const agency = agencies.find((ag) => ag.id === a.agencyId);
                const brand = brands.find((b) => b.id === a.brandId);
                return <SelectItem key={a.id} value={a.id}>{agency?.name} → {brand?.name} ({a.assignmentName})</SelectItem>;
              })}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Deliverables Table */}
      <div className="rounded-xl border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Deliverable</TableHead>
              <TableHead>Agency</TableHead>
              <TableHead>Brand</TableHead>
              <TableHead className="hidden md:table-cell">Assignment</TableHead>
              <TableHead>Task Status</TableHead>
              <TableHead>Deliverable Status</TableHead>
              <TableHead className="hidden lg:table-cell">Assignee</TableHead>
              <TableHead>Due</TableHead>
              <TableHead className="w-32"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedDeliverables.map((deliverable) => {
              const agency = agencies.find((a) => a.id === deliverable.agencyId);
              const brand = brands.find((b) => b.id === deliverable.brandId);
              const assignment = agencyAssignments.find((a) => a.id === deliverable.assignmentId);
              const isOverdue = deliverable.status !== "Completed" && new Date(deliverable.due) < new Date();

              return (
                <TableRow key={deliverable.id} className={isOverdue && deliverable.status !== "Completed" ? "bg-destructive/5" : ""}>
                  <TableCell>
                    <Link to="/projects" search={{ task: deliverable.id }} className="font-medium hover:text-primary">{deliverable.title}</Link>
                    <p className="text-xs text-muted-foreground">{deliverable.project}</p>
                  </TableCell>
                  <TableCell>{agency?.name || "—"}</TableCell>
                  <TableCell>{brand?.name || "—"}</TableCell>
                  <TableCell className="hidden md:table-cell">{assignment?.assignmentName || "—"}</TableCell>
                  <TableCell><StatusBadge status={deliverable.status} /></TableCell>
                  <TableCell>
                    <StatusBadge status={deliverable.deliverableStatus || "Draft"} />
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">{deliverable.assignee}</TableCell>
                  <TableCell className={isOverdue && deliverable.status !== "Completed" ? "text-destructive font-medium" : ""}>
                    {fmtDate(deliverable.due)}
                    {isOverdue && deliverable.status !== "Completed" && <span className="ml-1 text-xs">(overdue)</span>}
                  </TableCell>
                  <TableCell className="w-32">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(deliverable)} aria-label="Edit deliverable"><Edit className="size-3.5" /></Button>
                      {deliverable.deliverableStatus !== "Approved" && deliverable.deliverableStatus !== "Rejected" && (
                        <>
                          <Button variant="ghost" size="icon" onClick={() => handleOpenReview(deliverable, "approve")} aria-label="Approve" className="text-green-600"><CheckCircle2 className="size-3.5" /></Button>
                          <Button variant="ghost" size="icon" onClick={() => handleOpenReview(deliverable, "request_changes")} aria-label="Request changes" className="text-orange-600"><RotateCcw className="size-3.5" /></Button>
                          <Button variant="ghost" size="icon" onClick={() => handleOpenReview(deliverable, "reject")} aria-label="Reject" className="text-red-600"><XCircle className="size-3.5" /></Button>
                        </>
                      )}
                      <Button variant="ghost" size="icon" onClick={() => setDeleteDeliverableId(deliverable.id)} aria-label="Delete deliverable" className="text-red-500"><Trash2 className="size-3.5" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {sortedDeliverables.length === 0 && (
        <EmptyState
          title={deliverables.length === 0 ? "No deliverables yet" : "No deliverables match filters"}
          hint={deliverables.length === 0 ? "Create your first agency deliverable to start tracking." : "Try adjusting your search or filters."}
          action={deliverables.length === 0 ? { label: "New Deliverable", onClick: handleNewDeliverable, icon: Plus } : undefined}
        />
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingDeliverable ? "Edit Deliverable" : "New Agency Deliverable"}</DialogTitle>
            <DialogDescription>{editingDeliverable ? "Update deliverable details and assignment." : "Create a new agency deliverable linked to an existing task record."}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Title" required><Input value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} placeholder="e.g., Q1 Creative Concepts" /></FormField>
              <FormField label="Brand" required>
                <Select value={formData.brandId} onValueChange={(v) => setFormData({ ...formData, brandId: v })}>
                  <SelectTrigger><SelectValue placeholder="Select brand" /></SelectTrigger>
                  <SelectContent>{brands.filter((b) => b.status === "Active").map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}</SelectContent>
                </Select>
              </FormField>
              <FormField label="Agency" required>
                <Select value={formData.agencyId} onValueChange={(v) => setFormData({ ...formData, agencyId: v })}>
                  <SelectTrigger><SelectValue placeholder="Select agency" /></SelectTrigger>
                  <SelectContent>{agencies.filter((a) => a.status === "Active").map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent>
                </Select>
              </FormField>
              <FormField label="Assignment (optional)">
                <Select value={formData.assignmentId} onValueChange={(v) => setFormData({ ...formData, assignmentId: v })}>
                  <SelectTrigger><SelectValue placeholder="Link to assignment" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">No assignment</SelectItem>
                    {agencyAssignments.filter((a) => a.status === "Active").map((a) => {
                      const agency = agencies.find((ag) => ag.id === a.agencyId);
                      const brand = brands.find((b) => b.id === a.brandId);
                      return <SelectItem key={a.id} value={a.id}>{agency?.name} → {brand?.name} ({a.assignmentName})</SelectItem>;
                    })}
                  </SelectContent>
                </Select>
              </FormField>
              <FormField label="Client (Internal)" required>
                <Select value={formData.clientId} onValueChange={(v) => setFormData({ ...formData, clientId: v })}>
                  <SelectTrigger><SelectValue placeholder="Select client" /></SelectTrigger>
                  <SelectContent>{brands.filter((b) => b.status === "Active").map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}</SelectContent>
                </Select>
              </FormField>
              <FormField label="Assignee"><Input value={formData.assignee} onChange={(e) => setFormData({ ...formData, assignee: e.target.value })} placeholder="Team member name" /></FormField>
              <FormField label="Task Status" required>
                <Select value={formData.status} onValueChange={(v) => setFormData({ ...formData, status: v as any })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{["Not Started", "In Progress", "Review", "Completed"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </FormField>
              <FormField label="Priority" required>
                <Select value={formData.priority} onValueChange={(v) => setFormData({ ...formData, priority: v as any })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{["Low", "Medium", "High", "Urgent"].map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                </Select>
              </FormField>
              <FormField label="Due Date" required><Input type="date" value={formData.due} onChange={(e) => setFormData({ ...formData, due: e.target.value })} /></FormField>
              <FormField label="Deliverable Status" required>
                <Select value={formData.deliverableStatus} onValueChange={(v) => setFormData({ ...formData, deliverableStatus: v as any })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{["Draft", "Submitted", "Under Review", "Approved", "Changes Requested", "Rejected"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </FormField>
            </div>
            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => { setDialogOpen(false); setEditingDeliverable(null); resetForm(); }}>Cancel</Button>
              <Button type="submit">{editingDeliverable ? "Save Changes" : "Create Deliverable"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Modal open={!!deleteDeliverableId} onOpenChange={(open) => !open && setDeleteDeliverableId(null)} title="Delete Deliverable?" description="This action cannot be undone. The underlying task record will be removed.">
        <div className="flex justify-end gap-2 p-4"><Button variant="outline" onClick={() => setDeleteDeliverableId(null)}>Cancel</Button><Button variant="destructive" onClick={handleDelete}>Delete Permanently</Button></div>
      </Modal>

      {/* Review Dialog */}
      <Dialog open={reviewDialogOpen} onOpenChange={(open) => !open && (setReviewDialogOpen(false), setReviewingDeliverable(null), setReviewAction(null), setReviewComments(""))}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{reviewAction === "approve" ? "Approve Deliverable" : reviewAction === "request_changes" ? "Request Changes" : "Reject Deliverable"}</DialogTitle>
            <DialogDescription>Reviewing: {reviewingDeliverable?.title}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReviewSubmit} className="space-y-4 p-4">
            <div className="rounded-md border bg-muted/50 p-3 text-sm">
              <p className="font-medium">{reviewingDeliverable?.title}</p>
              <p className="text-xs text-muted-foreground mt-1">{reviewingDeliverable?.project}</p>
            </div>
            <FormField label="Review Comments" required={reviewAction !== "approve"}>
              <Textarea value={reviewComments} onChange={(e) => setReviewComments(e.target.value)} placeholder={reviewAction === "approve" ? "Optional: Add approval notes" : "Required: Explain changes needed or reason for rejection"} rows={3} />
            </FormField>
            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => { setReviewDialogOpen(false); setReviewingDeliverable(null); setReviewAction(null); setReviewComments(""); }}>Cancel</Button>
              <Button type="submit" variant={reviewAction === "reject" ? "destructive" : reviewAction === "request_changes" ? "outline" : "default"}>
                {reviewAction === "approve" ? "Approve" : reviewAction === "request_changes" ? "Request Changes" : "Reject"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============================================================
// AGENCY PERFORMANCE
// ============================================================

export function AgencyPerformance() {
  const { isValid } = useBrandMarketing();
  const { agencyPerformanceReviews, agencies, brands, agencyAssignments } = useDemo();

  if (!isValid) {
    return (
      <div className="min-w-0">
        <PageHeader title="Agency Performance" description="Evaluate agency performance across brands and assignments." />
        <EmptyState title="No Valid Brand Context" hint="Please select a workspace that has a brand association configured." />
      </div>
    );
  }

  const activeAssignments = agencyAssignments.filter((a) => a.status === "Active");
  const reviewsByAgency = agencies.map((agency) => {
    const reviews = agencyPerformanceReviews.filter((r) => r.agencyId === agency.id);
    const latest = reviews.sort((a, b) => new Date(b.reviewedAt).getTime() - new Date(a.reviewedAt).getTime())[0];
    const assignments = activeAssignments.filter((a) => a.agencyId === agency.id);
    return { agency, reviews, latest, assignments };
  });

  return (
    <div className="min-w-0">
      <PageHeader title="Agency Performance" description="Review agency performance across brands and assignments. Scores are based on internal evaluation criteria." />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {reviewsByAgency.filter((r) => r.latest).map(({ agency, latest, assignments }) => (
          <Card key={agency.id} className="hover:border-primary/40 transition-colors">
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="flex size-11 items-center justify-center rounded-md bg-secondary text-lg font-semibold">
                    {agency.name.split(" ").map((s) => s[0]).join("").slice(0, 2)}
                  </div>
                  <div>
                    <h3 className="font-semibold">{agency.name}</h3>
                    <p className="text-xs text-muted-foreground">{assignments.length} active assignment{assignments.length !== 1 ? "s" : ""}</p>
                  </div>
                </div>
                <StatusBadge status={agency.status} />
              </div>
            </CardHeader>
            <CardContent className="space-y-4 pt-0">
              <div className="grid grid-cols-4 gap-3 text-center">
                <div className="rounded-lg bg-muted/50 p-3"><p className="text-2xl font-bold">{latest!.overallScore}/5</p><p className="text-xs text-muted-foreground">Overall</p></div>
                <div className="rounded-lg bg-muted/50 p-3"><p className="text-2xl font-bold">{latest!.onTimeDeliveryRate}%</p><p className="text-xs text-muted-foreground">On-time</p></div>
                <div className="rounded-lg bg-muted/50 p-3"><p className="text-2xl font-bold">{latest!.campaignPerformanceScore}/5</p><p className="text-xs text-muted-foreground">Campaigns</p></div>
                <div className="rounded-lg bg-muted/50 p-3"><p className="text-2xl font-bold">{latest!.qualityScore}/5</p><p className="text-xs text-muted-foreground">Quality</p></div>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span>Deliverables completed</span><span className="font-medium">{latest!.deliverablesCompleted}</span></div>
                <div className="flex justify-between"><span>Overdue</span><span className="font-medium text-destructive">{latest!.deliverablesOverdue}</span></div>
                <div className="flex justify-between"><span>Budget utilization</span><span className="font-medium">{latest!.budgetUtilization}%</span></div>
                <div className="flex justify-between"><span>Reviewed by</span><span className="font-medium">{latest!.reviewedBy}</span></div>
                <div className="flex justify-between"><span>Review date</span><span className="font-medium">{fmtDate(latest!.reviewedAt)}</span></div>
              </div>
              <p className="text-xs text-muted-foreground line-clamp-3">{latest!.internalNotes}</p>
              <Button variant="outline" size="sm" className="w-full" asChild>
                <Link to="/brand/agencies/performance" search={{ record: agency.id }}>View Details <ArrowRight className="size-3.5 ml-1" /></Link>
              </Button>
            </CardContent>
          </Card>
        ))}
        {reviewsByAgency.filter((r) => !r.latest).map(({ agency }) => (
          <Card key={agency.id} className="border-dashed">
            <CardContent className="pt-6 text-center">
              <p className="text-sm text-muted-foreground">No performance review yet for {agency.name}</p>
              <Button variant="outline" size="sm" className="mt-3" asChild>
                <Link to="/brand/agencies/performance" search={{ agencyId: agency.id }}>Create Review <Plus className="size-3.5 ml-1" /></Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ============================================================
// AGENCY ACCESS (External Agency User Management)
// ============================================================

export function AgencyAccess() {
  const { isValid } = useBrandMarketing();
  const { update, agencyMembers, agencies, brands, agencyAssignments } = useDemo();
  const b = useBrand();

  if (!isValid) {
    return (
      <div className="min-w-0">
        <PageHeader title="Agency Access" description="Manage external agency user access and permissions." />
        <EmptyState title="No Valid Brand Context" hint="Please select a workspace that has a brand association configured." />
      </div>
    );
  }

  const admin = can(b.role, "admin");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<typeof agencyMembers[0] | null>(null);
  const [deleteMemberId, setDeleteMemberId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    agencyId: "",
    name: "",
    email: "",
    role: "Agency Member" as AgencyMember["role"],
    assignedBrands: [] as string[],
    status: "Invited" as AgencyMember["status"],
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingMember) {
      update("agencyMembers", (current: typeof agencyMembers) => current.map((m) => m.id === editingMember.id ? { ...m, ...formData, updatedAt: new Date().toISOString() } : m));
      toast.success("Member updated");
    } else {
      const newMember = { id: `am${Date.now()}`, organizationId: "d3e00000-0000-4000-8000-000000000001", ...formData, userId: `ext-${Date.now()}`, invitedAt: new Date().toISOString(), acceptedAt: null, revokedAt: null, createdBy: "demo-user-1", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      update("agencyMembers", (current: typeof agencyMembers) => [...current, newMember]);
      toast.success("Member invited");
    }
    setDialogOpen(false);
    setEditingMember(null);
    resetForm();
  };

  const handleDelete = () => { if (!deleteMemberId) return; update("agencyMembers", (current: typeof agencyMembers) => current.filter((m) => m.id !== deleteMemberId)); toast.success("Member removed"); setDeleteMemberId(null); };
  const handleEdit = (member: typeof agencyMembers[0]) => { setEditingMember(member); setFormData({ agencyId: member.agencyId, name: member.name, email: member.email, role: member.role, assignedBrands: [...member.assignedBrands], status: member.status }); setDialogOpen(true); };
  const handleNewMember = () => { setEditingMember(null); resetForm(); setDialogOpen(true); };
  const resetForm = () => setFormData({ agencyId: "", name: "", email: "", role: "Agency Member", assignedBrands: [], status: "Invited" });

  return (
    <div className="min-w-0">
      <PageHeader
        title="Agency Access"
        description="Manage external agency user invitations, roles, and brand-specific permissions."
        actions={
          !admin ? null : (
            <Button size="sm" onClick={handleNewMember}>
              <Plus className="size-3.5 mr-1" />
              Invite Member
            </Button>
          )
        }
      />

      <div className="rounded-xl border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Member</TableHead>
              <TableHead>Agency</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Assigned Brands</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-24"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {agencyMembers.map((member) => {
              const agency = agencies.find((a) => a.id === member.agencyId);
              const assignedBrandNames = member.assignedBrands.map((bid) => brands.find((b) => b.id === bid)?.name).filter(Boolean).join(", ") || "—";
              return (
                <TableRow key={member.id}>
                  <TableCell>
                    <p className="font-medium">{member.name}</p>
                    <p className="text-xs text-muted-foreground">{member.email}</p>
                  </TableCell>
                  <TableCell>{agency?.name || "Unknown"}</TableCell>
                  <TableCell><Badge variant="secondary">{member.role}</Badge></TableCell>
                  <TableCell className="max-w-xs truncate">{assignedBrandNames}</TableCell>
                  <TableCell><StatusBadge status={member.status} /></TableCell>
                  <TableCell className="w-24">
                    <div className="flex items-center justify-end gap-1">
                      {admin && <Button variant="ghost" size="icon" onClick={() => handleEdit(member)} aria-label="Edit member"><Edit className="size-3.5" /></Button>}
                      {admin && <Button variant="ghost" size="icon" onClick={() => setDeleteMemberId(member.id)} aria-label="Remove member" className="text-red-500"><Trash2 className="size-3.5" /></Button>}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {agencyMembers.length === 0 && (
        <EmptyState title="No agency members yet" hint="Invite external agency users to grant them brand-specific access." action={admin ? { label: "Invite Member", onClick: handleNewMember, icon: Plus } : undefined} />
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editingMember ? "Edit Member" : "Invite Agency Member"}</DialogTitle>
            <DialogDescription>{editingMember ? "Update member details and permissions." : "Invite an external agency user with brand-specific access."}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Agency" required>
                <Select value={formData.agencyId} onValueChange={(v) => setFormData({ ...formData, agencyId: v })}>
                  <SelectTrigger><SelectValue placeholder="Select agency" /></SelectTrigger>
                  <SelectContent>{agencies.filter((a) => a.status === "Active").map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent>
                </Select>
              </FormField>
              <FormField label="Role" required>
                <Select value={formData.role} onValueChange={(v) => setFormData({ ...formData, role: v as AgencyMember["role"] })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{AGENCY_ROLES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                </Select>
              </FormField>
              <FormField label="Name" required><Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="Full name" /></FormField>
              <FormField label="Email" required><Input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} placeholder="user@agency.example" /></FormField>
            </div>
            <FormField label="Assigned Brands">
              <div className="flex flex-wrap gap-2">
                {brands.filter((b) => b.status === "Active").map((brand) => (
                  <label key={brand.id} className="flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm cursor-pointer hover:bg-muted/50">
                    <input type="checkbox" checked={formData.assignedBrands.includes(brand.id)} onChange={(e) => setFormData({ ...formData, assignedBrands: e.target.checked ? [...formData.assignedBrands, brand.id] : formData.assignedBrands.filter((id) => id !== brand.id) })} className="size-4 shrink-0" />
                    {brand.name}
                  </label>
                ))}
              </div>
            </FormField>
            <FormField label="Status">
              <Select value={formData.status} onValueChange={(v) => setFormData({ ...formData, status: v as AgencyMember["status"] })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Invited">Invited</SelectItem>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Suspended">Suspended</SelectItem>
                  <SelectItem value="Revoked">Revoked</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => { setDialogOpen(false); setEditingMember(null); resetForm(); }}>Cancel</Button>
              <Button type="submit">{editingMember ? "Save Changes" : "Send Invitation"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Modal open={!!deleteMemberId} onOpenChange={(open) => !open && setDeleteMemberId(null)} title="Remove Member?" description="This will revoke their access to all assigned brands.">
        <div className="flex justify-end gap-2 p-4"><Button variant="outline" onClick={() => setDeleteMemberId(null)}>Cancel</Button><Button variant="destructive" onClick={handleDelete}>Remove</Button></div>
      </Modal>
    </div>
  );
}