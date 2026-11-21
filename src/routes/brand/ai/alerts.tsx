import { createFileRoute } from "@tanstack/react-router";
import { NotificationsPage } from "@/components/brand/CollaborationPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/ai/alerts")({
  head: () => brandSeo("AI Alerts", "Marketing risks, missed deadlines and integration alerts."),
  component: () => <NotificationsPage alerts />,
});
