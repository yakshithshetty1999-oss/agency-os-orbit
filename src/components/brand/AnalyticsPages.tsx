import { useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  CircleHelp,
  Download,
  Sparkles,
  Target,
  TriangleAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { MultiChart } from "@/components/app/charts";
import { Bar } from "@/components/app/ui-bits";
import {
  Heading,
  Metric,
  Block,
  NativeSelect,
  DataTable,
  Modal,
  Export,
  BrandGuard,
  EmptyState,
  StatusBadge,
  type Column,
} from "./ui";
import { useBrand } from "./useBrand";
import { useBrandAccount } from "./account";
import { can, type BrandCampaign } from "@/lib/brand/model";
import { PERIOD } from "@/lib/brand/data";
import {
  totals,
  dailySeries,
  filteredCampaigns,
  brandFinance,
  campaignMetrics,
  performanceCards,
} from "@/lib/brand/analytics";
import { inr, num, pct, fmtRoas, roas, metrics } from "@/lib/format";
import { readBrandDrilldownSearch, overviewDestinations } from "@/lib/brand/drilldown";
import { brandRoutePermission } from "@/lib/brand/nav";
export function DateControls({
  start,
  end,
  setStart,
  setEnd,
}: {
  start: string;
  end: string;
  setStart: (v: string) => void;
  setEnd: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <CalendarDays className="size-4 text-muted-foreground" />
      <Input
        className="h-8 w-36 text-xs"
        type="date"
        aria-label="Start date"
        min={PERIOD.start}
        max={end}
        value={start}
        onChange={(e) => setStart(e.target.value)}
      />
      <span className="text-muted-foreground">–</span>
      <Input
        className="h-8 w-36 text-xs"
        type="date"
        aria-label="End date"
        min={start}
        max={PERIOD.end}
        value={end}
        onChange={(e) => setEnd(e.target.value)}
      />
    </div>
  );
}
export function BusinessOverview() {
  const b = useBrand(),
    a = useBrandAccount(),
    w = b.workspace,
    t = totals(w.campaigns),
    f = brandFinance(w);
  const pending = w.approvals.filter((a) => a.status === "Pending").length;
  const finance = can(b.role, "finance"),
    marketing = can(b.role, "marketing");
  const collaboration = can(b.role, "collaboration");
  const destinations = overviewDestinations(b.role);
  return (
    <>
      <Heading
        eyebrow={`${w.profile.name} / Overview`}
        title={`Good evening, ${a.profile?.display_name.split(" ")[0] || w.profile.contact.split(" ")[0]}`}
        description="Your business, marketing and agency relationships at a glance."
        actions={marketing ?
          <Button size="sm" variant="outline" asChild>
            <Link to="/brand/marketing/reports">
              <Download />
              View reports
            </Link>
          </Button>
        : undefined}
      />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-md border bg-card px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground font-semibold">
            EA
          </span>
          <div>
            <p className="text-sm font-semibold">{w.profile.name}</p>
            <p className="text-[11px] text-muted-foreground">{w.profile.industry}</p>
          </div>
        </div>
        <span className="text-xs text-muted-foreground">Last 30 days · {PERIOD.label}</span>
      </div>
      <div className="dashboard-metric-grid mb-6 grid min-w-0 grid-cols-1 gap-3 min-[26.5rem]:grid-cols-2 xl:grid-cols-4">
        {marketing || finance ? (
          <>
            <Metric
              className="dashboard-metric"
              to={destinations.revenue}
              label="Attributed revenue"
              value={inr(t.revenue)}
              previous="₹6,90,000"
              change={8.7}
              definition="Sample revenue attributed to marketing, not incremental revenue or company profit."
            />
            <Metric
              className="dashboard-metric"
              to={destinations.spend}
              label="Total ad spend"
              value={inr(t.spend)}
              previous="₹3,50,000"
              change={14.3}
              inverse
              definition="Sample paid-media spend across Meta Ads and Google Ads."
            />
          </>
        ) : (
          <>
            <Metric
              className="dashboard-metric"
              label="Shared reports"
              details={<DataTable rows={w.reports.filter((r) => r.status === "Shared")} columns={[{ key: "title", label: "Report", value: (r) => r.title }, { key: "date", label: "Date", value: (r) => r.date }, { key: "description", label: "Summary", value: (r) => r.description }]} />}
              value={num(w.reports.filter((r) => r.status === "Shared").length)}
              previous="6 reports"
              change={16.7}
              definition="Reports explicitly shared with your brand."
            />
            <Metric
              className="dashboard-metric"
              to="/brand/deliverables"
              label="Active deliverables"
              value={num(w.deliverables.filter((d) => d.status !== "Completed").length)}
              previous="4 items"
              change={25}
              definition="Agency deliverables currently being worked on."
            />
          </>
        )}
        {(marketing || collaboration) && <Metric
          className="dashboard-metric"
          to={marketing ? "/brand/marketing/performance" : "/brand/approvals"}
          label={marketing ? "ROAS" : "Pending approvals"}
          value={marketing ? fmtRoas(roas(t.revenue, t.spend)) : String(pending)}
          previous={marketing ? "1.97x" : "5 items"}
          change={marketing ? -4.9 : -20}
          definition={
            marketing
              ? "Attributed revenue divided by advertising spend."
              : "Approval items awaiting a brand decision."
          }
        />}
        {(finance || collaboration) && <Metric
          className="dashboard-metric"
          to={finance ? "/brand/business/revenue" : "/brand/agencies"}
          label={finance ? "Marketing contribution" : "Connected agencies"}
          value={
            finance
              ? inr(f.contribution)
              : num(w.agencies.filter((a) => a.status === "Connected").length)
          }
          previous={finance ? "₹1,95,000" : "2 agencies"}
          change={finance ? 2.6 : 0}
          definition={
            finance
              ? "Revenue minus ad spend, agency retainers and other marketing costs. Not company net profit."
              : "Agencies currently connected in this demo workspace."
          }
        />}
      </div>
      <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <Block
          title={marketing || finance ? "Revenue & advertising spend" : "Agency deliverables"}
          subtitle={
            marketing || finance
              ? "Attributed revenue · sample last 30 days"
              : "Your current collaboration workload"
          }
          action={<Link to={destinations.chart} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">Details <ChevronRight className="size-3" /></Link>}
        >
          {marketing || finance ? (
            <MultiChart
              data={dailySeries(w.campaigns)}
              x="label"
              money
              height={285}
              series={[
                { key: "revenue", label: "Revenue", type: "area" },
                { key: "spend", label: "Ad spend", type: "line", color: "var(--chart-2)" },
              ]}
            />
          ) : (
            w.deliverables.slice(0, 4).map((d) => (
              <Link key={d.id} to="/brand/deliverables" search={{ record: d.id }} className="flex justify-between gap-2 border-b py-3 hover:bg-accent/40">
                <span className="text-sm">{d.title}</span>
                <StatusBadge status={d.status} />
              </Link>
            ))
          )}
        </Block>
        <Block
          title="Needs your attention"
          subtitle={`${pending} approvals awaiting your decision`}
          action={collaboration ? <Link to="/brand/approvals" search={{ category: "All approvals", status: "Pending" }} aria-label="Open approvals"><TriangleAlert className="size-4 text-warning" /></Link> : undefined}
        >
          <div className="space-y-4">
            {w.notifications
              .filter((n) => !n.read)
              .filter((n) => { const permission = brandRoutePermission(n.destination); return !permission || can(b.role, permission); })
              .slice(0, 3)
              .map((n) => (
                <Link
                  key={n.id}
                  to={n.destination}
                  className="flex items-start gap-3 rounded-md bg-muted/50 p-3 transition-colors hover:bg-accent"
                >
                  <span className="mt-1 size-2 shrink-0 rounded-full bg-warning" />
                  <div className="min-w-0">
                    <p className="break-words text-sm font-medium">{n.title}</p>
                    <p className="mt-1 break-words text-xs text-muted-foreground">{n.description}</p>
                  </div>
                  <ChevronRight className="ml-auto size-4 shrink-0 text-muted-foreground" />
                </Link>
              ))}
            {!w.notifications.length && (
              <EmptyState title="All clear" hint="No pending items in this workspace." />
            )}
            <Button variant="link" className="h-6 px-0 text-xs" asChild>
              <Link to="/brand/notifications">
                View all notifications
                <ArrowRight />
              </Link>
            </Button>
          </div>
        </Block>
        {collaboration && <Block
          title="Agency relationships"
          subtitle="Your marketing partners"
          action={
            <Button variant="ghost" size="sm" asChild>
              <Link to="/brand/agencies">
                Manage
                <ArrowRight />
              </Link>
            </Button>
          }
        >
          <div className="space-y-4">
            {w.agencies
              .filter((a) => a.status === "Connected")
              .map((a) => (
                <Link
                  key={a.id}
                  to="/brand/agencies/$agencyId"
                  params={{ agencyId: a.id }}
                  className="flex items-center gap-3"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-secondary font-semibold">
                    {a.name
                      .split(" ")
                      .map((s) => s[0])
                      .join("")
                      .slice(0, 2)}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{a.name}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{a.services.join(" · ")}</p>
                  </div>
                  <StatusBadge status={a.status} />
                </Link>
              ))}
          </div>
        </Block>}
        {can(b.role, "ai") && <Block
          title="Latest intelligence"
          subtitle="Evidence-based · demo insights"
          action={<Sparkles className="size-4 text-primary" />}
        >
          {w.insights[0] ? (
            <>
              <p className="text-sm font-semibold">{w.insights[0].title}</p>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                {w.insights[0].evidence}
              </p>
              <p className="mt-3 border-l-2 border-primary pl-3 text-xs leading-relaxed">
                {w.insights[0].action}
              </p>
              <Button variant="link" className="mt-3 h-6 px-0 text-xs" asChild>
                <Link to="/brand/ai-assistant/chat">
                  Ask your brand assistant
                  <ArrowRight />
                </Link>
              </Button>
            </>
          ) : (
            <EmptyState title="No insights yet" hint="Connect data sources to begin analysis." />
          )}
        </Block>}
      </div>
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        {collaboration && <Block
          title="Upcoming meeting"
          action={<CalendarDays className="size-4 text-muted-foreground" />}
        >
          <p className="text-sm font-medium">{w.meetings[0]?.title ?? "No upcoming meetings"}</p>
          <p className="mt-2 text-xs text-muted-foreground">
            {w.meetings[0]?.description ?? "Your meeting calendar is clear."}
          </p>
          <Button variant="link" className="mt-3 h-6 px-0 text-xs" asChild>
            <Link to="/brand/meetings" search={{ record: w.meetings[0]?.id ?? "" }}>
              Open calendar
              <ArrowRight />
            </Link>
          </Button>
        </Block>}
        <Block
          title="Monthly budget"
          subtitle={finance ? "Paid-media allocation" : "Finance access required"}
        >
          {finance ? (
            <>
              <div className="mb-2 flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm">
                <span className="break-words">{inr(t.spend)} spent</span>
                <span className="break-words text-muted-foreground">{inr(w.profile.budget)} budget</span>
              </div>
              <Bar value={w.profile.budget ? (t.spend / w.profile.budget) * 100 : 0} />
              <p className="mt-3 text-xs text-muted-foreground">
                {inr(w.profile.budget - t.spend)} remaining ·{" "}
                {w.profile.budget ? pct((t.spend / w.profile.budget) * 100, 0) : "0%"} utilised
              </p>
              <Button variant="link" className="mt-3 h-6 px-0 text-xs" asChild>
                <Link to="/brand/marketing/budget">
                  Open budget
                  <ArrowRight />
                </Link>
              </Button>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              Visible to Brand Owners.
            </p>
          )}
        </Block>
      </div>
    </>
  );
}
function Funnel({ campaigns }: { campaigns: BrandCampaign[] }) {
  const t = totals(campaigns);
  const stages = [
    ["Ad impressions", t.impressions],
    ["Clicks", t.clicks],
    ["Landing page visits", t.visits],
    ["Add to cart", t.atc],
    ["Initiate checkout", t.checkout],
    ["Purchases", t.purchases],
  ] as const;
  return (
    <div className="space-y-3">
      {stages.map(([label, value], i) => {
        const prior = stages[i - 1]?.[1] ?? value;
        const rate = prior ? (value / prior) * 100 : 0;
        return (
          <div
            key={label}
            className="grid grid-cols-[100px_minmax(0,1fr)] sm:grid-cols-[140px_minmax(0,1fr)_80px] items-center gap-3 text-xs"
          >
            <span>{label}</span>
            <div>
              <div className="mb-1 flex justify-between">
                <span className="font-medium">{num(value)}</span>
                <span className="text-muted-foreground">
                  {i ? `${pct(rate, 1)} converted` : ""}
                </span>
              </div>
              <Bar
                value={t.impressions ? Math.max(4, (value / t.impressions) * 100) : 0}
                className="bg-primary"
              />
            </div>
            <span className="col-span-2 text-right text-[10px] text-muted-foreground sm:col-span-1">
              {i ? `${pct(100 - rate, 1)} drop-off` : "Baseline"}
            </span>
          </div>
        );
      })}
    </div>
  );
}
export const campaignColumns: Column<BrandCampaign>[] = [
  { key: "name", label: "Campaign", value: (c) => c.name },
  { key: "platform", label: "Platform", value: (c) => c.platform },
  { key: "objective", label: "Objective", value: (c) => c.objective },
  { key: "budget", label: "Budget", value: (c) => c.budget, render: (c) => inr(c.budget) },
  { key: "spend", label: "Spend", value: (c) => c.spend, render: (c) => inr(c.spend) },
  {
    key: "impressions",
    label: "Impressions",
    value: (c) => c.impressions,
    render: (c) => num(c.impressions),
  },
  { key: "clicks", label: "Clicks", value: (c) => c.clicks, render: (c) => num(c.clicks) },
  {
    key: "ctr",
    label: "CTR",
    value: (c) => campaignMetrics(c).ctr,
    render: (c) => pct(campaignMetrics(c).ctr),
  },
  {
    key: "cpc",
    label: "CPC",
    value: (c) => campaignMetrics(c).cpc,
    render: (c) => inr(campaignMetrics(c).cpc),
  },
  { key: "purchases", label: "Purchases", value: (c) => c.purchases },
  {
    key: "cpa",
    label: "CPA",
    value: (c) => campaignMetrics(c).cpa,
    render: (c) => inr(campaignMetrics(c).cpa),
  },
  { key: "revenue", label: "Revenue", value: (c) => c.revenue, render: (c) => inr(c.revenue) },
  {
    key: "roas",
    label: "ROAS",
    value: (c) => campaignMetrics(c).roas,
    render: (c) => fmtRoas(campaignMetrics(c).roas),
  },
  {
    key: "status",
    label: "Status",
    value: (c) => c.status,
    render: (c) => <StatusBadge status={c.status} />,
  },
];
export function PerformancePage({
  campaignOnly = false,
  overview = false,
}: {
  campaignOnly?: boolean;
  overview?: boolean;
}) {
  const b = useBrand(),
    w = b.workspace;
  const navigate = useNavigate({ from: "/brand/campaigns" });
  const search = readBrandDrilldownSearch(useRouterState({ select: (s) => s.location.search }));
  const channel = search.channel || "All channels";
  const setChannel = (channel: string) => void navigate({ to: ".", search: (previous) => ({ ...previous, channel, record: "" }) });
  const setSelected = (campaign: BrandCampaign | null) => void navigate({ to: ".", search: (previous) => ({ ...previous, record: campaign?.id ?? "" }) });
  const [start, setStart] = useState(PERIOD.start),
    [end, setEnd] = useState(PERIOD.end),
    [compare, setCompare] = useState(true);
  const source = w.campaigns.filter((c) => !search.agency || c.agencyId === search.agency);
  const c = filteredCampaigns(source, channel, start, end),
    t = totals(c),
    m = metrics(t),
    series = dailySeries(
      source.filter((c) => channel === "All channels" || c.platform === channel),
    ).filter((d) => d.date >= start && d.date <= end);
  const defs = performanceCards(c);
  const selected = c.find((campaign) => campaign.id === search.record);
  const campaignDetails = <DataTable rows={c} columns={campaignColumns} />;
  return (
    <BrandGuard permission="marketing">
      <Heading
        eyebrow={w.profile.name}
        title={
          campaignOnly ? "Campaigns" : overview ? "Marketing performance" : "Performance dashboard"
        }
        description="Sample campaign attribution · no live accounts connected."
        actions={<Export name="brand-performance-demo" rows={c.map((c) => ({ ...c }))} />}
      />
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <NativeSelect
          label="Marketing channel"
          value={channel}
          onChange={setChannel}
          options={["All channels", "Meta Ads", "Google Ads", "Organic", "Other"]}
        />
        <DateControls start={start} end={end} setStart={setStart} setEnd={setEnd} />
        <label className="flex items-center gap-2 text-xs">
          <Switch checked={compare} onCheckedChange={setCompare} />
          Compare previous period
        </label>
        <span className="ml-auto text-[11px] text-muted-foreground">
          Last live sync: never · sample snapshot 21 Nov
        </span>
      </div>
      {c.length === 0 ? (
        <EmptyState
          title="No performance data"
          hint="No sample campaigns match this channel and date range."
        />
      ) : (
        <>
          {!campaignOnly && (
            <>
              <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {defs.map(({ label, value, previous: prev, change, definition, inverse }) => (
                  <Metric
                    key={label}
                    label={label}
                    value={value}
                    previous={compare ? prev : "comparison off"}
                    change={compare ? change : 0}
                    definition={definition}
                    inverse={inverse}
                    details={campaignDetails}
                  />
                ))}
              </div>
              <div className="mb-5 grid gap-5 xl:grid-cols-2">
                <Block title="Revenue vs ad spend" subtitle={`${start} – ${end} · sample INR`} details={campaignDetails}>
                  <MultiChart
                    data={series}
                    x="label"
                    money
                    series={[
                      { key: "revenue", label: "Revenue", type: "area" },
                      { key: "spend", label: "Ad spend", color: "var(--chart-2)" },
                    ]}
                  />
                </Block>
                <Block title="ROAS trend" subtitle="Sample attributed return on ad spend" details={campaignDetails}>
                  <MultiChart
                    data={series}
                    x="label"
                    fmt={fmtRoas}
                    series={[{ key: "roas", label: "ROAS", type: "line" }]}
                  />
                </Block>
                <Block
                  title="Conversion funnel"
                  subtitle="Sample conversion and drop-off between each step"
                  details={campaignDetails}
                >
                  <Funnel campaigns={c} />
                </Block>
                <Block
                  title="Channel performance & spend distribution"
                  subtitle="Organic and other channels have no sample attribution"
                  details={campaignDetails}
                >
                  <MultiChart
                    data={["Meta Ads", "Google Ads"].map((platform) => ({
                      channel: platform,
                      ...totals(c.filter((c) => c.platform === platform)),
                    }))}
                    x="channel"
                    money
                    series={[
                      { key: "spend", label: "Ad spend", type: "bar" },
                      { key: "revenue", label: "Revenue", type: "bar", color: "var(--chart-2)" },
                    ]}
                  />
                </Block>
                <Block title="Daily marketing performance" subtitle="Sample purchases per day" details={campaignDetails}>
                  <MultiChart
                    data={series}
                    x="label"
                    series={[{ key: "purchases", label: "Purchases", type: "bar" }]}
                  />
                </Block>
                <Block title="Campaign comparison" subtitle="Sample campaign ROAS" details={campaignDetails}>
                  <MultiChart
                    data={c.map((c) => ({
                      name: c.name.split(" · ")[0],
                      roas: campaignMetrics(c).roas,
                    }))}
                    x="name"
                    fmt={fmtRoas}
                    series={[{ key: "roas", label: "ROAS", type: "bar" }]}
                  />
                </Block>
              </div>
            </>
          )}
          <DataTable
            rows={c}
            columns={campaignColumns}
            statuses={["Active", "Paused", "Learning", "Completed"]}
            onOpen={setSelected}
          />
        </>
      )}
      <Modal
        open={!!selected}
        onOpenChange={(open) => { if (!open) setSelected(null); }}
        title={selected?.name ?? "Campaign detail"}
        description="Sample campaign results · brand-owned data"
      >
        {selected && (
          <>
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={selected.status} />
              <span className="text-xs">
                {selected.platform} · {selected.objective} ·{" "}
                {b.workspace.agencies.find((a) => a.id === selected.agencyId)?.name}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-4 py-4">
              <p className="text-sm">Spend: {inr(selected.spend)}</p>
              <p className="text-sm">Revenue: {inr(selected.revenue)}</p>
              <p className="text-sm">Purchases: {num(selected.purchases)}</p>
              <p className="text-sm">ROAS: {fmtRoas(campaignMetrics(selected).roas)}</p>
            </div>
            <Funnel campaigns={[selected]} />
            <Button variant="outline" className="mt-4" disabled>
              Campaign changes require an authorised integration
            </Button>
          </>
        )}
      </Modal>
    </BrandGuard>
  );
}
