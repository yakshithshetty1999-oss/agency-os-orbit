import { createFileRoute } from "@tanstack/react-router";
import { AgencyAssignments } from "@/components/brand/AgencyManagementPages";
import { brandSeo } from "@/lib/brand/nav";

export const Route = createFileRoute("/brand/agencies/assignments")({
  validateSearch: {
    query: String,
    status: String,
    brandId: String,
    agencyId: String,
  },
  head: () =>
    brandSeo(
      "Brand–Agency Assignments",
      "Manage which agencies serve which brands with specific services and scope.",
    ),
  component: AgencyAssignments,
});