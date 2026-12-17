import { createFileRoute } from "@tanstack/react-router";
import { BrandMarketingGuidelines } from "@/components/brandMarketing/BrandMarketingGuidelines";
import { brandSeo } from "@/lib/brand/nav";

export const Route = createFileRoute("/brand/marketing/guidelines")({
  head: () =>
    brandSeo(
      "Brand Guidelines",
      "Manage brand guidelines for visual identity, messaging, content, and channel usage.",
    ),
  component: BrandMarketingGuidelines,
});