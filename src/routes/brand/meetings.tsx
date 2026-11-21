import { createFileRoute } from "@tanstack/react-router";
import { RecordPage } from "@/components/brand/RecordPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/meetings")({
  head: () => brandSeo("Meetings", "Agency meetings, shared agendas, notes and reminders."),
  component: () => <RecordPage collection="meetings" />,
});
