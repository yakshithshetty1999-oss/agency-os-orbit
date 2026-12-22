import { z } from "zod";
import { createFileRoute } from "@tanstack/react-router";
import { AgencyAssignments } from "@/components/brand/AgencyManagementPages";
import { brandSeo } from "@/lib/brand/nav";

export const Route = createFileRoute("/brand/agencies/assignments")({
  validateSearch: z.object({
    record: z.string().optional(),
    query: z.string().optional(),
    status: z.string().optional(),
    brandId: z.string().optional(),
    agencyId: z.string().optional(),
  }),
  head: () =>
    brandSeo(
      "Brand–Agency Assignments",
      "Manage which agencies serve which brands with specific services and scope.",
    ),
  component: AgencyAssignments,
});