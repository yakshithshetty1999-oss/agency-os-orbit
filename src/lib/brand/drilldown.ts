import { can, type BrandRole, type RecordItem } from "./model";
import type { SearchSchemaInput } from "@tanstack/react-router";

type DrilldownInput = SearchSchemaInput & Partial<Record<"record" | "agency" | "category" | "status" | "channel", unknown>>;
export function readBrandDrilldownSearch(search: Partial<Record<"record" | "agency" | "category" | "status" | "channel", unknown>>) {
  const text = (key: "record" | "agency" | "category" | "status" | "channel") => {
    const value = search[key];
    return typeof value === "string" ? value : "";
  };
  return { record: text("record"), agency: text("agency"), category: text("category"), status: text("status"), channel: text("channel") };
}

export function brandDrilldownSearch(search: DrilldownInput) {
  return readBrandDrilldownSearch(search);
}

export function overviewDestinations(role: BrandRole) {
  const finance = can(role, "finance");
  const marketing = can(role, "marketing");
  return {
    revenue: finance ? "/brand/business/revenue" : "/brand/marketing/performance",
    spend: finance ? "/brand/marketing/budget" : "/brand/marketing/performance",
    chart: marketing ? "/brand/marketing/performance" : finance ? "/brand/business/revenue" : "/brand/deliverables",
  };
}

export function recordsForDrilldown(rows: RecordItem[], category: string, status: string, agency: string) {
  return rows.filter((row) =>
    (!category || category.startsWith("All") || row.category === category) &&
    (!agency || row.agencyId === agency) &&
    (!status || status === "All statuses" || (status === "Outstanding" ? ["Pending", "Overdue"].includes(row.status) : status === "Active" ? row.status !== "Completed" : row.status === status)),
  );
}