import { Save } from "lucide-react";
import { Modal } from "@/components/brand/ui";
import { useMemo, useState } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  CalendarDays,
  DollarSign,
  Edit,
  Filter,
  Plus,
  Search,
  Target,
  Trash2,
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
import { PageHeader, StatusBadge, EmptyState, Bar } from "@/components/app/ui-bits";
import { useDemo } from "@/lib/demo/store";
import { useBrandMarketing } from "@/components/brand/useBrandMarketing";
import {
  type MarketingPlan,
  type MarketingPlanStatus,
  MARKETING_PLAN_STATUSES,
  getPlanStatusBadge,
} from "@/lib/demo/brandMarketingData";
import { inr, pct, fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface MarketingPlansSearchParams {
  query?: string;
  status?: string;
}

export function BrandMarketingPlans() {
  const { brandId, isArchived, isValid } = useBrandMarketing();
  const navigate = useNavigate({ from: "/brand/marketing/plans" });
  const search = useSearch({ from: "/brand/marketing/plans" });
  const { update, marketingPlans } = useDemo();

  // Handle invalid brand context - show safe empty state
  if (!isValid || !brandId) {
    return (
      <div className="min-w-0">
        <div className="rounded-xl border bg-card p-8 text-center">
          <div className="mx-auto mb-4 size-12 rounded-full bg-muted flex items-center justify-center">
            <AlertCircle className="size-6 text-muted-foreground" />
          </div>
          <h2 className="text-lg font-semibold">No Valid Brand Context</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            This workspace is not linked to a valid brand. Please contact your administrator
            or select a workspace that has a brand association configured.
          </p>
        </div>
      </div>
    );
  }

  const query = search.query || "";
  const status = search.status || "all";

  const plans = useMemo(
    () => marketingPlans.filter((p) => p.brandId === brandId),
    [brandId, marketingPlans]
  );

  const filteredPlans = useMemo(() => {
    return plans.filter((plan) => {
      const matchesQuery = query.trim().length === 0 ||
        plan.name.toLowerCase().includes(query.toLowerCase()) ||
        plan.description.toLowerCase().includes(query.toLowerCase()) ||
        plan.objectives.some((o) => o.toLowerCase().includes(query.toLowerCase())) ||
        plan.tags.some((t) => t.toLowerCase().includes(query.toLowerCase()));
      const matchesStatus = status === "all" || plan.status === status;
      return matchesQuery && matchesStatus;
    });
  }, [plans, query, status]);

  const sortedPlans = useMemo(() =>
    [...filteredPlans].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()),
    [filteredPlans]
  );

  const activeCount = plans.filter((p) => p.status === "Active").length;
  const totalBudget = plans.reduce((sum, p) => sum + p.budget, 0);
  const totalSpent = plans.reduce((sum, p) => sum + p.spentBudget, 0);

  const updateSearch = (patch: Partial<MarketingPlansSearchParams>) => {
    void navigate({
      to: `/brand/marketing/plans`,
      search: (prev) => {
        const next = { ...prev, ...patch };
        Object.keys(next).forEach((key) => {
          if (!next[key as keyof MarketingPlansSearchParams]) {
            delete next[key as keyof MarketingPlansSearchParams];
          }
        });
        return next;
      },
      replace: true,
    });
  };

  const clearSearch = () => {
    void navigate({
      to: `/brand/marketing/plans`,
      search: {},
      replace: true,
    });
  };

  const hasActiveFilters = query.trim().length > 0 || status !== "all";

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<MarketingPlan | null>(null);
  const [deletePlanId, setDeletePlanId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    status: "Draft" as MarketingPlan["status"],
    name: "",
    description: "",
    objectives: [] as string[],
    targetAudience: "",
    channels: [] as string[],
    startDate: new Date().toISOString().split("T")[0]!,
    endDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]!,
    budget: 0,
    allocatedBudget: 0,
    tags: [] as string[],
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (editingPlan) {
      update("marketingPlans", (current: MarketingPlan[]) =>
        current.map((p) =>
          p.id === editingPlan.id
            ? { ...p, ...formData, updatedAt: new Date().toISOString() }
            : p,
        ),
      );
      toast.success("Marketing plan updated");
    } else {
      const newPlan: MarketingPlan = {
        id: `mp${Date.now()}`,
        brandId,
        ...formData,
        allocatedBudget: 0,
        spentBudget: 0,
        status: "Draft",
        createdBy: "demo-user-1",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        archivedAt: null,
        archivedBy: null,
      };
      update("marketingPlans", (current: MarketingPlan[]) => [...current, newPlan]);
      toast.success("Marketing plan created");
    }
    setEditDialogOpen(false);
    setEditingPlan(null);
    setFormData({
      status: "Draft",
      name: "",
      description: "",
      objectives: [],
      targetAudience: "",
      channels: [],
      startDate: new Date().toISOString().split("T")[0]!,
      endDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]!,
      budget: 0,
      allocatedBudget: 0,
      tags: [],
    });
  };

  const handleDelete = () => {
    if (!deletePlanId) return;

    update("marketingPlans", (current: MarketingPlan[]) =>
      current.filter((p) => p.id !== deletePlanId),
    );
    toast.success("Marketing plan deleted");
    setDeletePlanId(null);
  };

  const handleOpenEdit = (plan: MarketingPlan) => {
    setEditingPlan(plan);
    setFormData({
      status: plan.status,
      name: plan.name,
      description: plan.description,
      objectives: plan.objectives,
      targetAudience: plan.targetAudience,
      channels: plan.channels,
      startDate: plan.startDate,
      endDate: plan.endDate,
      budget: plan.budget,
      allocatedBudget: plan.allocatedBudget,
      tags: plan.tags,
    });
    setEditDialogOpen(true);
  };

  const handleNewPlan = () => {
    setEditingPlan(null);
    setFormData({
      status: "Draft",
      name: "",
      description: "",
      objectives: [],
      targetAudience: "",
      channels: [],
      startDate: new Date().toISOString().split("T")[0]!,
      endDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]!,
      budget: 0,
      allocatedBudget: 0,
      tags: [],
    });
    setEditDialogOpen(true);
  };

  return (
    <div className="min-w-0">
      <PageHeader
        title="Marketing Plans"
        description="Create and manage marketing plans for this brand. Organize campaigns, set budgets, and track progress."
        actions={
          <>
            {!isArchived && (
              <Button size="sm" onClick={handleNewPlan}>
                <Plus className="size-3.5 mr-1" />
                New Plan
              </Button>
            )}
          </>
        }
      />

      {isArchived && (
        <div className="mb-6 rounded-lg border bg-destructive/10 bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-destructive/10">
              <AlertTriangle className="size-5 text-destructive" />
            </div>
            <div>
              <p className="font-medium text-destructive">Brand Archived</p>
              <p className="text-sm text-muted-foreground">
                This brand has been archived. Marketing plans are shown in read-only mode.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <Kpi
          label="Total Plans"
          value={String(plans.length)}
          icon={Target}
          iconClassName="text-blue-500"
        />
        <Kpi
          label="Active Plans"
          value={String(activeCount)}
          icon={Target}
          iconClassName="text-green-500"
          hint="Running"
        />
        <Kpi
          label="Total Budget"
          value={inr(totalBudget)}
          hint={`Spent: ${inr(totalSpent)} (${pct(totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0)})`}
          icon={DollarSign}
          iconClassName="text-yellow-500"
        />
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="ds-section-title font-semibold">Plans ({sortedPlans.length})</h2>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearSearch}>
              <Filter className="size-3.5 mr-1" />
              Clear filters
            </Button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Input
            value={query}
            onChange={(e) => updateSearch({ query: e.target.value })}
            placeholder="Search plans..."
            className="w-64"
          />
          <select
            value={status}
            onChange={(e) => updateSearch({ status: e.target.value })}
            className="h-9 rounded-md border bg-card px-2 text-sm"
          >
            <option value="all">All Statuses</option>
            {MARKETING_PLAN_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {sortedPlans.length === 0 ? (
        <Card>
          <CardContent className="pt-0">
            <EmptyState
              title={plans.length === 0 ? "No marketing plans yet" : "No plans match filters"}
              hint={plans.length === 0 ? "Create your first marketing plan to organize campaigns, set budgets, and track performance." : "Try adjusting your search or filters."}
              action={
                plans.length === 0 && !isArchived ? (
                  <Button size="sm" onClick={handleNewPlan}>
                    <Plus className="size-3.5 mr-1" />
                    Create Plan
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" onClick={clearSearch}>
                    Clear filters
                  </Button>
                )
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {sortedPlans.map((plan) => (
            <Card key={plan.id} className="hover:border-primary/40 transition-colors">
              <CardContent className="pt-0">
                <div className="flex items-start justify-between gap-4 p-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold truncate">{plan.name}</h3>
                      <Badge className={getPlanStatusBadge(plan.status)}>{plan.status}</Badge>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{plan.description}</p>
                    <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
                      <span>{fmtDate(plan.startDate)} – {fmtDate(plan.endDate)}</span>
                      <span>Budget: {inr(plan.budget)}</span>
                      <span>Allocated: {inr(plan.allocatedBudget)}</span>
                      <span>Spent: {inr(plan.spentBudget)} ({pct(plan.budget > 0 ? (plan.spentBudget / plan.budget) * 100 : 0)})</span>
                      <span>{plan.channels.length} channels</span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {plan.tags.map((tag) => (
                        <Badge key={tag} variant="secondary" className="text-[10px]">{tag}</Badge>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 p-4 border-l">
                    <Button variant="outline" size="sm" asChild>
                      <Link to="/brand/marketing/plans" search={{ record: plan.id }}>
                        View Details
                      </Link>
                    </Button>
                    <Button size="sm" asChild>
                      <Link to="/brand/marketing/campaigns" search={{ planId: plan.id }}>
                        <Plus className="size-3.5 mr-1" />
                        Add Campaign
                      </Link>
                    </Button>
                    <Button variant="ghost" size="icon" className="size-8" onClick={() => handleOpenEdit(plan)}>
                      <Edit className="size-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="size-8" onClick={() => setDeletePlanId(plan.id)}>
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingPlan ? "Edit Marketing Plan" : "Create Marketing Plan"}</DialogTitle>
            <DialogDescription>
              Define your marketing plan including objectives, target audience, channels, timeline, and budget.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-5 pt-4">
            <div className="grid gap-4 md:grid-cols-2">
              <FormField label="Plan Name">
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Q1 2026 Sustainable Growth Plan"
                  required
                />
              </FormField>
              <FormField label="Status">
                <select
                  value={editingPlan?.status || "Draft"}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as MarketingPlanStatus })}
                  className="h-9 rounded-md border bg-card px-2 text-sm w-full"
                  disabled={!editingPlan}
                >
                  {MARKETING_PLAN_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </FormField>
            </div>

            <FormField label="Description">
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Comprehensive marketing plan focusing on sustainable growth..."
                className="min-h-[80px]"
              />
            </FormField>

            <FormField label="Target Audience">
              <Textarea
                value={formData.targetAudience}
                onChange={(e) => setFormData({ ...formData, targetAudience: e.target.value })}
                placeholder="Eco-conscious millennials and Gen Z, aged 22-35..."
                className="min-h-[80px]"
              />
            </FormField>

            <FormField label="Objectives (one per line)">
              <Textarea
                value={formData.objectives.join("\n")}
                onChange={(e) => setFormData({ ...formData, objectives: e.target.value.split("\n").filter(Boolean) })}
                placeholder="Increase brand awareness by 25%&#10;Grow organic traffic by 40%&#10;Build community of 10k engaged followers"
                className="min-h-[100px]"
              />
            </FormField>

            <div className="grid gap-4 md:grid-cols-3">
              <FormField label="Channels (one per line)">
                <Textarea
                  value={formData.channels.join("\n")}
                  onChange={(e) => setFormData({ ...formData, channels: e.target.value.split("\n").filter(Boolean) })}
                  placeholder="SEO&#10;Social Media&#10;Paid Ads&#10;Email"
                  className="min-h-[80px]"
                />
              </FormField>
              <FormField label="Start Date">
                <Input
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  required
                />
              </FormField>
              <FormField label="End Date">
                <Input
                  type="date"
                  value={formData.endDate}
                  onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  required
                />
              </FormField>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <FormField label="Total Budget">
                <Input
                  type="number"
                  value={formData.budget}
                  onChange={(e) => setFormData({ ...formData, budget: parseInt(e.target.value) || 0 })}
                  placeholder="0"
                  required
                />
              </FormField>
              <FormField label="Allocated Budget">
                <Input
                  type="number"
                  value={formData.allocatedBudget}
                  onChange={(e) => setFormData({ ...formData, allocatedBudget: parseInt(e.target.value) || 0 })}
                  placeholder="0"
                />
              </FormField>
            </div>

            <FormField label="Tags (comma-separated)">
              <Input
                value={formData.tags.join(", ")}
                onChange={(e) => setFormData({ ...formData, tags: e.target.value.split(",").map(t => t.trim()).filter(Boolean) })}
                placeholder="Q1, Sustainable Growth, Organic"
              />
            </FormField>

            <div className="flex justify-end gap-3 border-t pt-4">
              <Button type="button" variant="outline" onClick={() => { setEditDialogOpen(false); setEditingPlan(null); }}>
                Cancel
              </Button>
              <Button type="submit" disabled={isArchived}>
                <Save className="size-3.5 mr-1" />
                {editingPlan ? "Update Plan" : "Create Plan"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Modal open={!!deletePlanId} onOpenChange={() => setDeletePlanId(null)} title="Delete Marketing Plan?" description="This action cannot be undone. All associated campaigns will remain but will be unlinked from this plan.">
        <Button variant="destructive" onClick={handleDelete} disabled={isArchived}>
          Delete Permanently
        </Button>
      </Modal>
    </div>
  );
}

function Kpi({ label, value, hint, icon: Icon, iconClassName, tag }: {
  label: string;
  value: string;
  hint?: string;
  icon?: React.ComponentType<{ className?: string }>;
  iconClassName?: string;
  tag?: string;
}) {
  return (
    <div className="min-w-0 rounded-lg border bg-card p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {Icon && <Icon className={cn("size-4 shrink-0", iconClassName)} />}
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
        </div>
        {tag && <Badge variant="secondary" className="text-[10px]">{tag}</Badge>}
      </div>
      <p className="mt-2 text-xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}