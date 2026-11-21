import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { ChatThreadPage } from "@/components/assistant/AssistantChat";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/ai-assistant/chat/$threadId")({
  validateSearch: z.object({ q: z.string().optional() }),
  head: () => brandSeo("AI Chat", "A saved conversation with your Brand OS assistant."),
  component: ThreadRoute,
});
function ThreadRoute() {
  const { threadId } = Route.useParams();
  const { q } = Route.useSearch();
  return <ChatThreadPage key={threadId} threadId={threadId} q={q} />;
}
