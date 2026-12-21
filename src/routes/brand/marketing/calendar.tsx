import { z } from "zod";
import { createFileRoute } from "@tanstack/react-router";
import { BrandMarketingCalendar } from "@/components/brandMarketing/BrandMarketingCalendar";
import { brandSeo } from "@/lib/brand/nav";

export const Route = createFileRoute("/brand/marketing/calendar")({
  validateSearch: z.object({
    record: z.string().optional(),
    query: z.string().optional(),
    type: z.string().optional(),
    status: z.string().optional(),
    view: z.string().optional(),
  }),
  head: () =>
    brandSeo(
      "Marketing Calendar",
      "Schedule and manage marketing activities, campaign launches, content publishing, and milestones.",
    ),
  component: BrandMarketingCalendar,
});