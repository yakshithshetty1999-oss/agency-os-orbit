import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { MarketingInsightsPage } from "@/components/marketing/MarketingInsightsPage";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/my-marketing/insights")({
  validateSearch: z.object({ client: z.string().optional(), status: z.string().optional(), channel: z.string().optional(), insight: z.string().optional(), new: z.string().optional() }),
  head: () => seo("Insights & Recommendations", "Record marketing observations with evidence and a recommended action, then get them reviewed and approved."),
  component: MarketingInsightsPage,
});
