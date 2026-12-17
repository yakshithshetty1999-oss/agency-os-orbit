import { createFileRoute } from "@tanstack/react-router";
import { AgencyDirectory } from "@/components/brand/AgencyManagementPages";
import { brandSeo } from "@/lib/brand/nav";

export const Route = createFileRoute("/brand/agencies/")({
  validateSearch: {
    query: String,
    status: String,
    type: String,
    brandId: String,
  },
  head: () =>
    brandSeo(
      "Agency Directory",
      "Manage your external agency relationships, view capabilities, and track status.",
    ),
  component: AgencyDirectory,
});