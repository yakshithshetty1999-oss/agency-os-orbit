import { createFileRoute } from "@tanstack/react-router";
import { NotificationsPage } from "@/components/brand/CollaborationPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/notifications")({
  head: () => brandSeo("Notifications", "In-app brand alerts, updates and reminders."),
  component: NotificationsPage,
});
