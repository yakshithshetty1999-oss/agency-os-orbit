import { createFileRoute } from "@tanstack/react-router";
import { AgencyDeliverables } from "@/components/brand/AgencyManagementPages";
import { brandSeo } from "@/lib/brand/nav";

export const Route = createFileRoute("/brand/agencies/deliverables")({
  validateSearch: {
    query: String,
    status: String,
    deliverableStatus: String,
    brandId: String,
    agencyId: String,
    assignmentId: String,
  },
  head: () =>
    brandSeo(
      "Agency Deliverables",
      "Track deliverables from agencies linked to existing task records.",
    ),
  component: AgencyDeliverables,
});