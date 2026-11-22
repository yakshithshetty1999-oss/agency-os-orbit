import { createFileRoute } from "@tanstack/react-router";
import { RecordPage } from "@/components/brand/RecordPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/invoices")({
  head: () => brandSeo("Agency Invoices", "Agency invoices and billing records in Brand OS."),
  component: () => <RecordPage collection="invoices" />,
});
