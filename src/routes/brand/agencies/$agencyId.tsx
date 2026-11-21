import { createFileRoute } from "@tanstack/react-router";
import { AgencyDetail } from "@/components/brand/AgencyPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/agencies/$agencyId")({
  head: () =>
    brandSeo(
      "Agency Relationship",
      "Brand-controlled services, contract and explicit agency access.",
    ),
  component: () => {
    const { agencyId } = Route.useParams();
    return <AgencyDetail agencyId={agencyId} />;
  },
});
