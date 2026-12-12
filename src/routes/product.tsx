import { createFileRoute } from "@tanstack/react-router";
import { ProductPage } from "@/components/public/ProductPage";
import { publicSeo } from "@/lib/seo";

export const Route = createFileRoute("/product")({
  head: () => publicSeo("Product", "Explore OR-E Agency OS, Brand OS, marketing intelligence, reporting, tasks and team collaboration in one connected workspace."),
  component: ProductPage,
});
