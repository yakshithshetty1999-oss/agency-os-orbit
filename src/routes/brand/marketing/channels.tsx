import { createFileRoute } from "@tanstack/react-router";
import { BrandMarketingChannels } from "@/components/brandMarketing/BrandMarketingChannels";
import { brandSeo } from "@/lib/brand/nav";

export const Route = createFileRoute("/brand/marketing/channels")({
  validateSearch: {
    query: String,
    type: String,
    status: String,
  },
  head: () =>
    brandSeo(
      "Marketing Channels",
      "Manage your brand's marketing channels across SEO, social media, paid ads, email, and more.",
    ),
  component: BrandMarketingChannels,
});