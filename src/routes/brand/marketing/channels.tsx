import { z } from "zod";
import { createFileRoute } from "@tanstack/react-router";
import { BrandMarketingChannels } from "@/components/brandMarketing/BrandMarketingChannels";
import { brandSeo } from "@/lib/brand/nav";

export const Route = createFileRoute("/brand/marketing/channels")({
  validateSearch: z.object({
    record: z.string().optional(),
    query: z.string().optional(),
    type: z.string().optional(),
    status: z.string().optional(),
  }),
  head: () =>
    brandSeo(
      "Marketing Channels",
      "Manage your brand's marketing channels across SEO, social media, paid ads, email, and more.",
    ),
  component: BrandMarketingChannels,
});