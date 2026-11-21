import { createFileRoute } from "@tanstack/react-router";
import { ForecastsPage } from "@/components/brand/IntelligencePages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/ai/forecasts")({
  head: () =>
    brandSeo("Marketing Forecasts", "Estimated spend, revenue and ROAS scenario comparisons."),
  component: ForecastsPage,
});
