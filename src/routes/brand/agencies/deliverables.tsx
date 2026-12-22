import { z } from "zod";
import { createFileRoute } from "@tanstack/react-router";
import { AgencyDeliverables } from "@/components/brand/AgencyManagementPages";
import { brandSeo } from "@/lib/brand/nav";

export const Route = createFileRoute("/brand/agencies/deliverables")({
  validateSearch: z.object({
    record: z.string().optional(),
    query: z.string().optional(),
    status: z.string().optional(),
    deliverableStatus: z.string().optional(),
    brandId: z.string().optional(),
    agencyId: z.string().optional(),
    assignmentId: z.string().optional(),
  }),
  head: () =>
    brandSeo(
      "Agency Deliverables",
      "Track deliverables from agencies linked to existing task records.",
    ),
  component: AgencyDeliverables,
});