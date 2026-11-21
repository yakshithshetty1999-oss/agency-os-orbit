import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { AgencyChatThread } from "@/components/agency-assistant/AgencyChat";
export const Route = createFileRoute("/assistant/chat/$threadId")({
  validateSearch: z.object({ q: z.string().optional(), clients: z.string().optional() }),
  head: () => ({ meta: [{ title: "Conversation · Agency OS" }, { name: "description", content: "A saved agency AI assistant conversation." }, { property: "og:title", content: "Conversation · Agency OS" }, { property: "og:description", content: "A saved agency AI assistant conversation." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ThreadRoute,
});
function ThreadRoute() {
  const { threadId } = Route.useParams();
  const { q, clients } = Route.useSearch();
  return <AgencyChatThread key={threadId} threadId={threadId} q={q} clients={clients} />;
}
