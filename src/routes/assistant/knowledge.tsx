import { createFileRoute } from "@tanstack/react-router";
import { KnowledgeLibrary } from "@/components/knowledge/KnowledgeLibrary";
export const Route = createFileRoute("/assistant/knowledge")({
  head: () => ({ meta: [{ title: "Agency Knowledge Library · Agency OS" }, { name: "description", content: "Upload private SOPs, frameworks and case studies that the AI assistant searches and cites." }, { property: "og:title", content: "Agency Knowledge Library · Agency OS" }, { property: "og:description", content: "Upload private SOPs, frameworks and case studies that the AI assistant searches and cites." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: KnowledgeLibrary,
});
