import { createFileRoute } from "@tanstack/react-router";
import { BrandProfilePage } from "@/components/brands/BrandProfilePage";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/brands/$brandId")({
  head: () =>
    seo(
      "Brand Profile",
      "View brand details, identity, client assignment, and Brand OS integration.",
    ),
  component: BrandProfilePage,
});