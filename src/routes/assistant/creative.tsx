import { createFileRoute } from "@tanstack/react-router";
import { CreativeIntelPage } from "@/components/agency-assistant/AgencyPages";
export const Route = createFileRoute("/assistant/creative")({
  head: () => ({ meta: [{ title: "Creative Intelligence · Agency OS" }, { name: "description", content: "Creative performance, fatigue signals and test ideas." }, { property: "og:title", content: "Creative Intelligence · Agency OS" }, { property: "og:description", content: "Creative performance, fatigue signals and test ideas." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: CreativeIntelPage,
});
