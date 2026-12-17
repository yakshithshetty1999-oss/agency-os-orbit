import { createFileRoute } from "@tanstack/react-router";
import { BrandMarketingStrategy } from "@/components/brandMarketing/BrandMarketingStrategy";
import { brandSeo } from "@/lib/brand/nav";

export const Route = createFileRoute("/brand/marketing/strategy")({
  head: () =>
    brandSeo(
      "Marketing Strategy",
      "Define your brand positioning, target audience, messaging, and marketing objectives.",
    ),
  component: BrandMarketingStrategy,
});