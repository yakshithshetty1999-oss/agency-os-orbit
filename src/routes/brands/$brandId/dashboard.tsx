import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { BrandIndividualDashboard } from "@/components/brands/BrandIndividualDashboard";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/brands/$brandId/dashboard")({
  validateSearch: z.object({
    query: z.string().optional(),
  }),
  head: () =>
    seo(
      "Brand Dashboard",
      "Individual brand dashboard with marketing performance, budget utilization, agency assignments, and recent activities.",
    ),
  component: BrandIndividualDashboard,
});