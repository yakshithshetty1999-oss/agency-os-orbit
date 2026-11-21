import { createFileRoute } from "@tanstack/react-router";
import { MarketingIntelPage } from "@/components/agency-assistant/AgencyPages";
export const Route = createFileRoute("/assistant/marketing")({
  head: () => ({ meta: [{ title: "Marketing Intelligence · Agency OS" }, { name: "description", content: "Multi-client performance analysis, wasted spend and portfolio reports." }, { property: "og:title", content: "Marketing Intelligence · Agency OS" }, { property: "og:description", content: "Multi-client performance analysis, wasted spend and portfolio reports." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: MarketingIntelPage,
});
