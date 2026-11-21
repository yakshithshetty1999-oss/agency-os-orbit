import { createFileRoute } from "@tanstack/react-router";
import { AgencyChatIndex } from "@/components/agency-assistant/AgencyChat";
export const Route = createFileRoute("/assistant/chat/")({
  head: () => ({ meta: [{ title: "AI Chat · Agency OS" }, { name: "description", content: "Chat with your agency AI assistant across clients." }, { property: "og:title", content: "AI Chat · Agency OS" }, { property: "og:description", content: "Chat with your agency AI assistant across clients." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: AgencyChatIndex,
});
