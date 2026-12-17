// Brand metrics and utility functions
import type { Brand } from "./brandData";
import type { Client } from "./data";

export interface BrandSummary {
  total: number;
  active: number;
  onboarding: number;
  paused: number;
  archived: number;
  organizationBrands: number;
  clientBrands: number;
  brandsWithWorkspace: number;
  byCategory: Record<string, number>;
  byClient: Record<string, number>;
}

export function summarizeBrandPortfolio(
  brands: Brand[],
  clients: Client[],
): BrandSummary {
  const byCategory: Record<string, number> = {};
  const byClient: Record<string, number> = {};

  brands.forEach((brand) => {
    // By category
    const cat = brand.category || "Uncategorized";
    byCategory[cat] = (byCategory[cat] || 0) + 1;

    // By client
    if (brand.clientId) {
      const client = clients.find((c) => c.id === brand.clientId);
      const clientName = client?.name || "Unknown Client";
      byClient[clientName] = (byClient[clientName] || 0) + 1;
    } else {
      byClient["Organization (Internal)"] = (byClient["Organization (Internal)"] || 0) + 1;
    }
  });

  return {
    total: brands.length,
    active: brands.filter((b) => b.status === "Active").length,
    onboarding: brands.filter((b) => b.status === "Onboarding").length,
    paused: brands.filter((b) => b.status === "Paused").length,
    archived: brands.filter((b) => b.status === "Archived").length,
    organizationBrands: brands.filter((b) => b.isOrganizationBrand).length,
    clientBrands: brands.filter((b) => !b.isOrganizationBrand).length,
    brandsWithWorkspace: brands.filter((b) => b.brandWorkspaceId).length,
    byCategory,
    byClient,
  };
}

export function filterBrands(
  brands: Brand[],
  filters: {
    query?: string;
    status?: string;
    category?: string;
    client?: string;
    clients?: Client[];
  },
): Brand[] {
  const { query = "", status = "all", category = "all", client = "all", clients = [] } = filters;

  return brands.filter((brand) => {
    const matchesQuery =
      query.trim().length === 0 ||
      brand.name.toLowerCase().includes(query.toLowerCase()) ||
      brand.category.toLowerCase().includes(query.toLowerCase()) ||
      brand.website.toLowerCase().includes(query.toLowerCase()) ||
      brand.description.toLowerCase().includes(query.toLowerCase()) ||
      (brand.clientId &&
        clients.find((c) => c.id === brand.clientId)?.name.toLowerCase().includes(query.toLowerCase()));

    const matchesStatus = status === "all" || brand.status.toLowerCase() === status.toLowerCase();
    const matchesCategory = category === "all" || brand.category === category;
    const matchesClient =
      client === "all" ||
      (client === "org" && !brand.clientId) ||
      brand.clientId === client;

    return matchesQuery && matchesStatus && matchesCategory && matchesClient;
  });
}

export function collectBrandCategories(brands: Brand[]): string[] {
  const categories = new Set(brands.map((b) => b.category).filter(Boolean));
  return Array.from(categories).sort();
}

export function collectBrandClients(brands: Brand[], clients: Client[]): { id: string; name: string }[] {
  const clientIds = [...new Set(brands.map((b) => b.clientId).filter(Boolean))];
  return clientIds
    .map((id) => clients.find((c) => c.id === id))
    .filter(Boolean)
    .map((c) => ({ id: c!.id, name: c!.name }));
}

export function getBrandClientName(brand: Brand, clients: Client[]): string {
  if (!brand.clientId) return isOrgBrand(brand) ? "Organization (Internal)" : "Unassigned";
  return clients.find((c) => c.id === brand.clientId)?.name ?? "Unknown Client";
}

export function isOrgBrand(brand: Brand): boolean {
  return brand.isOrganizationBrand;
}

export function getBrandStatusColor(status: string): string {
  switch (status) {
    case "Active":
      return "text-green-600 bg-green-100 dark:bg-green-900/30 dark:text-green-400";
    case "Onboarding":
      return "text-blue-600 bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400";
    case "Paused":
      return "text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30 dark:text-yellow-400";
    case "Archived":
      return "text-gray-600 bg-gray-100 dark:bg-gray-900/30 dark:text-gray-400";
    default:
      return "text-gray-600 bg-gray-100 dark:bg-gray-900/30 dark:text-gray-400";
  }
}

export function getBrandStatusDotColor(status: string): string {
  switch (status) {
    case "Active":
      return "bg-green-500";
    case "Onboarding":
      return "bg-blue-500";
    case "Paused":
      return "bg-yellow-500";
    case "Archived":
      return "bg-gray-500";
    default:
      return "bg-gray-500";
  }
}