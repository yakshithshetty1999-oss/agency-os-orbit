import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { UnifiedAssistant } from "@/components/agency-assistant/UnifiedAssistant";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/ai")({
  validateSearch: z.object({ t: z.string().optional(), q: z.string().optional(), clients: z.string().optional() }),
  head: () => seo("AI Marketing Assistant", "One AI assistant for marketing intelligence, client management and agency operations."),
  component: AIPage,
});
function AIPage() {
  const { t, q, clients } = Route.useSearch();
  return <UnifiedAssistant key={t ?? "new"} threadId={t} q={q} clients={clients} />;
}
