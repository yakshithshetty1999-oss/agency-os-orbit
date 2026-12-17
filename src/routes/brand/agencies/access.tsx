import { createFileRoute } from "@tanstack/react-router";
import { AgencyAccess } from "@/components/brand/AgencyManagementPages";
import { brandSeo } from "@/lib/brand/nav";

export const Route = createFileRoute("/brand/agencies/access")({
  validateSearch: {},
  head: () =>
    brandSeo(
      "Agency Access",
      "Manage external agency user invitations, roles, and brand-specific permissions.",
    ),
  component: AgencyAccess,
});