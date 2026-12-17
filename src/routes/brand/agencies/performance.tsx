import { createFileRoute } from "@tanstack/react-router";
import { AgencyPerformance } from "@/components/brand/AgencyManagementPages";
import { brandSeo } from "@/lib/brand/nav";

export const Route = createFileRoute("/brand/agencies/performance")({
  validateSearch: {},
  head: () =>
    brandSeo(
      "Agency Performance",
      "Evaluate agency performance across brands and assignments.",
    ),
  component: AgencyPerformance,
});