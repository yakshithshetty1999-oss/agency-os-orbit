import { createFileRoute } from "@tanstack/react-router";
import { BrandMarketingCalendar } from "@/components/brandMarketing/BrandMarketingCalendar";
import { brandSeo } from "@/lib/brand/nav";

export const Route = createFileRoute("/brand/marketing/calendar")({
  validateSearch: {
    query: String,
    type: String,
    status: String,
    view: String,
  },
  head: () =>
    brandSeo(
      "Marketing Calendar",
      "Schedule and manage marketing activities, campaign launches, content publishing, and milestones.",
    ),
  component: BrandMarketingCalendar,
});