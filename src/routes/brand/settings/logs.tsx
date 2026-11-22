import { createFileRoute } from "@tanstack/react-router";
import { BrandLogsPage } from "@/components/brand/BrandLogsPage";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/settings/logs")({
  head: () => brandSeo("All Logs", "Audit trail of every view, click and change by the Brand OS team."),
  component: BrandLogsPage,
});
