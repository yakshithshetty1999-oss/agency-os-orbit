import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { MarketingReviewsPage } from "@/components/marketing/MarketingReviewsPage";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/my-marketing/reviews")({
  validateSearch: z.object({ report: z.string().optional() }),
  head: () => seo("Report Reviews", "Approve or send back submitted marketing reports, and share approved reports with the brand."),
  component: MarketingReviewsPage,
});
