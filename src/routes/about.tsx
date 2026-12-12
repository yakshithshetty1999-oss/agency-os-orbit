import { createFileRoute } from "@tanstack/react-router";
import { AboutPage } from "@/components/public/AboutPage";
import { publicSeo } from "@/lib/seo";

export const Route = createFileRoute("/about")({
  head: () => publicSeo("About", "Learn why OR-E brings agency operations, brand management, team collaboration and marketing intelligence into one connected system."),
  component: AboutPage,
});
