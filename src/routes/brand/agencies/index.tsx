import { z } from "zod";
import { createFileRoute } from "@tanstack/react-router";
import { AgencyDirectory } from "@/components/brand/AgencyManagementPages";
import { brandSeo } from "@/lib/brand/nav";

export const Route = createFileRoute("/brand/agencies/")({
  validateSearch: z.object({
    record: z.string().optional(),
    query: z.string().optional(),
    status: z.string().optional(),
    type: z.string().optional(),
    brandId: z.string().optional(),
  }),
  head: () =>
    brandSeo(
      "Agency Directory",
      "Manage your external agency relationships, view capabilities, and track status.",
    ),
  component: AgencyDirectory,
});