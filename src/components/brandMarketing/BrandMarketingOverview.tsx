import type { MarketingStrategy, ContentStrategy } from "@/lib/demo/brandMarketingData";
import { useMemo } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BarChart2,
  Calendar,
  CalendarDays,
  DollarSign,
  Filter,
  LayoutDashboard,
  PieChart,
  Plus,
  Search,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Kpi,
  PageHeader,
  StatusBadge,
  ClientDot,
  EmptyState,
  Bar,
  DemoBadge,
} from "@/components/app/ui-bits";
import { useDemo } from "@/lib/demo/store";
import { useBrandMarketing } from "@/components/brand/useBrandMarketing";
import { type Campaign } from "@/lib/demo/data";
import {
  type MarketingPlan,
  type MarketingChannel,
  type MarketingCalendarEvent,
  type MarketingPlanStatus,
  type ChannelType,
  MARKETING_PLAN_STATUSES,
  CHANNEL_TYPES,
  getPlanStatusBadge,
  getCampaignStatusBadge,
  getChannelStatusBadge,
  getCalendarEventColor,
} from "@/lib/demo/brandMarketingData";
import { summarizeBrandMarketing, getUpcomingCalendarEvents } from "@/lib/demo/brandMarketingMetrics";
import { getBrandClientName, isOrgBrand } from "@/lib/demo/brandMetrics";
import { inr, num, pct, fmtDate, fmtRoas } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface BrandMarketingOverviewSearchParams {
  query?: string;
  status?: string;
  view?: "overview" | "plans" | "campaigns" | "channels" | "calendar";
}

export function BrandMarketingOverview() {
  const { brandId, isArchived, isValid, workspace } = useBrandMarketing();
  const navigate = useNavigate({ from: "/brand/marketing/overview" });
  const search = useSearch({ from: "/brand/marketing/overview" });
  const { update, marketingPlans, campaigns: allCampaigns, marketingChannels, marketingCalendarEvents, contentStrategies, marketingStrategies } = useDemo();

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

  const view = (search.view as "overview" | "plans" | "campaigns" | "channels" | "calendar") || "overview";
  const query = search.query || "";
  const status = search.status || "all";

  const plans = useMemo(
    () => marketingPlans.filter((p) => p.brandId === brandId),
    [brandId, marketingPlans]
  );
  const campaigns = useMemo(
    () => allCampaigns.filter((c) => c.brandId === brandId),
    [brandId, allCampaigns]
  );
  const channels = useMemo(
    () => marketingChannels.filter((c) => c.brandId === brandId),
    [brandId, marketingChannels]
  );
  const calendarEvents = useMemo(
    () => marketingCalendarEvents.filter((e) => e.brandId === brandId),
    [brandId, marketingCalendarEvents]
  );
  const filteredContentStrategies = useMemo(
    () => contentStrategies.filter((c) => c.brandId === brandId),
    [brandId, contentStrategies]
  );
  const filteredMarketingStrategies = useMemo(
    () => marketingStrategies.filter((m) => m.brandId === brandId),
    [brandId, marketingStrategies]
  );

  const summary = useMemo(
    () => summarizeBrandMarketing(brandId, marketingPlans, campaigns, marketingChannels, filteredContentStrategies, marketingCalendarEvents),
    [brandId, marketingPlans, campaigns, marketingChannels, filteredContentStrategies, marketingCalendarEvents]
  );

  const upcomingEvents = useMemo(
    () => getUpcomingCalendarEvents(calendarEvents, 5),
    [calendarEvents]
  );

  const activePlan = plans.find((p) => p.status === "Active") || plans[0];
  const activeCampaigns = campaigns.filter((c) => c.status === "Active");
  const strategy = filteredMarketingStrategies[0];

  const updateSearch = (patch: Partial<BrandMarketingOverviewSearchParams>) => {
    void navigate({
      to: `/brand/marketing/overview`,
      search: (prev) => {
        const next = { ...prev, ...patch };
        Object.keys(next).forEach((key) => {
          if (!next[key as keyof BrandMarketingOverviewSearchParams]) {
            delete next[key as keyof BrandMarketingOverviewSearchParams];
          }
        });
        return next;
      },
      replace: true,
    });
  };

  const clearSearch = () => {
    void navigate({
      to: `/brand/marketing/overview`,
      search: (prev) => ({ view: prev.view }),
      replace: true,
    });
  };

  const hasActiveFilters = query.trim().length > 0 || status !== "all";

  return (
    <div className="min-w-0">
      <PageHeader
        title="Marketing Overview"
        description="Marketing strategy, plans, campaigns, and performance for this brand."
        actions={
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" asChild>
              <Link to="/brand">
                <ArrowUpRight className="size-3.5 mr-1" />
                Brand Profile
              </Link>
            </Button>
            {!isArchived && (
              <Button size="sm" onClick={() => updateSearch({ view: "plans" })}>
                <Plus className="size-3.5 mr-1" />
                New Plan
              </Button>
            )}
          </div>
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
                This brand has been archived. Marketing data is shown in read-only mode.{" "}
                <Link to="/brand" className="text-destructive underline">
                  View brand profile
                </Link>
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <DemoBadge />
          <span className="text-xs text-muted-foreground">Demo data · sample metrics · not live platform data</span>
        </div>
        <div className="flex items-center gap-2" role="group" aria-label="Marketing view">
          {[
            { value: "overview", label: "Overview", icon: LayoutDashboard },
            { value: "plans", label: "Plans", icon: Target },
            { value: "campaigns", label: "Campaigns", icon: PieChart },
            { value: "channels", label: "Channels", icon: BarChart2 },
            { value: "calendar", label: "Calendar", icon: CalendarDays },
          ].map((v) => (
            <Button
              key={v.value}
              variant={view === v.value ? "secondary" : "ghost"}
              size="sm"
              className="min-h-9 gap-1.5 px-2.5"
              onClick={() => updateSearch({ view: v.value === "plans" || v.value === "campaigns" || v.value === "channels" || v.value === "calendar" ? v.value : "overview" })}
            >
              <v.icon className="size-3.5" />
              {v.label}
            </Button>
          ))}
        </div>
      </div>

      {view === "overview" && (
        <BrandMarketingOverviewTab
          summary={summary}
          activePlan={activePlan}
          activeCampaigns={activeCampaigns}
          upcomingEvents={upcomingEvents}
          strategy={strategy}
          contentStrategies={filteredContentStrategies}
          plans={plans}
          campaigns={campaigns}
          channels={channels}
        />
      )}

      {view === "plans" && (
        <BrandMarketingPlansTab
          plans={plans}
          query={query}
          status={status}
          hasActiveFilters={hasActiveFilters}
          onUpdateSearch={updateSearch}
          onClearSearch={clearSearch}
        />
      )}

      {view === "campaigns" && (
        <BrandMarketingCampaignsTab
          campaigns={campaigns}
          query={query}
          status={status}
          hasActiveFilters={hasActiveFilters}
          onUpdateSearch={updateSearch}
          onClearSearch={clearSearch}
        />
      )}

      {view === "channels" && (
        <BrandMarketingChannelsTab
          channels={channels}
          query={query}
          onUpdateSearch={updateSearch}
          onClearSearch={clearSearch}
        />
      )}

      {view === "calendar" && (
        <BrandMarketingCalendarTab
          calendarEvents={calendarEvents}
          plans={plans}
          campaigns={campaigns}
          onUpdateSearch={updateSearch}
        />
      )}
    </div>
  );
}

function BrandMarketingOverviewTab({
  summary,
  activePlan,
  activeCampaigns,
  upcomingEvents,
  strategy,
  contentStrategies,
  plans,
  campaigns,
  channels,
}: {
  summary: ReturnType<typeof summarizeBrandMarketing>;
  activePlan: MarketingPlan | undefined;
  activeCampaigns: Campaign[];
  upcomingEvents: MarketingCalendarEvent[];
  strategy: MarketingStrategy | undefined;
  contentStrategies: ContentStrategy[];
  plans: MarketingPlan[];
  campaigns: Campaign[];
  channels: MarketingChannel[];
}) {
  const navigate = useNavigate({ from: "/brand/marketing/overview" });
  const updateSearch = (patch: Partial<BrandMarketingOverviewSearchParams>) => void navigate({ to: ".", search: (previous) => ({ ...previous, ...patch }), replace: true });
  return (
    <>
      <section aria-label="Marketing KPIs" className="mb-6">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <Kpi
            label="Active Plan"
            value={activePlan?.name || "None"}
            hint={activePlan ? `${activePlan.status} · ${inr(activePlan.spentBudget)} / ${inr(activePlan.budget)}` : "No active plan"}
            icon={Target}
            iconClassName="text-blue-500"
          />
          <Kpi
            label="Active Campaigns"
            value={String(summary.campaigns.activeCount)}
            hint={`${summary.campaigns.total} total campaigns`}
            icon={PieChart}
            iconClassName="text-green-500"
            badge={summary.campaigns.activeCount > 0 ? "Running" : "Demo"}
          />
          <Kpi
            label="Total Spend (Active)"
            value={inr(summary.campaigns.totalActualSpend)}
            hint={`Planned: ${inr(summary.campaigns.totalPlannedBudget)}`}
            icon={DollarSign}
            iconClassName="text-yellow-500"
            invert
          />
          <Kpi
            label="Portfolio ROAS"
            value={summary.campaigns.overallRoas > 0 ? summary.campaigns.overallRoas.toFixed(2) + "x" : "—"}
            hint={`Revenue: ${inr(summary.campaigns.totalRevenue)}`}
            icon={TrendingUp}
            iconClassName={summary.campaigns.overallRoas >= 2 ? "text-green-500" : summary.campaigns.overallRoas > 0 ? "text-yellow-500" : "text-muted-foreground"}
            tag="Calculated"
          />
          <Kpi
            label="Marketing Channels"
            value={String(summary.channels.activeCount)}
            hint={`${summary.channels.total} total · ${summary.channels.byType["Paid Ads"] || 0} paid`}
            icon={Users}
            iconClassName="text-purple-500"
          />
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="ds-section-title font-semibold">Active Marketing Plan</h2>
            {activePlan && (
              <Button variant="ghost" size="sm" asChild>
                <Link to="/brand/marketing/overview" search={{ view: "plans" }}>
                  View All <ArrowRight className="size-3.5 ml-1" />
                </Link>
              </Button>
            )}
          </div>

          {activePlan ? (
            <Card>
              <CardContent className="pt-0 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold truncate">{activePlan.name}</h3>
                      <Badge className={getPlanStatusBadge(activePlan.status)}>{activePlan.status}</Badge>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{activePlan.description}</p>
                    <div className="mt-2 flex flex-wrap gap-2 text-xs text-muted-foreground">
                      <span>{fmtDate(activePlan.startDate)} – {fmtDate(activePlan.endDate)}</span>
                      <span>Budget: {inr(activePlan.budget)}</span>
                      <span>Spent: {inr(activePlan.spentBudget)} ({pct(activePlan.budget > 0 ? (activePlan.spentBudget / activePlan.budget) * 100 : 0)})</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button variant="outline" size="sm" asChild>
                      <Link to="/brand/marketing/overview" search={{ view: "plans" }}>
                        View Details
                      </Link>
                    </Button>
                    <Button size="sm" asChild>
                      <Link to="/brand/marketing/overview" search={{ view: "campaigns" }}>
                        <Plus className="size-3.5 mr-1" />
                        Add Campaign
                      </Link>
                    </Button>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <div className="mb-2 flex justify-between text-sm">
                    <span>Budget Utilization</span>
                    <span className="font-medium">{pct(activePlan.budget > 0 ? (activePlan.spentBudget / activePlan.budget) * 100 : 0)}</span>
                  </div>
                  <Bar value={activePlan.budget > 0 ? (activePlan.spentBudget / activePlan.budget) * 100 : 0} />
                </div>

                <div className="border-t pt-4">
                  <h4 className="font-medium mb-3">Objectives</h4>
                  <ul className="space-y-1 text-sm">
                    {activePlan.objectives.slice(0, 3).map((obj, i) => (
                      <li key={i} className="flex items-center gap-2 text-muted-foreground">
                        <span className="size-1.5 rounded-full bg-primary" />
                        {obj}
                      </li>
                    ))}
                    {activePlan.objectives.length > 3 && (
                      <li className="text-xs text-muted-foreground">+{activePlan.objectives.length - 3} more</li>
                    )}
                  </ul>
                </div>

                <div className="border-t pt-4">
                  <h4 className="font-medium mb-3">Channels</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {activePlan.channels.map((ch) => (
                      <Badge key={ch} variant="secondary" className="text-xs">{ch}</Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="pt-0">
                <EmptyState
                  title="No active marketing plan"
                  hint="Create a marketing plan to organize your campaigns and track performance."
                  action={
                    <Button size="sm" onClick={() => updateSearch({ view: "plans" })}>
                      <Plus className="size-3.5 mr-1" />
                      Create Plan
                    </Button>
                  }
                />
              </CardContent>
            </Card>
          )}
        </section>

        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="ds-section-title font-semibold">Active Campaigns</h2>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/brand/marketing/overview" search={{ view: "campaigns" }}>
                View All <ArrowRight className="size-3.5 ml-1" />
              </Link>
            </Button>
          </div>

          {activeCampaigns.length > 0 ? (
            <Card>
              <CardContent className="pt-0">
                <div className="space-y-3">
                  {activeCampaigns.slice(0, 3).map((campaign) => (
                    <Link
                      key={campaign.id}
                      to="/brand/marketing/overview" search={{ view: "campaigns" }}
                      className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/30 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={cn("flex size-10 items-center justify-center rounded-lg", getCalendarEventColor(campaign.channel as any))}>
                          <PieChart className="size-5 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium truncate">{campaign.name}</p>
                          <p className="text-xs text-muted-foreground">{campaign.channel} · {campaign.campaignType}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-right">
                        <div className="text-right">
                          <p className="font-medium text-green-600">{fmtRoas(campaign.spend > 0 ? campaign.revenue / campaign.spend : 0)}</p>
                          <p className="text-xs text-muted-foreground">ROAS</p>
                        </div>
                        <Badge className={getCampaignStatusBadge(campaign.status)}>{campaign.status}</Badge>
                        <ArrowRight className="size-4 text-muted-foreground" />
                      </div>
                    </Link>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="pt-0">
                <EmptyState
                  title="No active campaigns"
                  hint="Create campaigns within your marketing plan to track performance."
                  action={
                    <Button size="sm" onClick={() => updateSearch({ view: "campaigns" })}>
                      <Plus className="size-3.5 mr-1" />
                      Create Campaign
                    </Button>
                  }
                />
              </CardContent>
            </Card>
          )}
        </section>

        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="ds-section-title font-semibold">Marketing Strategy</h2>
            {strategy && (
              <Button variant="ghost" size="sm" asChild>
                <Link to={`/brand/marketing/strategy`}>
                  View Strategy <ArrowRight className="size-3.5 ml-1" />
                </Link>
              </Button>
            )}
          </div>

          {strategy ? (
            <Card>
              <CardContent className="pt-0 space-y-4">
                <div>
                  <h3 className="font-semibold">Positioning</h3>
                  <p className="mt-1 text-sm text-muted-foreground line-clamp-3">{strategy.positioning}</p>
                </div>
                <div>
                  <h3 className="font-semibold">Value Proposition</h3>
                  <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{strategy.valueProposition}</p>
                </div>
                <div>
                  <h3 className="font-semibold">Key Objectives</h3>
                  <ul className="mt-1 space-y-1 text-sm">
                    {strategy.objectives.slice(0, 3).map((obj, i) => (
                      <li key={i} className="flex items-center gap-2 text-muted-foreground">
                        <span className="size-1.5 rounded-full bg-primary" />
                        {obj}
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="pt-0">
                <EmptyState
                  title="No marketing strategy defined"
                  hint="Define your brand positioning, target audience, and marketing objectives."
                  action={
                    <Button size="sm" onClick={() => navigate({ to: `/brand/marketing/strategy` })}>
                      <Plus className="size-3.5 mr-1" />
                      Create Strategy
                    </Button>
                  }
                />
              </CardContent>
            </Card>
          )}
        </section>
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-2">
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="ds-section-title font-semibold">Content Strategy</h2>
            {contentStrategies[0] && (
              <Button variant="ghost" size="sm" asChild>
                <Link to={`/brand/marketing/content`}>
                  View Strategy <ArrowRight className="size-3.5 ml-1" />
                </Link>
              </Button>
            )}
          </div>
          <Card>
            <CardContent className="pt-0">
              {contentStrategies[0] ? (
                <div className="space-y-4">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <p className="text-xs text-muted-foreground">Pillars</p>
                      <p className="font-medium">{contentStrategies[0].pillars.join(", ")}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Formats</p>
                      <p className="font-medium">{contentStrategies[0].formats.join(", ")}</p>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Tone of Voice</p>
                    <p className="text-sm line-clamp-2 text-muted-foreground">{contentStrategies[0].toneOfVoice}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Key Themes</p>
                    <p className="text-sm">{contentStrategies[0].themes.slice(0, 3).join(", ")}{contentStrategies[0].themes.length > 3 ? "..." : ""}</p>
                  </div>
                </div>
              ) : (
                <EmptyState
                  title="No content strategy defined"
                  hint="Define content pillars, formats, and tone of voice."
                  action={
                    <Button size="sm" onClick={() => navigate({ to: `/brand/marketing/content` })}>
                      <Plus className="size-3.5 mr-1" />
                      Create Content Strategy
                    </Button>
                  }
                />
              )}
            </CardContent>
          </Card>
        </section>

        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="ds-section-title font-semibold">Upcoming Marketing Activities</h2>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/brand/marketing/overview" search={{ view: "calendar" }}>
                View Calendar <ArrowRight className="size-3.5 ml-1" />
              </Link>
            </Button>
          </div>
          <Card>
            <CardContent className="pt-0">
              {upcomingEvents.length > 0 ? (
                <div className="space-y-3">
                  {upcomingEvents.map((event) => (
                    <Link
                      key={event.id}
                      to="/brand/marketing/overview" search={{ view: "calendar" }}
                      className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/30 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={cn("flex size-10 items-center justify-center rounded-lg", getCalendarEventColor(event.type))}>
                          <Calendar className="size-5 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium truncate">{event.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {fmtDate(event.startDate)} · {event.channel || "General"} · {event.type}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="text-xs">{event.status}</Badge>
                        <ArrowRight className="size-4 text-muted-foreground" />
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No upcoming activities"
                  hint="Schedule marketing activities in the calendar view."
                  action={
                    <Button size="sm" onClick={() => updateSearch({ view: "calendar" })}>
                      <Plus className="size-3.5 mr-1" />
                      Add Activity
                    </Button>
                  }
                />
              )}
            </CardContent>
          </Card>
        </section>
      </div>
    </>
  );
}

function BrandMarketingPlansTab({
  plans,
  query,
  status,
  hasActiveFilters,
  onUpdateSearch,
  onClearSearch,
}: {
  plans: MarketingPlan[];
  query: string;
  status: string;
  hasActiveFilters: boolean;
  onUpdateSearch: (patch: Partial<BrandMarketingOverviewSearchParams>) => void;
  onClearSearch: () => void;
}) {
  const filteredPlans = plans.filter((plan) => {
    const matchesQuery = query.trim().length === 0 ||
      plan.name.toLowerCase().includes(query.toLowerCase()) ||
      plan.description.toLowerCase().includes(query.toLowerCase()) ||
      plan.objectives.some((o) => o.toLowerCase().includes(query.toLowerCase()));
    const matchesStatus = status === "all" || plan.status === status;
    return matchesQuery && matchesStatus;
  });

  const sortedPlans = [...filteredPlans].sort((a, b) =>
    new Date(b.updatedAt ?? "").getTime() - new Date(a.updatedAt ?? "").getTime()
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="ds-section-title font-semibold">Marketing Plans ({sortedPlans.length})</h2>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={onClearSearch}>
              <Filter className="size-3.5 mr-1" />
              Clear filters
            </Button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Input
            value={query}
            onChange={(e) => onUpdateSearch({ query: e.target.value })}
            placeholder="Search plans..."
            className="w-64"
          />
          <Button size="sm" onClick={() => onUpdateSearch({ view: "plans" })}>
            <Plus className="size-3.5 mr-1" />
            New Plan
          </Button>
        </div>
      </div>

      {sortedPlans.length === 0 ? (
        <Card>
          <CardContent className="pt-0">
            <EmptyState
              title={plans.length === 0 ? "No marketing plans yet" : "No plans match filters"}
              hint={plans.length === 0 ? "Create your first marketing plan to organize campaigns and track performance." : "Try adjusting your search or filters."}
              action={
                plans.length === 0 ? (
                  <Button size="sm" onClick={() => onUpdateSearch({ view: "plans" })}>
                    <Plus className="size-3.5 mr-1" />
                    Create Plan
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" onClick={onClearSearch}>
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
                      <span>Spent: {inr(plan.spentBudget)} ({pct(plan.budget > 0 ? (plan.spentBudget / plan.budget) * 100 : 0)})</span>
                      <span>{plan.channels.length} channels</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 p-4 border-l">
                    <Button variant="outline" size="sm" asChild>
                      <Link to="/brand/marketing/plans" search={{ record: plan.id }}>
                        View Details
                      </Link>
                    </Button>
                    <Button size="sm" asChild>
                      <Link to="/brand/marketing/overview" search={{ view: "campaigns" }}>
                        <Plus className="size-3.5 mr-1" />
                        Add Campaign
                      </Link>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function BrandMarketingCampaignsTab({
  campaigns,
  query,
  status,
  hasActiveFilters,
  onUpdateSearch,
  onClearSearch,
}: {
  campaigns: Campaign[];
  query: string;
  status: string;
  hasActiveFilters: boolean;
  onUpdateSearch: (patch: Partial<BrandMarketingOverviewSearchParams>) => void;
  onClearSearch: () => void;
}) {
  const filteredCampaigns = campaigns.filter((campaign) => {
    const matchesQuery = query.trim().length === 0 ||
      campaign.name.toLowerCase().includes(query.toLowerCase()) ||
      (campaign.description ?? "").toLowerCase().includes(query.toLowerCase()) ||
      campaign.objective.toLowerCase().includes(query.toLowerCase());
    const matchesStatus = status === "all" || campaign.status === status;
    return matchesQuery && matchesStatus;
  });

  const sortedCampaigns = [...filteredCampaigns].sort((a, b) =>
    new Date(b.updatedAt ?? "").getTime() - new Date(a.updatedAt ?? "").getTime()
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="ds-section-title font-semibold">Campaigns ({sortedCampaigns.length})</h2>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={onClearSearch}>
              <Filter className="size-3.5 mr-1" />
              Clear filters
            </Button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Input
            value={query}
            onChange={(e) => onUpdateSearch({ query: e.target.value })}
            placeholder="Search campaigns..."
            className="w-64"
          />
          <Button size="sm" onClick={() => onUpdateSearch({ view: "campaigns" })}>
            <Plus className="size-3.5 mr-1" />
            New Campaign
          </Button>
        </div>
      </div>

      {sortedCampaigns.length === 0 ? (
        <Card>
          <CardContent className="pt-0">
            <EmptyState
              title={campaigns.length === 0 ? "No campaigns yet" : "No campaigns match filters"}
              hint={campaigns.length === 0 ? "Create campaigns within your marketing plan to track performance." : "Try adjusting your search or filters."}
              action={
                campaigns.length === 0 ? (
                  <Button size="sm" onClick={() => onUpdateSearch({ view: "campaigns" })}>
                    <Plus className="size-3.5 mr-1" />
                    Create Campaign
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" onClick={onClearSearch}>
                    Clear filters
                  </Button>
                )
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {sortedCampaigns.map((campaign) => (
            <Card key={campaign.id} className="hover:border-primary/40 transition-colors">
              <CardContent className="pt-0">
                <div className="flex items-center justify-between gap-4 p-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={cn("flex size-10 items-center justify-center rounded-lg", getCalendarEventColor(campaign.channel as any))}>
                      <PieChart className="size-5 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium truncate">{campaign.name}</p>
                      <p className="text-xs text-muted-foreground">{campaign.channel} · {campaign.campaignType} · {fmtDate(campaign.startDate ?? "")} – {fmtDate(campaign.endDate ?? "")}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right hidden sm:block">
                      <p className="font-medium text-green-600">{fmtRoas(campaign.spend > 0 ? campaign.revenue / campaign.spend : 0)}</p>
                      <p className="text-xs text-muted-foreground">ROAS</p>
                    </div>
                    <div className="text-right hidden sm:block">
                      <p className="font-medium">{inr(campaign.spend)}</p>
                      <p className="text-xs text-muted-foreground">Spend</p>
                    </div>
                    <Badge className={getCampaignStatusBadge(campaign.status)}>{campaign.status}</Badge>
                    <Button variant="ghost" size="icon" className="size-9" asChild>
                      <Link to="/brand/marketing/campaigns" search={{ record: campaign.id }}>
                        <ArrowRight className="size-4" />
                      </Link>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function BrandMarketingChannelsTab({
  channels,
  query,
  onUpdateSearch,
  onClearSearch,
}: {
  channels: MarketingChannel[];
  query: string;
  onUpdateSearch: (patch: Partial<BrandMarketingOverviewSearchParams>) => void;
  onClearSearch: () => void;
}) {
  const filteredChannels = channels.filter((channel) => {
    const matchesQuery = query.trim().length === 0 ||
      channel.platform.toLowerCase().includes(query.toLowerCase()) ||
      channel.accountName.toLowerCase().includes(query.toLowerCase()) ||
      channel.objectives.some((o) => o.toLowerCase().includes(query.toLowerCase()));
    return matchesQuery;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="ds-section-title font-semibold">Marketing Channels ({filteredChannels.length})</h2>
          {query && (
            <Button variant="ghost" size="sm" onClick={onClearSearch}>
              <Filter className="size-3.5 mr-1" />
              Clear search
            </Button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Input
            value={query}
            onChange={(e) => onUpdateSearch({ query: e.target.value })}
            placeholder="Search channels..."
            className="w-64"
          />
          <Button size="sm" onClick={() => onUpdateSearch({ view: "channels" })}>
            <Plus className="size-3.5 mr-1" />
            Add Channel
          </Button>
        </div>
      </div>

      {filteredChannels.length === 0 ? (
        <Card>
          <CardContent className="pt-0">
            <EmptyState
              title={channels.length === 0 ? "No marketing channels yet" : "No channels match search"}
              hint={channels.length === 0 ? "Connect your marketing channels to track performance and manage campaigns." : "Try a different search term."}
              action={
                channels.length === 0 ? (
                  <Button size="sm" onClick={() => onUpdateSearch({ view: "channels" })}>
                    <Plus className="size-3.5 mr-1" />
                    Add Channel
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" onClick={onClearSearch}>
                    Clear search
                  </Button>
                )
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredChannels.map((channel) => (
            <Card key={channel.id} className="hover:border-primary/40 transition-colors">
              <CardContent className="pt-0 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex size-12 items-center justify-center rounded-lg bg-primary/10">
                      {channel.type === "SEO" && <BarChart2 className="size-6 text-primary" />}
                      {channel.type === "Social Media" && <Users className="size-6 text-primary" />}
                      {channel.type === "Paid Ads" && <TrendingUp className="size-6 text-primary" />}
                      {channel.type === "Email" && <Calendar className="size-6 text-primary" />}
                      {channel.type === "Website" && <LayoutDashboard className="size-6 text-primary" />}
                      {channel.type === "Content" && <PieChart className="size-6 text-primary" />}
                      {channel.type === "Influencer" && <Target className="size-6 text-primary" />}
                      {channel.type === "Other" && <Target className="size-6 text-primary" />}
                    </div>
                    <div>
                      <p className="font-medium">{channel.platform}</p>
                      <p className="text-xs text-muted-foreground">{channel.accountName}</p>
                    </div>
                  </div>
                  <Badge className={getChannelStatusBadge(channel.status)}>{channel.status}</Badge>
                </div>
                <div className="mt-4 space-y-2 text-sm">
                  <p className="text-muted-foreground truncate">{channel.url}</p>
                  <p className="text-muted-foreground line-clamp-2">{channel.notes || "No notes"}</p>
                  <div className="flex flex-wrap gap-1">
                    {channel.objectives.slice(0, 2).map((obj, i) => (
                      <Badge key={i} variant="secondary" className="text-[10px]">{obj}</Badge>
                    ))}
                    {channel.objectives.length > 2 && (
                      <Badge variant="outline" className="text-[10px]">+{channel.objectives.length - 2}</Badge>
                    )}
                  </div>
                  <div className="mt-4 pt-4 border-t flex items-center justify-end gap-2">
                    <Button variant="ghost" size="sm" asChild>
                      <Link to="/brand/marketing/channels" search={{ record: channel.id }}>
                        View Details
                      </Link>
                    </Button>
                    <Button size="sm" asChild>
                      <Link to="/brand/marketing/overview" search={{ view: "campaigns" }}>
                        <Plus className="size-3.5 mr-1" />
                        Campaign
                      </Link>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function BrandMarketingCalendarTab({
  calendarEvents,
  plans,
  campaigns,
  onUpdateSearch,
}: {
  calendarEvents: MarketingCalendarEvent[];
  plans: MarketingPlan[];
  campaigns: Campaign[];
  onUpdateSearch: (patch: Partial<BrandMarketingOverviewSearchParams>) => void;
}) {
  const sortedEvents = [...calendarEvents].sort((a, b) =>
    new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
  );

  const planMap = new Map(plans.map((p) => [p.id, p.name]));
  const campaignMap = new Map(campaigns.map((c) => [c.id, c.name]));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="ds-section-title font-semibold">Marketing Calendar ({sortedEvents.length})</h2>
        </div>
        <Button size="sm" onClick={() => onUpdateSearch({ view: "calendar" })}>
          <Plus className="size-3.5 mr-1" />
          Add Event
        </Button>
      </div>

      {sortedEvents.length === 0 ? (
        <Card>
          <CardContent className="pt-0">
            <EmptyState
              title="No marketing calendar events"
              hint="Schedule campaign launches, content publishing, milestones, and reviews."
              action={
                <Button size="sm" onClick={() => onUpdateSearch({ view: "calendar" })}>
                  <Plus className="size-3.5 mr-1" />
                  Add Event
                </Button>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="pt-0">
            <div className="space-y-3">
              {sortedEvents.map((event) => {
                const planName = event.planId ? planMap.get(event.planId) : null;
                const campaignName = event.campaignId ? campaignMap.get(event.campaignId) : null;

                return (
                  <Link
                    key={event.id}
                    to="/brand/marketing/calendar" search={{ record: event.id }}
                    className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/30 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={cn("flex size-10 items-center justify-center rounded-lg", getCalendarEventColor(event.type))}>
                        <Calendar className="size-5 text-primary" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium truncate">{event.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {fmtDate(event.startDate)}{event.startDate !== event.endDate ? ` – ${fmtDate(event.endDate)}` : ""} · {event.type}{event.channel ? ` · ${event.channel}` : ""}
                          {planName && ` · Plan: ${planName}`}
                          {campaignName && ` · Campaign: ${campaignName}`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <Badge variant="secondary" className="text-xs">{event.status}</Badge>
                      <ArrowRight className="size-4 text-muted-foreground" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}