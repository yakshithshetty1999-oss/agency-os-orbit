import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import {
  BrandsDirectoryPage,
  type BrandsSearchParams,
} from "@/components/brands/BrandsDirectoryPage";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/brands/")({
  validateSearch: z.object({
    status: z.string().optional(),
    category: z.string().optional(),
    client: z.string().optional(),
    view: z.enum(["grid", "table"]).optional(),
  }),
  head: () =>
    seo(
      "Brands",
      "Manage your brand portfolio: client brands, organization brands, and Brand OS workspaces.",
    ),
  component: BrandsRoute,
});

function BrandsRoute() {
  const nav = useNavigate();
  const search = Route.useSearch();

  const normalizedView =
    search.view === "grid" || search.view === "table" ? search.view : undefined;

  const updateSearch = (patch: Partial<BrandsSearchParams>) => {
    void nav({
      to: "/brands",
      search: (prev: BrandsSearchParams) => {
        const prevView = prev.view === "grid" || prev.view === "table" ? prev.view : undefined;
        const next: BrandsSearchParams = {
          ...(prev.status ? { status: prev.status } : {}),
          ...(prev.category ? { category: prev.category } : {}),
          ...(prev.client ? { client: prev.client } : {}),
          ...(prevView ? { view: prevView } : {}),
          ...patch,
        };
        if (!next.status) delete next.status;
        if (!next.category) delete next.category;
        if (!next.client) delete next.client;
        if (!next.view) delete next.view;
        return next;
      },
      replace: true,
    });
  };

  const clearSearch = () => {
    void nav({
      to: "/brands",
      search: (prev: BrandsSearchParams) => (prev.view === "grid" || prev.view === "table" ? { view: prev.view } : {}),
      replace: true,
    });
  };

  return (
    <BrandsDirectoryPage
      search={{
        status: search.status,
        category: search.category,
        client: search.client,
        view: normalizedView,
      }}
      onUpdateSearch={updateSearch}
      onClearSearch={clearSearch}
    />
  );
}