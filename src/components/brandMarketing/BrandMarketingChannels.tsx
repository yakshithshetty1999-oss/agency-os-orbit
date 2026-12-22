import { Save } from "lucide-react";
import { Modal } from "@/components/brand/ui";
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
  Edit,
  Filter,
  Globe,
  Plus,
  Search,
  Target,
  Trash2,
  TrendingUp,
  Users,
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
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { FormField } from "@/components/brand/ui";
import { PageHeader, StatusBadge, EmptyState } from "@/components/app/ui-bits";
import { useDemo } from "@/lib/demo/store";
import { useBrandMarketing } from "@/components/brand/useBrandMarketing";
import {
  type MarketingChannel,
  type ChannelType,
  type ChannelStatus,
  CHANNEL_TYPES,
  CHANNEL_STATUSES,
  getChannelStatusBadge,
} from "@/lib/demo/brandMarketingData";
import { fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface MarketingChannelsSearchParams {
  query?: string;
  type?: string;
  status?: string;
}

export function BrandMarketingChannels() {
  const { brandId, isArchived, isValid } = useBrandMarketing();
  const navigate = useNavigate({ from: "/brand/marketing/channels" });
  const search = useSearch({ from: "/brand/marketing/channels" });
  const { update, marketingChannels } = useDemo();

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
  const type = search.type || "all";
  const status = search.status || "all";

  const channels = useMemo(
    () => marketingChannels.filter((c) => c.brandId === brandId),
    [brandId, marketingChannels]
  );

  const filteredChannels = useMemo(() => {
    return channels.filter((channel) => {
      const matchesQuery = query.trim().length === 0 ||
        channel.platform.toLowerCase().includes(query.toLowerCase()) ||
        channel.accountName.toLowerCase().includes(query.toLowerCase()) ||
        channel.url.toLowerCase().includes(query.toLowerCase()) ||
        channel.objectives.some((o) => o.toLowerCase().includes(query.toLowerCase()));
      const matchesType = type === "all" || channel.type === type;
      const matchesStatus = status === "all" || channel.status === status;
      return matchesQuery && matchesType && matchesStatus;
    });
  }, [channels, query, type, status]);

  const activeCount = channels.filter((c) => c.status === "Active").length;
  const typeCounts = CHANNEL_TYPES.reduce((acc, t) => {
    acc[t] = channels.filter((c) => c.type === t).length;
    return acc;
  }, {} as Record<ChannelType, number>);

  const updateSearch = (patch: Partial<MarketingChannelsSearchParams>) => {
    void navigate({
      to: `/brand/marketing/channels`,
      search: (prev) => {
        const next = { ...prev, ...patch };
        Object.keys(next).forEach((key) => {
          if (!next[key as keyof MarketingChannelsSearchParams]) {
            delete next[key as keyof MarketingChannelsSearchParams];
          }
        });
        return next;
      },
      replace: true,
    });
  };

  const clearSearch = () => {
    void navigate({
      to: `/brand/marketing/channels`,
      search: {},
      replace: true,
    });
  };

  const hasActiveFilters = query.trim().length > 0 || type !== "all" || status !== "all";

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingChannel, setEditingChannel] = useState<MarketingChannel | null>(null);
  const [deleteChannelId, setDeleteChannelId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    type: "Content" as ChannelType,
    platform: "",
    accountName: "",
    url: "",
    status: "Planned" as ChannelStatus,
    objectives: [] as string[],
    notes: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (editingChannel) {
      update("marketingChannels", (current: MarketingChannel[]) =>
        current.map((c) =>
          c.id === editingChannel.id
            ? { ...c, ...formData, updatedAt: new Date().toISOString() }
            : c,
        ),
      );
      toast.success("Marketing channel updated");
    } else {
      const newChannel: MarketingChannel = {
        id: `mch${Date.now()}`,
        brandId,
        ...formData,
        connectedAt: null,
        lastSyncAt: null,
        createdBy: "demo-user-1",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        archivedAt: null,
        archivedBy: null,
      };
      update("marketingChannels", (current: MarketingChannel[]) => [...current, newChannel]);
      toast.success("Marketing channel added");
    }
    setEditDialogOpen(false);
    setEditingChannel(null);
    setFormData({
      type: "Content",
      platform: "",
      accountName: "",
      url: "",
      status: "Planned",
      objectives: [],
      notes: "",
    });
  };

  const handleDelete = () => {
    if (!deleteChannelId) return;

    update("marketingChannels", (current: MarketingChannel[]) =>
      current.filter((c) => c.id !== deleteChannelId),
    );
    toast.success("Marketing channel deleted");
    setDeleteChannelId(null);
  };

  const handleOpenEdit = (channel: MarketingChannel) => {
    setEditingChannel(channel);
    setFormData({
      type: channel.type,
      platform: channel.platform,
      accountName: channel.accountName,
      url: channel.url,
      status: channel.status,
      objectives: channel.objectives,
      notes: channel.notes,
    });
    setEditDialogOpen(true);
  };

  const handleNewChannel = () => {
    setEditingChannel(null);
    setFormData({
      type: "Content",
      platform: "",
      accountName: "",
      url: "",
      status: "Planned",
      objectives: [],
      notes: "",
    });
    setEditDialogOpen(true);
  };

  const getChannelIcon = (type: ChannelType) => {
    switch (type) {
      case "SEO": return <BarChart2 className="size-5" />;
      case "Social Media": return <Users className="size-5" />;
      case "Paid Ads": return <TrendingUp className="size-5" />;
      case "Email": return <Calendar className="size-5" />;
      case "Website": return <Globe className="size-5" />;
      case "Content": return <Calendar className="size-5" />;
      case "Influencer": return <Target className="size-5" />;
      default: return <Target className="size-5" />;
    }
  };

  const getTypeColor = (type: ChannelType) => {
    switch (type) {
      case "SEO": return "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400";
      case "Social Media": return "bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400";
      case "Paid Ads": return "bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400";
      case "Email": return "bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400";
      case "Website": return "bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400";
      case "Content": return "bg-pink-100 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400";
      case "Influencer": return "bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400";
      default: return "bg-gray-100 dark:bg-gray-900/30 text-gray-600 dark:text-gray-400";
    }
  };

  return (
    <div className="min-w-0">
      <PageHeader
        title="Marketing Channels"
        description="Manage your brand's marketing channels across SEO, social media, paid ads, email, and more."
        actions={
          <Button size="sm" onClick={handleNewChannel}>
            <Plus className="size-3.5 mr-1" />
            Add Channel
          </Button>
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-4">
        <Kpi
          label="Total Channels"
          value={String(marketingChannels.filter((c) => c.brandId === brandId).length)}
          icon={Globe}
          iconClassName="text-blue-500"
        />
        <Kpi
          label="Active Channels"
          value={String(activeCount)}
          icon={Globe}
          iconClassName="text-green-500"
          hint="Connected"
        />
        <Kpi
          label="Channel Types"
          value={String(Object.keys(typeCounts).filter((k) => typeCounts[k as ChannelType] > 0).length)}
          icon={Globe}
          iconClassName="text-purple-500"
          hint={`${CHANNEL_TYPES.length} types`}
        />
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="ds-section-title font-semibold">Channels ({filteredChannels.length})</h2>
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
            placeholder="Search channels..."
            className="w-64"
          />
          <select
            value={type}
            onChange={(e) => updateSearch({ type: e.target.value })}
            className="h-9 rounded-md border bg-card px-2 text-sm w-40"
          >
            <option value="all">All Types</option>
            {CHANNEL_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <select
            value={status}
            onChange={(e) => updateSearch({ status: e.target.value })}
            className="h-9 rounded-md border bg-card px-2 text-sm"
          >
            <option value="all">All Statuses</option>
            {CHANNEL_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {filteredChannels.length === 0 ? (
        <Card>
          <CardContent className="pt-0">
            <EmptyState
              title={marketingChannels.filter((c) => c.brandId === brandId).length === 0 ? "No marketing channels yet" : "No channels match filters"}
              hint={marketingChannels.filter((c) => c.brandId === brandId).length === 0 ? "Connect your marketing channels to track performance and manage campaigns." : "Try adjusting your search or filters."}
              action={
                marketingChannels.filter((c) => c.brandId === brandId).length === 0 ? (
                  <Button size="sm" onClick={handleNewChannel}>
                    <Plus className="size-3.5 mr-1" />
                    Add Channel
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
          {filteredChannels.map((channel) => (
            <Card key={channel.id} className="hover:border-primary/40 transition-colors">
              <CardContent className="pt-0 p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className={cn("flex size-12 items-center justify-center rounded-lg", getTypeColor(channel.type))}>
                      {getChannelIcon(channel.type)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold">{channel.platform}</h3>
                        <Badge variant="secondary" className="text-xs">{channel.type}</Badge>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">{channel.accountName}</p>
                      <p className="text-xs text-muted-foreground truncate max-w-md">{channel.url}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <Badge className={getChannelStatusBadge(channel.status)}>{channel.status}</Badge>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button variant="ghost" size="icon" className="size-8" asChild>
                        <Link to="/brand/marketing/channels" search={{ record: channel.id }}>
                          <ArrowRight className="size-4" />
                        </Link>
                      </Button>
                      <Button variant="ghost" size="icon" className="size-8" onClick={() => handleOpenEdit(channel)}>
                        <Edit className="size-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="size-8" onClick={() => setDeleteChannelId(channel.id)}>
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingChannel ? "Edit Marketing Channel" : "Add Marketing Channel"}</DialogTitle>
            <DialogDescription>
              Connect and manage your brand's marketing channels across different platforms.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-5 pt-4">
            <div className="grid gap-4 md:grid-cols-2">
              <FormField label="Channel Type">
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as ChannelType })}
                  className="h-9 rounded-md border bg-card px-2 text-sm w-full"
                  required
                >
                  {CHANNEL_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </FormField>
              <FormField label="Status">
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as ChannelStatus })}
                  className="h-9 rounded-md border bg-card px-2 text-sm w-full"
                  required
                >
                  {CHANNEL_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </FormField>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <FormField label="Platform">
                <Input
                  value={formData.platform}
                  onChange={(e) => setFormData({ ...formData, platform: e.target.value })}
                  placeholder="e.g., Meta Ads, Google Search, Instagram"
                  required
                />
              </FormField>
              <FormField label="Account Name">
                <Input
                  value={formData.accountName}
                  onChange={(e) => setFormData({ ...formData, accountName: e.target.value })}
                  placeholder="e.g., @evolvingapes, Evolving Apes Meta Ads"
                  required
                />
              </FormField>
            </div>

            <FormField label="Channel URL">
              <Input
                type="url"
                value={formData.url}
                onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                placeholder="https://instagram.com/evolvingapes"
              />
            </FormField>

            <FormField label="Objectives (one per line)">
              <Textarea
                value={formData.objectives.join("\n")}
                onChange={(e) => setFormData({ ...formData, objectives: e.target.value.split("\n").filter(Boolean) })}
                placeholder="Rank top 3 for sustainable fashion keywords&#10;Increase organic traffic 40% YoY"
                className="min-h-[80px]"
              />
            </FormField>

            <FormField label="Notes">
              <Textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Focus on long-tail sustainable fashion keywords. Technical SEO audit completed Q4 2025."
                className="min-h-[80px]"
              />
            </FormField>

            <div className="flex justify-end gap-3 border-t pt-4">
              <Button type="button" variant="outline" onClick={() => { setEditDialogOpen(false); setEditingChannel(null); }}>
                Cancel
              </Button>
              <Button type="submit">
                <Save className="size-3.5 mr-1" />
                {editingChannel ? "Update Channel" : "Add Channel"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Modal open={!!deleteChannelId} onOpenChange={() => setDeleteChannelId(null)} title="Delete Marketing Channel?" description="This action cannot be undone. Campaigns using this channel will remain but will be unlinked.">
        <Button variant="destructive" onClick={handleDelete}>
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