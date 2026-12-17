import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { BrandFinanceInvoicesPayments } from "@/components/brand/FinanceInvoicesPaymentsPage";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/finance/invoices-payments")({
  validateSearch: z.object({
    query: z.string().optional(),
    status: z.string().optional(),
    brandId: z.string().optional(),
    clientId: z.string().optional(),
    type: z.string().optional(),
  }),
  head: () =>
    brandSeo(
      "Invoices & Payments",
      "Manage invoices and payments linked to brands and clients.",
    ),
  component: BrandFinanceInvoicesPayments,
});