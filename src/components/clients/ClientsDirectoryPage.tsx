import { useEffect, useMemo, useState } from "react";
import { useSessionState } from "@/hooks/useSessionState";
import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarClock,
  LayoutGrid,
  ListPlus,
  Pencil,
  Plus,
  Search,
  Table as TableIcon,
  Upload,
  X,
} from "lucide-react";
import {
  Avatar,
  Bar,
  ClientDot,
  EmptyState,
  Kpi,
  PageHeader,
  StatusBadge,
} from "@/components/app/ui-bits";
import { ClientDialog, TaskDialog } from "@/components/app/forms";
import { SortHead } from "@/components/app/SortHead";
import { useSort } from "@/components/app/sort";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TODAY, type Client } from "@/lib/demo/data";
import { useDemo } from "@/lib/demo/store";
import {
  collectClientManagers,
  collectClientServices,
  filterClients,
  getBudgetUtilization,
  getClientRoas,
  getContractRenewalStatus,
  safeFormatDate,
  summarizeClientPortfolio,
} from "@/lib/demo/clientMetrics";
import { fmtRoas, inr } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface ClientsSearchParams {
  status?: string | undefined;
  manager?: string | undefined;
  service?: string | undefined;
  view?: "grid" | "table" | undefined;
}

type ClientTableRow = Client & { roasSort: number };

const CLIENT_STATUS_OPTIONS = ["Active", "Onboarding", "Paused", "Churn risk"] as const;

export function ClientsDirectoryPage({
  search,
  onUpdateSearch,
  onClearSearch,
}: {
  search: ClientsSearchParams;
  onUpdateSearch: (patch: Partial<ClientsSearchParams>) => void;
  onClearSearch: () => void;
}) {
  const { clients, employees, invoices, findings } = useDemo();
  const [q, setQ] = useSessionState("q", "");
  const [clientDialogOpen, setClientDialogOpen] = useSessionState("client-open", false);
  const [editingClient, setEditingClient] = useSessionState<Client | undefined>("client-edit", undefined);
  const [taskDialogOpen, setTaskDialogOpen] = useSessionState("task-open", false);
  const [taskClientId, setTaskClientId] = useSessionState<string>("task-client", "");

  const status = search.status ?? "all";
  const manager = search.manager ?? "all";
  const service = search.service ?? "all";
  const view: "grid" | "table" = search.view === "table" ? "table" : "grid";

  const portfolio = useMemo(
    () => summarizeClientPortfolio(clients, invoices, findings),
    [clients, invoices, findings],
  );

  const managerOptions = useMemo(
    () =>
      collectClientManagers(
        clients,
        employees.map((employee) => employee.name),
      ),
    [clients, employees],
  );

  const serviceOptions = useMemo(() => collectClientServices(clients), [clients]);

  const filteredClients = useMemo(
    () => filterClients(clients, { query: q, status, manager, service }),
    [clients, q, status, manager, service],
  );

  const tableRows = useMemo<ClientTableRow[]>(
    () =>
      filteredClients.map((client) => ({
        ...client,
        roasSort: getClientRoas(client.revenue, client.spend) ?? -1,
      })),
    [filteredClients],
  );

  const sort = useSort<ClientTableRow>(tableRows, "retainer");
  const [pendingSort, setPendingSort] = useState<{
    key: keyof ClientTableRow;
    dir: "asc" | "desc";
  } | null>(null);

  useEffect(() => {
    if (!pendingSort) return;
    if (sort.key === pendingSort.key) {
      if (sort.dir !== pendingSort.dir) sort.toggle(pendingSort.key);
      setPendingSort(null);
    }
  }, [pendingSort, sort]);

  const hasActiveFilters =
    q.trim().length > 0 || status !== "all" || manager !== "all" || service !== "all";

  const resetAllFilters = () => {
    setQ("");
    onClearSearch();
  };

  const openAddClient = () => {
    setEditingClient(undefined);
    setClientDialogOpen(true);
  };

  const openEditClient = (client: Client) => {
    setEditingClient(client);
    setClientDialogOpen(true);
  };

  const openNewTaskForClient = (clientId: string) => {
    setTaskClientId(clientId);
    setTaskDialogOpen(true);
  };

  const sortSelectValue = `${String(sort.key ?? "retainer")}:${sort.dir}`;
  const applySortSelect = (value: string) => {
    const [nextKey, nextDir] = value.split(":") as [keyof ClientTableRow, "asc" | "desc"];
    if (sort.key === nextKey) {
      if (sort.dir !== nextDir) sort.toggle(nextKey);
      return;
    }
    setPendingSort({ key: nextKey, dir: nextDir });
    sort.toggle(nextKey);
  };

  return (
    <div className="min-w-0">
      <PageHeader
        title="Clients"
        description="Manage your client relationships, accounts and performance."
        actions={
          <>
            <Button size="sm" variant="outline" className="min-h-10 sm:min-h-9" asChild>
              <Link to="/imports/new">
                <Upload className="size-3.5" />
                Import Data
              </Link>
            </Button>
            <Button size="sm" className="min-h-10 sm:min-h-9" onClick={openAddClient}>
              <Plus className="size-3.5" />
              Add Client
            </Button>
          </>
        }
      />

      <section aria-label="Client portfolio summary" className="mb-5">
        <div className="grid min-w-0 grid-cols-1 gap-3 min-[24rem]:grid-cols-2 xl:grid-cols-4">
          <Kpi
            className="dashboard-kpi"
            label="Active Clients"
            labelClassName="min-w-0 whitespace-normal break-words leading-tight"
            value={String(portfolio.activeClients)}
            hint={`${portfolio.activeClients} active · ${portfolio.totalClients} total clients`}
          />
          <Kpi
            className="dashboard-kpi"
            label="Monthly Retainers"
            labelClassName="min-w-0 whitespace-normal break-words leading-tight"
            value={inr(portfolio.monthlyRetainers)}
            tag="Store"
            hint={`Retainer value (${portfolio.nonPausedClients} non-paused) · not collected revenue`}
          />
          <Kpi
            className="dashboard-kpi"
            label="Client Ad Spend"
            labelClassName="min-w-0 whitespace-normal break-words leading-tight"
            value={inr(portfolio.totalAdSpend)}
            tag="Platform"
            hint={
              portfolio.totalAdSpend > 0
                ? `Blended ROAS ${fmtRoas(portfolio.blendedRoas)} · client ad spend`
                : "No MTD spend recorded · not agency revenue"
            }
          />
          <Kpi
            className="dashboard-kpi"
            label="Accounts Needing Attention"
            labelClassName="min-w-0 whitespace-normal break-words leading-tight"
            value={String(portfolio.attentionCount)}
            hint={
              portfolio.attentionCount > 0
                ? "Churn risk, overdue invoices or evidence findings"
                : "No churn risk, overdue invoices or open findings"
            }
          />
        </div>
      </section>

      <section
        aria-label="Search and filter clients"
        className="mb-5 rounded-lg border bg-card p-3 sm:p-4"
      >
        <div className="grid min-w-0 grid-cols-1 gap-2.5 md:grid-cols-12">
          <div className="relative min-w-0 md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder="Search brand, industry, city, manager, service, website or contact..."
              aria-label="Search clients"
              className="min-h-10 pl-9 pr-9 sm:min-h-9"
            />
            {q && (
              <button
                type="button"
                onClick={() => setQ("")}
                aria-label="Clear search"
                className="absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <div className="min-w-0 md:col-span-2">
            <Select
              value={status}
              onValueChange={(nextStatus) =>
                onUpdateSearch({ status: nextStatus === "all" ? undefined : nextStatus })
              }
            >
              <SelectTrigger
                aria-label="Filter by status"
                className="min-h-10 w-full sm:h-9 sm:min-h-9"
              >
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="active">Active (not paused)</SelectItem>
                {CLIENT_STATUS_OPTIONS.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="min-w-0 md:col-span-3">
            <Select
              value={manager}
              onValueChange={(nextManager) =>
                onUpdateSearch({ manager: nextManager === "all" ? undefined : nextManager })
              }
            >
              <SelectTrigger
                aria-label="Filter by manager"
                className="min-h-10 w-full sm:h-9 sm:min-h-9"
              >
                <SelectValue placeholder="All managers" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All managers</SelectItem>
                {managerOptions.map((name) => (
                  <SelectItem key={name} value={name}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="min-w-0 md:col-span-2">
            <Select
              value={service}
              onValueChange={(nextService) =>
                onUpdateSearch({ service: nextService === "all" ? undefined : nextService })
              }
            >
              <SelectTrigger
                aria-label="Filter by service"
                className="min-h-10 w-full sm:h-9 sm:min-h-9"
              >
                <SelectValue placeholder="All services" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All services</SelectItem>
                {serviceOptions.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5 border-t pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <p aria-live="polite" className="text-xs text-muted-foreground">
              Showing{" "}
              <span className="font-medium text-foreground tabular-nums">{sort.sorted.length}</span>{" "}
              of <span className="font-medium text-foreground tabular-nums">{clients.length}</span>{" "}
              {clients.length === 1 ? "client" : "clients"}
            </p>
            {hasActiveFilters && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={resetAllFilters}
                className="h-8 px-2 text-xs text-primary hover:text-primary"
              >
                <X className="size-3.5" />
                Clear filters
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select value={sortSelectValue} onValueChange={applySortSelect}>
              <SelectTrigger aria-label="Sort clients" className="h-9 w-44 text-xs">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="retainer:desc">Retainer (high–low)</SelectItem>
                <SelectItem value="retainer:asc">Retainer (low–high)</SelectItem>
                <SelectItem value="spend:desc">MTD spend (high–low)</SelectItem>
                <SelectItem value="roasSort:desc">ROAS (high–low)</SelectItem>
                <SelectItem value="adBudget:desc">Ad budget (high–low)</SelectItem>
                <SelectItem value="name:asc">Name (A–Z)</SelectItem>
              </SelectContent>
            </Select>

            <div
              role="group"
              aria-label="Client view mode"
              className="inline-flex rounded-md border bg-muted/50 p-0.5"
            >
              <Button
                type="button"
                size="sm"
                variant={view === "grid" ? "secondary" : "ghost"}
                aria-pressed={view === "grid"}
                onClick={() => onUpdateSearch({ view: "grid" })}
                className={cn(
                  "min-h-9 gap-1.5 px-2.5 text-xs",
                  view === "grid" && "bg-background text-foreground shadow-xs",
                )}
              >
                <LayoutGrid className="size-3.5" />
                Grid
              </Button>
              <Button
                type="button"
                size="sm"
                variant={view === "table" ? "secondary" : "ghost"}
                aria-pressed={view === "table"}
                onClick={() => onUpdateSearch({ view: "table" })}
                className={cn(
                  "min-h-9 gap-1.5 px-2.5 text-xs",
                  view === "table" && "bg-background text-foreground shadow-xs",
                )}
              >
                <TableIcon className="size-3.5" />
                Table
              </Button>
            </div>
          </div>
        </div>
      </section>

      {clients.length === 0 ? (
        <EmptyState
          title="No clients in your workspace yet"
          hint="Add a client manually or import an existing client list to get started."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button size="sm" onClick={openAddClient}>
                <Plus className="size-3.5" />
                Add Client
              </Button>
              <Button size="sm" variant="outline" asChild>
                <Link to="/imports/new">
                  <Upload className="size-3.5" />
                  Import Data
                </Link>
              </Button>
            </div>
          }
        />
      ) : sort.sorted.length === 0 ? (
        <EmptyState
          title="No clients match these filters"
          hint="Clear the search or filters, or add a new client to get started."
          action={
            <Button size="sm" variant="outline" onClick={resetAllFilters}>
              Clear filters
            </Button>
          }
        />
      ) : view === "grid" ? (
        <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {sort.sorted.map((client) => {
            const roasValue = getClientRoas(client.revenue, client.spend);
            const utilization = getBudgetUtilization(client.spend, client.adBudget);
            const renewal = getContractRenewalStatus(client.contractEnd, TODAY);
            const watchlistRow = portfolio.watchlistByClientId[client.id];
            const subtitle =
              [client.industry, client.city].filter(Boolean).join(" · ") || "Details not set";
            const visibleServices = (client.services ?? []).slice(0, 3);
            const extraServices = Math.max(
              0,
              (client.services ?? []).length - visibleServices.length,
            );

            return (
              <article
                key={client.id}
                className="flex min-w-0 flex-col justify-between gap-4 rounded-lg border bg-card p-4 transition hover:border-primary/40 sm:p-5"
              >
                <div className="min-w-0 space-y-3.5">
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <Link
                      to="/clients/$clientId"
                      params={{ clientId: client.id }}
                      className="group flex min-w-0 flex-1 items-start gap-2.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <ClientDot color={client.color || "var(--primary)"} name={client.name} />
                      <span className="min-w-0">
                        <span className="block break-words text-base font-semibold leading-snug group-hover:underline">
                          {client.name}
                        </span>
                        <span className="mt-0.5 block break-words text-xs text-muted-foreground">
                          {subtitle}
                        </span>
                      </span>
                    </Link>
                    <StatusBadge status={client.status} className="shrink-0" />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <Avatar name={client.manager || "?"} className="size-6 text-[10px]" />
                      <span className="truncate font-medium text-foreground/90">
                        {client.manager || "Unassigned"}
                      </span>
                    </span>
                    {client.website && (
                      <span className="truncate font-mono text-[11px]">{client.website}</span>
                    )}
                  </div>

                  {(watchlistRow || renewal.soon || renewal.expired) && (
                    <div className="flex flex-wrap gap-1.5">
                      {watchlistRow && watchlistRow.overdueInvoices.length > 0 && (
                        <Badge
                          variant="outline"
                          className="gap-1 border-destructive/30 bg-destructive/10 text-[11px] font-medium text-destructive"
                        >
                          <AlertTriangle className="size-3 shrink-0" />
                          {watchlistRow.overdueInvoices.length} overdue{" "}
                          {watchlistRow.overdueInvoices.length === 1 ? "invoice" : "invoices"} ·{" "}
                          {inr(watchlistRow.overdueInvoiceAmount)}
                        </Badge>
                      )}
                      {watchlistRow && watchlistRow.findings.length > 0 && (
                        <Badge
                          variant="outline"
                          className="gap-1 border-warning/40 bg-warning/15 text-[11px] font-medium text-foreground/85"
                        >
                          <AlertTriangle className="size-3 shrink-0 text-warning" />
                          {watchlistRow.findings.length} open{" "}
                          {watchlistRow.findings.length === 1 ? "finding" : "findings"}
                        </Badge>
                      )}
                      {renewal.soon && (
                        <Badge
                          variant="outline"
                          className="gap-1 border-warning/40 bg-warning/15 text-[11px] font-medium text-foreground/85"
                        >
                          <CalendarClock className="size-3 shrink-0 text-warning" />
                          {renewal.daysRemaining === 0
                            ? "Renews today"
                            : `Renews in ${renewal.daysRemaining}d`}
                        </Badge>
                      )}
                      {renewal.expired && (
                        <Badge
                          variant="outline"
                          className="gap-1 border-destructive/30 bg-destructive/10 text-[11px] font-medium text-destructive"
                        >
                          <CalendarClock className="size-3 shrink-0" />
                          Contract ended
                        </Badge>
                      )}
                    </div>
                  )}

                  <dl className="grid grid-cols-2 gap-2.5 rounded-md bg-secondary/40 p-3">
                    <div className="min-w-0">
                      <dt className="text-[11px] text-muted-foreground">Monthly retainer</dt>
                      <dd className="mt-0.5 text-sm font-semibold tabular-nums">
                        {inr(Math.max(0, Number.isFinite(client.retainer) ? client.retainer : 0))}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[11px] text-muted-foreground">Ad budget / mo</dt>
                      <dd className="mt-0.5 text-sm font-semibold tabular-nums">
                        {client.adBudget > 0 ? inr(client.adBudget) : "Not set"}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[11px] text-muted-foreground">MTD spend</dt>
                      <dd className="mt-0.5 text-sm font-semibold tabular-nums">
                        {inr(Math.max(0, Number.isFinite(client.spend) ? client.spend : 0))}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[11px] text-muted-foreground">ROAS</dt>
                      <dd className="mt-0.5 text-sm font-semibold tabular-nums">
                        {roasValue !== null ? fmtRoas(roasValue) : "—"}
                      </dd>
                    </div>
                    <div className="col-span-2 min-w-0 pt-1">
                      <div className="mb-1 flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-muted-foreground">Budget utilisation</span>
                        <span className="font-medium tabular-nums">
                          {utilization !== null ? `${utilization}%` : "No budget set"}
                        </span>
                      </div>
                      <Bar value={utilization ?? 0} />
                    </div>
                  </dl>

                  <div className="space-y-2">
                    <div className="flex flex-wrap gap-1.5">
                      {visibleServices.length > 0 ? (
                        <>
                          {visibleServices.map((item) => (
                            <Badge key={item} variant="secondary" className="font-normal">
                              {item}
                            </Badge>
                          ))}
                          {extraServices > 0 && (
                            <Badge variant="outline" className="font-normal text-muted-foreground">
                              +{extraServices}
                            </Badge>
                          )}
                        </>
                      ) : (
                        <span className="text-xs text-muted-foreground">No services assigned</span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Contract ends{" "}
                      <span className="font-medium text-foreground/90">
                        {safeFormatDate(client.contractEnd)}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t pt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    className="min-h-10 flex-1 sm:min-h-9"
                    asChild
                  >
                    <Link to="/clients/$clientId" params={{ clientId: client.id }}>
                      View Client
                      <ArrowUpRight className="size-3.5" />
                    </Link>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="min-h-10 sm:min-h-9"
                    aria-label={`Edit ${client.name}`}
                    onClick={() => openEditClient(client)}
                  >
                    <Pencil className="size-3.5" />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="min-h-10 sm:min-h-9"
                    aria-label={`New task for ${client.name}`}
                    onClick={() => openNewTaskForClient(client.id)}
                  >
                    <ListPlus className="size-3.5" />
                    New Task
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="min-w-0 rounded-lg border bg-card">
          <p
            id="clients-table-scroll-help"
            className="border-b px-4 py-2.5 text-xs text-muted-foreground"
          >
            Scroll horizontally to view all client columns. Keyboard users can focus the table
            region and use arrow keys.
          </p>
          <div
            role="region"
            aria-label="Clients directory table"
            aria-describedby="clients-table-scroll-help"
            tabIndex={0}
            className="overflow-x-auto overscroll-x-contain rounded-b-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
          >
            <Table className="min-w-[920px]">
              <TableHeader>
                <TableRow>
                  <SortHead k="name" label="Client" s={sort} />
                  <SortHead k="status" label="Status" s={sort} />
                  <SortHead k="manager" label="Manager" s={sort} />
                  <TableHead>Services</TableHead>
                  <SortHead k="retainer" label="Retainer" s={sort} />
                  <SortHead k="adBudget" label="Ad Budget" s={sort} />
                  <SortHead k="spend" label="MTD Spend" s={sort} />
                  <SortHead k="roasSort" label="ROAS" s={sort} />
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sort.sorted.map((client) => {
                  const roasValue = getClientRoas(client.revenue, client.spend);
                  const utilization = getBudgetUtilization(client.spend, client.adBudget);
                  const renewal = getContractRenewalStatus(client.contractEnd, TODAY);
                  const watchlistRow = portfolio.watchlistByClientId[client.id];
                  const subtitle =
                    [client.industry, client.city].filter(Boolean).join(" · ") || "Details not set";
                  const visibleServices = (client.services ?? []).slice(0, 2);
                  const extraServices = Math.max(
                    0,
                    (client.services ?? []).length - visibleServices.length,
                  );

                  return (
                    <TableRow key={client.id}>
                      <TableCell>
                        <Link
                          to="/clients/$clientId"
                          params={{ clientId: client.id }}
                          className="flex items-center gap-2.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <ClientDot color={client.color || "var(--primary)"} name={client.name} />
                          <span className="min-w-0">
                            <span className="block font-medium hover:underline">{client.name}</span>
                            <span className="block text-xs text-muted-foreground">{subtitle}</span>
                            {(watchlistRow || renewal.soon || renewal.expired) && (
                              <span className="mt-0.5 flex flex-wrap gap-1 text-[11px] text-muted-foreground">
                                {watchlistRow && watchlistRow.overdueInvoices.length > 0 && (
                                  <span className="font-medium text-destructive">
                                    {watchlistRow.overdueInvoices.length} overdue
                                  </span>
                                )}
                                {renewal.soon && (
                                  <span className="font-medium text-warning">
                                    {renewal.daysRemaining === 0
                                      ? "Renews today"
                                      : `Renews ${renewal.daysRemaining}d`}
                                  </span>
                                )}
                                {renewal.expired && (
                                  <span className="font-medium text-destructive">
                                    Contract ended
                                  </span>
                                )}
                              </span>
                            )}
                          </span>
                        </Link>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={client.status} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {client.manager || "Unassigned"}
                      </TableCell>
                      <TableCell>
                        <div className="flex max-w-52 flex-wrap gap-1">
                          {visibleServices.length > 0 ? (
                            <>
                              {visibleServices.map((item) => (
                                <Badge key={item} variant="secondary" className="font-normal">
                                  {item}
                                </Badge>
                              ))}
                              {extraServices > 0 && (
                                <Badge
                                  variant="outline"
                                  className="font-normal text-muted-foreground"
                                >
                                  +{extraServices}
                                </Badge>
                              )}
                            </>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap tabular-nums">
                        {inr(Math.max(0, Number.isFinite(client.retainer) ? client.retainer : 0))}
                      </TableCell>
                      <TableCell className="whitespace-nowrap tabular-nums">
                        {client.adBudget > 0 ? inr(client.adBudget) : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap tabular-nums">
                        <span>
                          {inr(Math.max(0, Number.isFinite(client.spend) ? client.spend : 0))}
                        </span>
                        {utilization !== null && (
                          <span className="block text-[11px] text-muted-foreground">
                            {utilization}% used
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-medium tabular-nums">
                        {roasValue !== null ? fmtRoas(roasValue) : "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-11 md:size-9"
                            aria-label={`View ${client.name}`}
                            title={`View ${client.name}`}
                            asChild
                          >
                            <Link to="/clients/$clientId" params={{ clientId: client.id }}>
                              <ArrowUpRight className="size-4" />
                            </Link>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-11 md:size-9"
                            aria-label={`Edit ${client.name}`}
                            title={`Edit ${client.name}`}
                            onClick={() => openEditClient(client)}
                          >
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-11 md:size-9"
                            aria-label={`New task for ${client.name}`}
                            title={`New task for ${client.name}`}
                            onClick={() => openNewTaskForClient(client.id)}
                          >
                            <ListPlus className="size-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      <ClientDialog
        open={clientDialogOpen}
        onOpenChange={setClientDialogOpen}
        {...(editingClient ? { client: editingClient } : {})}
      />
      <TaskDialog
        open={taskDialogOpen}
        onOpenChange={setTaskDialogOpen}
        {...(taskClientId ? { defaults: { clientId: taskClientId } } : {})}
      />
    </div>
  );
}
