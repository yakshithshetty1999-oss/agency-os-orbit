import type { Client, Finding, Invoice } from "./data";
import {
  buildDemoClientWatchlist,
  matchesClientStatus,
  type DemoClientWatchlistRow,
} from "./dashboardFilters";
import { fmtDate, roas } from "@/lib/format";

export interface ClientPortfolioSummary {
  totalClients: number;
  activeClients: number;
  nonPausedClients: number;
  monthlyRetainers: number;
  totalAdSpend: number;
  totalAttributedRevenue: number;
  blendedRoas: number;
  attentionCount: number;
  watchlistByClientId: Record<string, DemoClientWatchlistRow>;
}

export interface ClientFilterState {
  query: string;
  status: string;
  manager: string;
  service: string;
}

export interface ContractRenewalStatus {
  soon: boolean;
  expired: boolean;
  daysRemaining: number | null;
}

const finiteNumber = (value: number) => (Number.isFinite(value) ? value : 0);

/** Aggregates portfolio KPIs and client-level watchlist flags from existing store records. */
export function summarizeClientPortfolio(
  clients: Client[],
  invoices: Invoice[],
  findings: Finding[],
): ClientPortfolioSummary {
  const watchlist = buildDemoClientWatchlist(clients, invoices, findings);
  const watchlistByClientId: Record<string, DemoClientWatchlistRow> = {};
  for (const row of watchlist.rows) {
    watchlistByClientId[row.client.id] = row;
  }

  let activeClients = 0;
  let nonPausedClients = 0;
  let monthlyRetainers = 0;
  let totalAdSpend = 0;
  let totalAttributedRevenue = 0;

  for (const client of clients) {
    if (client.status === "Active") activeClients += 1;
    if (client.status !== "Paused") {
      nonPausedClients += 1;
      monthlyRetainers += Math.max(0, finiteNumber(client.retainer));
    }
    totalAdSpend += Math.max(0, finiteNumber(client.spend));
    totalAttributedRevenue += Math.max(0, finiteNumber(client.revenue));
  }

  return {
    totalClients: clients.length,
    activeClients,
    nonPausedClients,
    monthlyRetainers,
    totalAdSpend,
    totalAttributedRevenue,
    blendedRoas: roas(totalAttributedRevenue, totalAdSpend),
    attentionCount: watchlist.rows.length,
    watchlistByClientId,
  };
}

/** Formats an ISO date safely, returning an em-dash for empty or invalid imported values. */
export function safeFormatDate(iso: string | null | undefined): string {
  if (!iso || !iso.trim()) return "—";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "—";
  return fmtDate(iso);
}

/** Computes whole calendar days from todayIso to targetIso, or null if either date is invalid. */
export function daysUntilDate(
  targetIso: string | null | undefined,
  todayIso: string,
): number | null {
  if (!targetIso || !targetIso.trim() || !todayIso.trim()) return null;
  const targetMs = Date.parse(targetIso);
  const todayMs = Date.parse(todayIso);
  if (Number.isNaN(targetMs) || Number.isNaN(todayMs)) return null;
  return Math.round((targetMs - todayMs) / 86_400_000);
}

/** Evaluates whether a client's contract ends within windowDays of todayIso or has already passed. */
export function getContractRenewalStatus(
  contractEnd: string | null | undefined,
  todayIso: string,
  windowDays = 30,
): ContractRenewalStatus {
  const daysRemaining = daysUntilDate(contractEnd, todayIso);
  if (daysRemaining === null) return { soon: false, expired: false, daysRemaining: null };
  if (daysRemaining < 0) return { soon: false, expired: true, daysRemaining };
  return { soon: daysRemaining <= windowDays, expired: false, daysRemaining };
}

/** Returns integer budget utilization percentage, or null when no positive ad budget is set. */
export function getBudgetUtilization(spend: number, adBudget: number): number | null {
  if (!Number.isFinite(adBudget) || adBudget <= 0) return null;
  const safeSpend = Math.max(0, finiteNumber(spend));
  return Math.round((safeSpend / adBudget) * 100);
}

/** Returns client ROAS or null when spend is zero/non-positive so zero-spend never renders misleading 0.00x. */
export function getClientRoas(revenue: number, spend: number): number | null {
  if (!Number.isFinite(spend) || spend <= 0) return null;
  return roas(Math.max(0, finiteNumber(revenue)), spend);
}

/** Matches search across identity, ownership, services, website, and client contacts. */
export function matchesClientSearch(client: Client, query: string): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;

  const haystacks = [
    client.name,
    client.industry,
    client.city,
    client.manager,
    client.website,
    ...(client.services ?? []),
    ...(client.contacts ?? []).flatMap((contact) => [contact.name, contact.role, contact.email]),
  ];

  return haystacks.some((value) => (value ?? "").toLowerCase().includes(normalized));
}

/** Applies combined status, manager, service, and search filters using existing status semantics. */
export function filterClients(clients: Client[], filters: ClientFilterState): Client[] {
  return clients.filter((client) => {
    if (!matchesClientStatus(client.status, filters.status)) return false;
    if (filters.manager !== "all" && client.manager !== filters.manager) return false;
    if (filters.service !== "all" && !(client.services ?? []).includes(filters.service))
      return false;
    return matchesClientSearch(client, filters.query);
  });
}

/** Collects sorted unique service names across all client records. */
export function collectClientServices(clients: Client[]): string[] {
  const set = new Set<string>();
  for (const client of clients) {
    for (const service of client.services ?? []) {
      const trimmed = service.trim();
      if (trimmed) set.add(trimmed);
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

/** Collects sorted unique manager names combining roster employees and existing client managers. */
export function collectClientManagers(clients: Client[], employeeNames: string[]): string[] {
  const set = new Set<string>();
  for (const name of employeeNames) {
    const trimmed = name.trim();
    if (trimmed) set.add(trimmed);
  }
  for (const client of clients) {
    const trimmed = client.manager.trim();
    if (trimmed) set.add(trimmed);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}
