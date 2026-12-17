import { createFileRoute } from "@tanstack/react-router";
import { ServicesContracts } from "@/components/brand/AgencyManagementPages";
import { brandSeo } from "@/lib/brand/nav";

export const Route = createFileRoute("/brand/agencies/services-contracts")({
  validateSearch: {
    query: String,
    type: String,
    status: String,
    brandId: String,
    agencyId: String,
  },
  head: () =>
    brandSeo(
      "Services & Contracts",
      "Manage agency services, deliverables, and contractual agreements.",
    ),
  component: ServicesContracts,
});