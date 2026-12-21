import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useMemo, useState } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart2,
  Calendar,
  CalendarDays,
  DollarSign,
  Edit,
  Filter,
  PieChart,
  Plus,
  Search,
  Target,
  Trash2,
  TrendingUp,
  ExternalLink,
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
import { type Campaign } from "@/lib/demo/data";
import { demoMarketingPlans } from "@/lib/demo/brandMarketingData";
import { inr, num, pct, fmtDate, fmtRoas } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface CampaignsSearchParams {
  query?: string;
  status?: string;
  planId?: string;
  channel?: string;
}

const CAMPAIGN_STATUSES: Campaign["status"][] = ["Draft", "Planned", "Active", "Paused", "Learning", "Completed", "Archived"];
const CAMPAIGN_PLATFORMS: Campaign["platform"][] = ["Meta", "Google", "Other"];
const CAMPAIGN_CHANNELS = ["Content", "Social Media", "Paid Ads", "Email", "Website", "Influencer", "Other"];
const CAMPAIGN_TYPES = ["Content Marketing", "Performance Marketing", "Brand Awareness", "Product Launch", "Retargeting", "Other"];

function getCampaignStatusBadge(status: Campaign["status"]): string {
  switch (status) {
    case "Draft": return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
    case "Planned": return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400";
    case "Active": return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
    case "Paused": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400";
    case "Learning": return "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400";
    case "Completed": return "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400";
    case "Archived": return "bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-500";
    default: return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
  }
}

function getCampaignStatusIcon(status: Campaign["status"]) {
  switch (status) {
    case "Draft": return <Calendar className="size-3.5" />;
    case "Planned": return <CalendarDays className="size-3.5" />;
    case "Active": return <TrendingUp className="size-3.5" />;
    case "Paused": return <Target className="size-3.5" />;
    case "Learning": return <BarChart2 className="size-3.5" />;
    case "Completed": return <PieChart className="size-3.5" />;
    case "Archived": return <Calendar className="size-3.5" />;
    default: return <Calendar className="size-3.5" />;
  }
}

export function BrandMarketingCampaigns() {
  const { brandId, isArchived, isValid } = useBrandMarketing();
  const navigate = useNavigate({ from: "/brand/marketing/campaigns" });
  const search = useSearch({ from: "/brand/marketing/campaigns" });
  const { update, campaigns: allCampaigns, marketingPlans } = useDemo();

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
  const planId = search.planId || "";
  const channel = search.channel || "";

  // Filter campaigns by brandId - using canonical D.Campaign
  const campaigns = useMemo(
    () => allCampaigns.filter((c) => c.brandId === brandId),
    [brandId, allCampaigns]
  );
  const plans = useMemo(
    () => marketingPlans.filter((p) => p.brandId === brandId),
    [brandId, marketingPlans]
  );

  const filteredCampaigns = useMemo(() => {
    return campaigns.filter((campaign) => {
      const matchesQuery = query.trim().length === 0 ||
        campaign.name.toLowerCase().includes(query.toLowerCase()) ||
        (campaign.description || "").toLowerCase().includes(query.toLowerCase()) ||
        campaign.objective.toLowerCase().includes(query.toLowerCase()) ||
        (campaign.tags || []).some((t) => t.toLowerCase().includes(query.toLowerCase()));
      const matchesStatus = status === "all" || campaign.status === status;
      const matchesPlan = !planId || campaign.planId === planId;
      const matchesChannel = !channel || campaign.channel === channel;
      return matchesQuery && matchesStatus && matchesPlan && matchesChannel;
    });
  }, [campaigns, query, status, planId, channel]);

  const sortedCampaigns = useMemo(() =>
    [...filteredCampaigns].sort((a, b) => new Date(b.updatedAt || b.createdAt || "").getTime() - new Date(a.updatedAt || a.createdAt || "").getTime()),
    [filteredCampaigns]
  );

  const activeCount = campaigns.filter((c) => c.status === "Active").length;
  const totalPlannedBudget = campaigns.reduce((sum, c) => sum + (c.plannedBudget || c.budget || 0), 0);
  const totalActualSpend = campaigns.reduce((sum, c) => sum + (c.spend || 0), 0);
  const totalRevenue = campaigns.reduce((sum, c) => sum + (c.revenue || 0), 0);
  const overallRoas = totalActualSpend > 0 ? totalRevenue / totalActualSpend : 0;

  const channels = [...new Set(campaigns.map((c) => c.channel || "Other").filter(Boolean))].sort();

  const updateSearch = (patch: Partial<CampaignsSearchParams>) => {
    void navigate({
      to: `/brand/marketing/campaigns`,
      search: (prev) => {
        const next = { ...prev, ...patch };
        Object.keys(next).forEach((key) => {
          if (!next[key as keyof CampaignsSearchParams]) {
            delete next[key as keyof CampaignsSearchParams];
          }
        });
        return next;
      },
      replace: true,
    });
  };

  const clearSearch = () => {
    void navigate({
      to: `/brand/marketing/campaigns`,
      search: {},
      replace: true,
    });
  };

  const hasActiveFilters = query.trim().length > 0 || status !== "all" || planId || channel;

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);
  const [deleteCampaignId, setDeleteCampaignId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    objective: "",
    channel: "Content",
    campaignType: "",
    planId: "",
    startDate: new Date().toISOString().split("T")[0]!,
    endDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]!,
    plannedBudget: 0,
    budget: 0,
    platform: "Meta" as Campaign["platform"],
    status: "Draft" as Campaign["status"],
    tags: [] as string[],
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (editingCampaign) {
      update("campaigns", (current: Campaign[]) =>
        current.map((c) =>
          c.id === editingCampaign.id
            ? { ...c, ...formData, updatedAt: new Date().toISOString() }
            : c,
        ),
      );
      toast.success("Campaign updated");
    } else {
      const newCampaign: Campaign = {
        id: `c${Date.now()}`,
        clientId: "", // Will be set based on brand's client
        brandId,
        ...formData,
        spend: 0,
        impressions: 0,
        clicks: 0,
        atc: 0,
        checkout: 0,
        purchases: 0,
        revenue: 0,
        createdBy: "demo-user-1",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        archivedAt: null,
        archivedBy: null,
      };
      update("campaigns", (current: Campaign[]) => [...current, newCampaign]);
      toast.success("Campaign created");
    }
    setEditDialogOpen(false);
    setEditingCampaign(null);
    setFormData({
      name: "",
      description: "",
      objective: "",
      channel: "Content",
      campaignType: "",
      planId: "",
      startDate: new Date().toISOString().split("T")[0]!,
      endDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]!,
      plannedBudget: 0,
      budget: 0,
      platform: "Meta",
      status: "Draft",
      tags: [],
    });
  };

  const handleDelete = () => {
    if (!deleteCampaignId) return;

    update("campaigns", (current: Campaign[]) =>
      current.filter((c) => c.id !== deleteCampaignId),
    );
    toast.success("Campaign deleted");
    setDeleteCampaignId(null);
  };

  const handleOpenEdit = (campaign: Campaign) => {
    setEditingCampaign(campaign);
    setFormData({
      name: campaign.name,
      description: campaign.description || "",
      objective: campaign.objective,
      channel: campaign.channel || "Content",
      campaignType: campaign.campaignType || "",
      planId: campaign.planId || "",
      startDate: campaign.startDate || new Date().toISOString().split("T")[0]!,
      endDate: campaign.endDate || new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]!,
      plannedBudget: campaign.plannedBudget || campaign.budget || 0,
      budget: campaign.budget || 0,
      platform: campaign.platform || "Meta",
      status: campaign.status || "Draft",
      tags: campaign.tags || [],
    });
    setEditDialogOpen(true);
  };

  const handleNewCampaign = () => {
    setEditingCampaign(null);
    setFormData({
      name: "",
      description: "",
      objective: "",
      channel: "Content",
      campaignType: "",
      planId: planId || "",
      startDate: new Date().toISOString().split("T")[0]!,
      endDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]!,
      plannedBudget: 0,
      budget: 0,
      platform: "Meta",
      status: "Draft",
      tags: [],
    });
    setEditDialogOpen(true);
  };

  const planMap = new Map(plans.map((p) => [p.id, p.name]));
  const getPlanName = (id: string | null | undefined) => id ? planMap.get(id) || "Unknown Plan" : "No Plan";

  // Get brand's client ID for new campaigns
  const { brands, clients } = useDemo();
  const brand = brands.find((b) => b.id === brandId);
  const brandClientId = brand?.clientId || clients[0]?.id || "";

  return (
    <div className="min-w-0">
      <PageHeader
        title="Campaigns"
        description="Create and manage marketing campaigns. Track performance, budgets, and results."
        actions={
          !isArchived && (
            <Button size="sm" onClick={handleNewCampaign}>
              <Plus className="size-3.5 mr-1" />
              New Campaign
            </Button>
          )
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Total Campaigns</p>
              <p className="text-2xl font-bold">{String(campaigns.length)}</p>
            </div>
            <div className="rounded-full bg-blue-100 p-2 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
              <PieChart className="size-5" />
            </div>
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Active Campaigns</p>
              <p className="text-2xl font-bold">{String(activeCount)}</p>
            </div>
            <div className="rounded-full bg-green-100 p-2 text-green-600 dark:bg-green-900/30 dark:text-green-400">
              <TrendingUp className="size-5" />
            </div>
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Total Spend</p>
              <p className="text-2xl font-bold">{inr(totalActualSpend)}</p>
            </div>
            <div className="rounded-full bg-yellow-100 p-2 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400">
              <DollarSign className="size-5" />
            </div>
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Portfolio ROAS</p>
              <p className="text-2xl font-bold">{overallRoas > 0 ? overallRoas.toFixed(2) + "x" : "—"}</p>
            </div>
            <div className="rounded-full bg-purple-100 p-2 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400">
              <TrendingUp className="size-5" />
            </div>
          </div>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="ds-section-title font-semibold">Campaigns ({sortedCampaigns.length})</h2>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearSearch}>
              <Filter className="size-3.5 mr-1" />
              Clear filters
            </Button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={query}
            onChange={(e) => updateSearch({ query: e.target.value })}
            placeholder="Search campaigns..."
            className="w-64"
          />
          <select
            value={status}
            onChange={(e) => updateSearch({ status: e.target.value })}
            className="h-9 rounded-md border bg-card px-2 text-sm"
          >
            <option value="all">All Statuses</option>
            {CAMPAIGN_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            value={planId}
            onChange={(e) => updateSearch({ planId: e.target.value })}
            className="h-9 rounded-md border bg-card px-2 text-sm w-48"
          >
            <option value="">All Plans</option>
            {plans.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <select
            value={channel}
            onChange={(e) => updateSearch({ channel: e.target.value })}
            className="h-9 rounded-md border bg-card px-2 text-sm w-40"
          >
            <option value="">All Channels</option>
            {channels.map((ch) => (
              <option key={ch} value={ch}>{ch}</option>
            ))}
          </select>
        </div>
      </div>

      {sortedCampaigns.length === 0 ? (
        <EmptyState
          title="No campaigns found"
          description={hasActiveFilters ? "Try adjusting your filters." : "Create your first campaign to get started."}
          action={!isArchived && {
            label: "New Campaign",
            onClick: handleNewCampaign,
            icon: Plus,
          }}
        />
      ) : (
        <div className="rounded-xl border bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10"></TableHead>
                <TableHead>Campaign</TableHead>
                <TableHead className="hidden md:table-cell">Plan</TableHead>
                <TableHead className="hidden lg:table-cell">Channel</TableHead>
                <TableHead className="hidden lg:table-cell">Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right hidden sm:table-cell">Budget</TableHead>
                <TableHead className="text-right hidden md:table-cell">Spend</TableHead>
                <TableHead className="text-right hidden lg:table-cell">Revenue</TableHead>
                <TableHead className="text-right hidden lg:table-cell">ROAS</TableHead>
                <TableHead className="w-24"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedCampaigns.map((campaign) => (
                <TableRow key={campaign.id}>
                  <TableCell className="w-10">
                    <div className={cn("rounded-full w-8 h-8 flex items-center justify-center", getCampaignStatusBadge(campaign.status).replace("bg-", "bg-").replace("text-", ""))}>
                      {getCampaignStatusIcon(campaign.status)}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div>
                      <p className="font-medium">{campaign.name}</p>
                      <p className="text-sm text-muted-foreground line-clamp-1">{campaign.description || "No description"}</p>
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">{getPlanName(campaign.planId)}</TableCell>
                  <TableCell className="hidden lg:table-cell">
                    <Badge variant="outline">{campaign.channel || "—"}</Badge>
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    <Badge variant="secondary">{campaign.campaignType || "—"}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={getCampaignStatusBadge(campaign.status)}>
                      {campaign.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right hidden sm:table-cell">{inr(campaign.plannedBudget || campaign.budget || 0)}</TableCell>
                  <TableCell className="text-right hidden md:table-cell">{inr(campaign.spend || 0)}</TableCell>
                  <TableCell className="text-right hidden lg:table-cell">{inr(campaign.revenue || 0)}</TableCell>
                  <TableCell className="text-right hidden lg:table-cell">
                    {campaign.spend && campaign.spend > 0 ? (
                      <span className={cn("font-medium", (campaign.revenue || 0) / campaign.spend >= 2 ? "text-green-600" : (campaign.revenue || 0) / campaign.spend > 0 ? "text-yellow-600" : "text-red-600")}>
                        {((campaign.revenue || 0) / campaign.spend).toFixed(2)}x
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="w-24 text-right">
                    <div className="flex items-center justify-end gap-1">
                      {!isArchived && (
                        <Button variant="ghost" size="icon" onClick={() => handleOpenEdit(campaign)} aria-label="Edit campaign">
                          <Edit className="size-3.5" />
                        </Button>
                      )}
                      {!isArchived && (
                        <Button variant="ghost" size="icon" onClick={() => setDeleteCampaignId(campaign.id)} aria-label="Delete campaign">
                          <Trash2 className="size-3.5 text-red-500" />
                        </Button>
                      )}
                      <Button variant="ghost" size="icon" onClick={() => navigate({ to: `/campaigns?campaign=${campaign.id}` })} aria-label="View in CRM">
                        <ExternalLink className="size-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingCampaign ? "Edit Campaign" : "New Campaign"}</DialogTitle>
            <DialogDescription>
              {editingCampaign ? "Update campaign details and settings." : "Create a new marketing campaign linked to this brand."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Campaign Name" required>
                <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="Enter campaign name" disabled={isArchived} />
              </FormField>
              <FormField label="Plan" required={false}>
                <select value={formData.planId} onChange={(e) => setFormData({ ...formData, planId: e.target.value })} className="h-9 rounded-md border bg-card px-2 text-sm w-full" disabled={isArchived}>
                  <option value="">No Plan</option>
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </FormField>
              <FormField label="Channel" required>
                <select value={formData.channel} onChange={(e) => setFormData({ ...formData, channel: e.target.value })} className="h-9 rounded-md border bg-card px-2 text-sm w-full" disabled={isArchived}>
                  {CAMPAIGN_CHANNELS.map((ch) => (
                    <option key={ch} value={ch}>{ch}</option>
                  ))}
                </select>
              </FormField>
              <FormField label="Campaign Type" required={false}>
                <select value={formData.campaignType} onChange={(e) => setFormData({ ...formData, campaignType: e.target.value })} className="h-9 rounded-md border bg-card px-2 text-sm w-full" disabled={isArchived}>
                  <option value="">Select type</option>
                  {CAMPAIGN_TYPES.map((ct) => (
                    <option key={ct} value={ct}>{ct}</option>
                  ))}
                </select>
              </FormField>
              <FormField label="Platform" required>
                <select value={formData.platform} onChange={(e) => setFormData({ ...formData, platform: e.target.value as Campaign["platform"] })} className="h-9 rounded-md border bg-card px-2 text-sm w-full" disabled={isArchived}>
                  {CAMPAIGN_PLATFORMS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </FormField>
              <FormField label="Status" required>
                <select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value as Campaign["status"] })} className="h-9 rounded-md border bg-card px-2 text-sm w-full" disabled={isArchived}>
                  {CAMPAIGN_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </FormField>
              <FormField label="Start Date" required>
                <Input type="date" value={formData.startDate} onChange={(e) => setFormData({ ...formData, startDate: e.target.value })} disabled={isArchived} />
              </FormField>
              <FormField label="End Date" required>
                <Input type="date" value={formData.endDate} onChange={(e) => setFormData({ ...formData, endDate: e.target.value })} disabled={isArchived} />
              </FormField>
              <FormField label="Planned Budget (₹)" required={false}>
                <Input type="number" value={formData.plannedBudget} onChange={(e) => setFormData({ ...formData, plannedBudget: Number(e.target.value) })} placeholder="0" disabled={isArchived} />
              </FormField>
              <FormField label="Budget (₹)" required={false}>
                <Input type="number" value={formData.budget} onChange={(e) => setFormData({ ...formData, budget: Number(e.target.value) })} placeholder="0" disabled={isArchived} />
              </FormField>
            </div>
            <FormField label="Objective" required>
              <Textarea value={formData.objective} onChange={(e) => setFormData({ ...formData, objective: e.target.value })} placeholder="Campaign objective..." rows={2} disabled={isArchived} />
            </FormField>
            <FormField label="Description" required={false}>
              <Textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="Campaign description..." rows={3} disabled={isArchived} />
            </FormField>
            <FormField label="Tags (comma separated)" required={false}>
              <Input value={formData.tags.join(", ")} onChange={(e) => setFormData({ ...formData, tags: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) })} placeholder="tag1, tag2, tag3" disabled={isArchived} />
            </FormField>
            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => setEditDialogOpen(false)} disabled={isArchived}>
                Cancel
              </Button>
              <Button type="submit" disabled={isArchived || !formData.name.trim()}>
                {editingCampaign ? "Save Changes" : "Create Campaign"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteCampaignId} onOpenChange={(open) => !open && setDeleteCampaignId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Campaign</DialogTitle>
            <DialogDescription>Are you sure you want to delete this campaign? This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 p-4">
            <Button variant="outline" onClick={() => setDeleteCampaignId(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}