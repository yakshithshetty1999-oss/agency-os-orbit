import { Link, useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { useMemo } from "react";
import {
  Archive,
  ArrowRight,
  ArrowUpRight,
  Building2,
  Calendar,
  CalendarDays,
  ChevronRight,
  DollarSign,
  Globe,
  LayoutDashboard,
  PieChart,
  Tag,
  TrendingUp,
  Users,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
import {
  type Brand,
  type BrandStatus,
  getBrandStatusBadge,
} from "@/lib/demo/brandData";
import { inr, num, pct, fmtDate } from "@/lib/format";

const fmtDateLong = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
const fmtDateShort = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
const fmtDateFull = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
import {
  getBrandClientName,
  isOrgBrand,
} from "@/lib/demo/brandMetrics";
import { cn } from "@/lib/utils";

export function BrandIndividualDashboard() {
  const { brandId } = useParams({ from: "/brands/$brandId/dashboard" });
  const navigate = useNavigate({ from: "/brands/$brandId/dashboard" });
  // Use route's useSearch for proper typing - requires route to have validateSearch
  const search = useSearch({ from: "/brands/$brandId/dashboard" });
  const { brands, clients, update } = useDemo();

  const brand = useMemo(() => brands.find((b) => b.id === brandId), [brands, brandId]);
  const client = useMemo(
    () => (brand?.clientId ? clients.find((c) => c.id === brand?.clientId) : null),
    [brand, clients],
  );

  const isOrgBrand = brand?.isOrganizationBrand || false;
  const isArchived = brand?.status === "Archived";

  if (!brand) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-muted-foreground">Loading brand dashboard...</p>
        </div>
      </div>
    );
  }

  // Calculate marketing metrics from campaign data
  const marketingMetrics = useMemo(() => {
    // In a real implementation, this would come from campaign data
    // For demo, we'll derive from brand metadata
    const hasWorkspace = !!brand.brandWorkspaceId;
    const budget = (brand.metadata?.["budget"] as number) || 0;
    const spend = (brand.metadata?.["spend"] as number) || 0;
    const revenue = (brand.metadata?.["revenue"] as number) || 0;
    const campaigns = (brand.metadata?.["campaigns"] as number) || 0;

    return {
      hasWorkspace,
      budget,
      spend,
      revenue,
      campaigns,
      roas: spend > 0 ? revenue / spend : 0,
      budgetUtilization: budget > 0 ? (spend / budget) * 100 : 0,
    };
  }, [brand]);

  // Agency assignments
  const agencyCount = 0; // Would come from brand-agency relationships
  const activeAgencies = 0;

  // Upcoming deliverables (mock data for demo)
  const upcomingDeliverables = [
    { id: "d1", title: "Q1 Creative Refresh", due: "2026-01-15", status: "In Progress", agency: "Northwind Growth" },
    { id: "d2", title: "Monthly Performance Report", due: "2026-01-10", status: "Pending Review", agency: "Northwind Growth" },
    { id: "d3", title: "Campaign Launch Assets", due: "2026-01-20", status: "Not Started", agency: "Studio Creative" },
  ];

  // Recent activities (mock data)
  const recentActivities = [
    { id: "a1", type: "status", title: "Brand status changed", detail: "Onboarding → Active", date: "2026-11-20", actor: "Yakshith Shetty" },
    { id: "a2", type: "workspace", title: "Brand OS workspace linked", detail: "evolving-apes workspace connected", date: "2026-11-18", actor: "System" },
    { id: "a3", type: "budget", title: "Budget updated", detail: "₹50,000 → ₹75,000 monthly", date: "2026-11-15", actor: "Arjun Rao" },
    { id: "a4", type: "agency", title: "Agency assigned", detail: "Northwind Growth assigned to paid media", date: "2026-11-10", actor: "Yakshith Shetty" },
    { id: "a5", type: "campaign", title: "New campaign created", detail: "Q1 Launch Campaign on Meta Ads", date: "2026-11-08", actor: "Priya Sharma" },
  ];

  return (
    <div className="min-w-0">
      <div className="mb-6">
        <PageHeader
          title={brand.name}
          description={brand.description || "No description provided"}
          actions={
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link to="/brands/$brandId" params={{ brandId: brand.id }}>
                  <ArrowUpRight className="size-3.5 mr-1" />
                  Brand Profile
                </Link>
              </Button>
              {isArchived ? (
                <Button variant="secondary" size="sm" onClick={() => {}}>
                  <Archive className="size-3.5 mr-1" />
                  Restore
                </Button>
              ) : (
                <Button variant="outline" size="sm" onClick={() => {}}>
                  <Archive className="size-3.5 mr-1" />
                  Archive
                </Button>
              )}
            </div>
          }
        />
      </div>
      <div className="flex items-start gap-4 mb-6">
        <ClientDot color={brand.logoUrl || "var(--primary)"} name={brand.name} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-3">
            <Badge className={getBrandStatusBadge(brand.status)}>{brand.status}</Badge>
            {isOrgBrand && (
              <Badge variant="secondary" className="gap-1">
                <Building2 className="size-3" />
                Organization Brand
              </Badge>
            )}
          </div>
          <p className="mt-2 text-sm text-muted-foreground">{brand.category || "No category"}</p>
          {brand.website && (
            <p className="mt-1 flex items-center gap-2 text-sm">
              <a
                href={brand.website}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-primary hover:underline font-mono text-[12px]"
              >
                <Globe className="size-3.5" />
                {brand.website}
                <ArrowUpRight className="size-3" />
              </a>
            </p>
          )}
        </div>
      </div>

      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <DemoBadge />
          <span className="text-xs text-muted-foreground">Demo dashboard · sample metrics · not live data</span>
        </div>
      </div>

      {/* Section 1: Brand Identity Summary */}
      <section aria-label="Brand identity summary" className="mb-6">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">Brand Workspace</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="flex items-center justify-between">
                <div>
                  {brand.brandWorkspaceId ? (
                    <>
                      <p className="font-semibold text-lg">{brand.brandWorkspaceId}</p>
                      <p className="text-xs text-muted-foreground">Linked to Brand OS</p>
                    </>
                  ) : (
                    <>
                      <p className="font-semibold text-lg">Not linked</p>
                      <p className="text-xs text-muted-foreground">No Brand OS workspace</p>
                    </>
                  )}
                </div>
                <div className={cn("size-12 rounded-lg flex items-center justify-center", brand.brandWorkspaceId ? "bg-green-100 dark:bg-green-900/30" : "bg-gray-100 dark:bg-gray-900/30")}>
                  {brand.brandWorkspaceId ? (
                    <CheckCircle2 className="size-6 text-green-600 dark:text-green-400" />
                  ) : (
                    <AlertTriangle className="size-6 text-yellow-600 dark:text-yellow-400" />
                  )}
                </div>
              </div>
              {brand.brandWorkspaceId && (
                <Button variant="link" className="mt-2 h-6 px-0 text-xs" asChild>
                  <Link to="/brand/dashboard" target="_blank" rel="noopener noreferrer">
                    Open in Brand OS <ArrowRight className="size-3 ml-1" />
                  </Link>
                </Button>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">Category</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <p className="font-semibold text-lg">{brand.category || "Uncategorized"}</p>
              <p className="text-xs text-muted-foreground">{isOrgBrand ? "Organization brand" : `Client: ${getBrandClientName(brand, clients)}`}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">Created</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <p className="font-semibold text-lg">{fmtDateLong(brand.createdAt)}</p>
              <p className="text-xs text-muted-foreground">{fmtDateFull(brand.createdAt)}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">Last Updated</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <p className="font-semibold text-lg">{fmtDateLong(brand.updatedAt)}</p>
              <p className="text-xs text-muted-foreground">{fmtDateFull(brand.updatedAt)}</p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Section 2: Marketing Performance */}
      <section aria-label="Marketing performance" className="mb-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="ds-section-title font-semibold">Marketing Performance</h2>
          <DemoBadge />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi
            label="Attributed Revenue"
            value={inr(marketingMetrics.revenue)}
            hint="Sample attributed revenue"
            icon={DollarSign}
            iconClassName="text-green-500"
            tag="Store"
          />
          <Kpi
            label="Total Ad Spend"
            value={inr(marketingMetrics.spend)}
            hint="Sample paid media spend"
            icon={DollarSign}
            iconClassName="text-red-500"
            invert
            tag="Store"
          />
          <Kpi
            label="ROAS"
            value={marketingMetrics.roas > 0 ? marketingMetrics.roas.toFixed(2) + "x" : "—"}
            hint={marketingMetrics.roas > 0 ? "Attributed revenue ÷ ad spend" : "No spend data"}
            icon={TrendingUp}
            iconClassName={marketingMetrics.roas >= 2 ? "text-green-500" : marketingMetrics.roas > 0 ? "text-yellow-500" : "text-muted-foreground"}
            tag="Calculated"
          />
          <Kpi
            label="Active Campaigns"
            value={String(marketingMetrics.campaigns)}
            hint={marketingMetrics.campaigns > 0 ? "Running campaigns" : "No campaigns yet"}
            icon={PieChart}
            iconClassName="text-blue-500"
            tag="Store"
          />
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Budget Utilization</CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-3">
              <div className="flex justify-between text-sm">
                <span>Spent</span>
                <span className="font-medium">{inr(marketingMetrics.spend)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Budget</span>
                <span className="font-medium">{marketingMetrics.budget > 0 ? inr(marketingMetrics.budget) : "Not set"}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Remaining</span>
                <span className="font-medium">{marketingMetrics.budget > 0 ? inr(Math.max(0, marketingMetrics.budget - marketingMetrics.spend)) : "N/A"}</span>
              </div>
              <Bar value={marketingMetrics.budgetUtilization} />
              <p className="text-xs text-muted-foreground">
                {marketingMetrics.budgetUtilization.toFixed(1)}% utilized · {marketingMetrics.budget > 0 ? inr(marketingMetrics.budget - marketingMetrics.spend) : "No budget set"} remaining
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Channel Mix (Sample)</CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-3">
              <div className="space-y-2">
                {[
                  { name: "Meta Ads", value: 65, color: "bg-blue-500" },
                  { name: "Google Ads", value: 25, color: "bg-green-500" },
                  { name: "Organic", value: 10, color: "bg-gray-500" },
                ].map((channel) => (
                  <div key={channel.name} className="flex items-center gap-3">
                    <div className={`size-3 rounded ${channel.color}`} />
                    <span className="text-sm font-medium w-24">{channel.name}</span>
                    <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden">
                      <div className={`h-full ${channel.color} rounded-full`} style={{ width: `${channel.value}%` }} />
                    </div>
                    <span className="text-sm font-mono text-muted-foreground w-12 text-right">{channel.value}%</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Section 3: Campaign Overview */}
      <section aria-label="Campaign overview" className="mb-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="ds-section-title font-semibold">Campaign Overview</h2>
          <DemoBadge />
        </div>
        <Card>
          <CardContent className="pt-0">
            {marketingMetrics.campaigns > 0 ? (
              <div className="space-y-3">
                {Array.from({ length: marketingMetrics.campaigns }).map((_, i) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/30">
                    <div className="flex items-center gap-3">
                      <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10">
                        <PieChart className="size-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">Campaign {i + 1}</p>
                        <p className="text-xs text-muted-foreground">Meta Ads · Conversions · Active</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-sm">
                      <span className="text-muted-foreground">₹{num(50000 + i * 15000)} spent</span>
                      <span className="font-medium text-green-600">{((i + 1) * 1.5 + 1.2).toFixed(1)}x ROAS</span>
                      <Badge variant="secondary">Active</Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No campaigns yet"
                hint="Connect advertising accounts to see campaign performance"
                action={
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/brand/marketing/campaigns">
                      View Campaigns <ArrowRight className="size-3 ml-1" />
                    </Link>
                  </Button>
                }
              />
            )}
          </CardContent>
        </Card>
      </section>

      {/* Section 4: Budget Utilization (detailed) */}
      <section aria-label="Budget utilization" className="mb-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="ds-section-title font-semibold">Budget & Finance</h2>
          <DemoBadge />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Monthly Budget</CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-3">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground">Allocated</p>
                  <p className="font-semibold text-lg">{marketingMetrics.budget > 0 ? inr(marketingMetrics.budget) : "Not set"}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Spent</p>
                  <p className="font-semibold text-lg text-destructive">{inr(marketingMetrics.spend)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Revenue</p>
                  <p className="font-semibold text-lg text-green-600">{inr(marketingMetrics.revenue)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Contribution</p>
                  <p className="font-semibold text-lg">{inr(Math.max(0, marketingMetrics.revenue - marketingMetrics.spend))}</p>
                </div>
              </div>
              <Separator />
              <div className="flex justify-between text-sm">
                <span>Utilization</span>
                <span className="font-medium">{marketingMetrics.budgetUtilization.toFixed(1)}%</span>
              </div>
              <Bar value={marketingMetrics.budgetUtilization} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Financial Summary (Demo)</CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-3">
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Total Budget (All Brands)</dt>
                  <dd className="font-medium">₹2,50,000</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Total Spend (All Brands)</dt>
                  <dd className="font-medium text-destructive">₹1,80,000</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Total Revenue (All Brands)</dt>
                  <dd className="font-medium text-green-600">₹4,20,000</dd>
                </div>
                <div className="flex justify-between border-t pt-2">
                  <dt className="text-muted-foreground">Portfolio Contribution</dt>
                  <dd className="font-semibold">₹2,40,000</dd>
                </div>
              </dl>
              <p className="text-xs text-muted-foreground">
                Figures are sample data for demonstration. Not audited financials.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Section 5: Agency Assignments */}
      <section aria-label="Agency assignments" className="mb-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="ds-section-title font-semibold">Agency Assignments</h2>
          <DemoBadge />
        </div>
        <Card>
          <CardContent className="pt-0">
            {agencyCount > 0 ? (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">Agency assignments would appear here from Brand OS agency management module.</p>
              </div>
            ) : (
              <EmptyState
                title="No agencies assigned"
                hint="Connect agencies through the Brand OS Agency Management module"
                action={
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/brand/agencies">
                      Manage Agencies <ArrowRight className="size-3 ml-1" />
                    </Link>
                  </Button>
                }
              />
            )}
          </CardContent>
        </Card>
      </section>

      {/* Section 6: Upcoming Deliverables */}
      <section aria-label="Upcoming deliverables" className="mb-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="ds-section-title font-semibold">Upcoming Deliverables</h2>
          <DemoBadge />
        </div>
        <Card>
          <CardContent className="pt-0">
            <div className="space-y-3">
              {upcomingDeliverables.map((deliverable) => (
                <Link
                  key={deliverable.id}
                  to="/brand/deliverables"
                  search={{ record: deliverable.id }}
                  className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/30 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10">
                      <CheckCircle2 className="size-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">{deliverable.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {deliverable.agency} · Due {fmtDateShort(deliverable.due)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="secondary" className="text-xs">{deliverable.status}</Badge>
                    <ChevronRight className="size-4 text-muted-foreground" />
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Section 7: Recent Activities */}
      <section aria-label="Recent activities" className="mb-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="ds-section-title font-semibold">Recent Activities</h2>
          <DemoBadge />
        </div>
        <Card>
          <CardContent className="pt-0">
            <div className="space-y-3">
              {recentActivities.map((activity) => (
                <Link
                  key={activity.id}
                  to="/brands/$brandId"
                  params={{ brandId: brand.id }}
                  className="flex items-start gap-3 p-3 rounded-lg border hover:bg-muted/30 transition-colors"
                >
                  <div className={cn("flex size-9 items-center justify-center rounded-lg", activity.type === "status" && "bg-blue-100 dark:bg-blue-900/30", activity.type === "workspace" && "bg-green-100 dark:bg-green-900/30", activity.type === "budget" && "bg-yellow-100 dark:bg-yellow-900/30", activity.type === "agency" && "bg-purple-100 dark:bg-purple-900/30", activity.type === "campaign" && "bg-orange-100 dark:bg-orange-900/30")}>
                    {activity.type === "status" && <ArrowUpRight className="size-5 text-blue-600" />}
                    {activity.type === "workspace" && <LayoutDashboard className="size-5 text-green-600" />}
                    {activity.type === "budget" && <DollarSign className="size-5 text-yellow-600" />}
                    {activity.type === "agency" && <Building2 className="size-5 text-purple-600" />}
                    {activity.type === "campaign" && <PieChart className="size-5 text-orange-600" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium">{activity.title}</p>
                    <p className="text-xs text-muted-foreground">{activity.detail}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 text-right">
                    <span className="text-xs text-muted-foreground">{activity.actor}</span>
                    <span className="text-xs text-muted-foreground">{fmtDateShort(activity.date)}</span>
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Navigation to future modules */}
      <section aria-label="Quick navigation" className="mb-6">
        <h2 className="ds-section-title font-semibold mb-4">Quick Navigation</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: LayoutDashboard, title: "Brand Dashboard", href: "/brand/dashboard", desc: "Business overview" },
            { icon: PieChart, title: "Brand Marketing", href: "/brand/marketing/campaigns", desc: "Campaigns & performance", soon: true },
            { icon: Building2, title: "Agency Management", href: "/brand/agencies", desc: "Connected agencies", soon: true },
            { icon: DollarSign, title: "Brand Finance", href: "/brand/business/revenue", desc: "Budgets & invoices", soon: true },
          ].map((item) => (
            <Card key={item.title} className="p-4 hover:border-primary/40 transition-colors">
              <Link to={item.href} className="flex items-start gap-3">
                <div className={cn("flex size-10 items-center justify-center rounded-lg", item.soon ? "bg-muted" : "bg-primary/10")}>
                  <item.icon className={cn("size-5", item.soon ? "text-muted-foreground" : "text-primary")} />
                </div>
                <div className="min-w-0">
                  <p className="font-medium">{item.title}</p>
                  <p className="text-xs text-muted-foreground">{item.desc}</p>
                  {item.soon && <Badge variant="outline" className="mt-1 text-[10px]">Soon</Badge>}
                </div>
              </Link>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}