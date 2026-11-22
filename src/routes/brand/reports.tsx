import { createFileRoute } from "@tanstack/react-router";
import { RecordPage } from "@/components/brand/RecordPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/reports")({
  head: () => brandSeo("Performance Reports", "Marketing performance reports and agency updates in Brand OS."),
  component: () => <RecordPage collection="reports" />,
});
