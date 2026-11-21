import { createFileRoute } from "@tanstack/react-router";
import { TasksPage } from "@/components/assistant/AssistantPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/ai-assistant/tasks")({
  head: () => brandSeo("Tasks & Workflows", "Tasks and reminders created with the AI assistant."),
  component: TasksPage,
});
