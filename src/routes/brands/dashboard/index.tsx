import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { BrandPortfolioDashboard } from "@/components/brands/BrandPortfolioDashboard";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/brands/dashboard/")({
  validateSearch: z.object({
    query: z.string().optional(),
    status: z.string().optional(),
    category: z.string().optional(),
    client: z.string().optional(),
    dateFrom: z.string().optional(),
    dateTo: z.string().optional(),
  }),
  head: () =>
    seo(
      "Brand Portfolio Dashboard",
      "Centralized overview of all brands in your organization. Track status, marketing performance, and financial metrics.",
    ),
  component: BrandPortfolioDashboard,
});