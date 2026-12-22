import { z } from "zod";
import { createFileRoute } from "@tanstack/react-router";
import { ServicesContracts } from "@/components/brand/AgencyManagementPages";
import { brandSeo } from "@/lib/brand/nav";

export const Route = createFileRoute("/brand/agencies/services-contracts")({
  validateSearch: z.object({
    record: z.string().optional(),
    query: z.string().optional(),
    type: z.string().optional(),
    status: z.string().optional(),
    brandId: z.string().optional(),
    agencyId: z.string().optional(),
  }),
  head: () =>
    brandSeo(
      "Services & Contracts",
      "Manage agency services, deliverables, and contractual agreements.",
    ),
  component: ServicesContracts,
});