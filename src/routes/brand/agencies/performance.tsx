import { z } from "zod";
import { createFileRoute } from "@tanstack/react-router";
import { AgencyPerformance } from "@/components/brand/AgencyManagementPages";
import { brandSeo } from "@/lib/brand/nav";

export const Route = createFileRoute("/brand/agencies/performance")({
  validateSearch: z.object({
    record: z.string().optional(),
    agencyId: z.string().optional(),}),
  head: () =>
    brandSeo(
      "Agency Performance",
      "Evaluate agency performance across brands and assignments.",
    ),
  component: AgencyPerformance,
});