import { createFileRoute } from "@tanstack/react-router";
import { BrandMarketingContent } from "@/components/brandMarketing/BrandMarketingContent";
import { brandSeo } from "@/lib/brand/nav";

export const Route = createFileRoute("/brand/marketing/content")({
  head: () =>
    brandSeo(
      "Content Strategy",
      "Define content pillars, categories, formats, tone of voice, and editorial guidelines for your brand.",
    ),
  component: BrandMarketingContent,
});