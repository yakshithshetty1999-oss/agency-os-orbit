import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { MarketingReportsPage } from "@/components/marketing/MarketingReportsPage";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/my-marketing/reports")({
  validateSearch: z.object({ client: z.string().optional(), campaign: z.string().optional() }),
  head: () => seo("Marketing Reporting Centre", "Meta Ads, Google Ads and GA4 reporting for the clients you are assigned to, with period comparison and CSV export."),
  component: MarketingReportsPage,
});
