import { createFileRoute } from "@tanstack/react-router";
import { BusinessOverview } from "@/components/brand/AnalyticsPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/dashboard")({
  head: () => brandSeo("Business Dashboard", "Brand OS business dashboard for Evolving Apes."),
  component: BusinessOverview,
});
