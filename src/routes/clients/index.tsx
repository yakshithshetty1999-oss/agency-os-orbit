import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import {
  ClientsDirectoryPage,
  type ClientsSearchParams,
} from "@/components/clients/ClientsDirectoryPage";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/clients/")({
  validateSearch: z.object({
    status: z.string().optional(),
    manager: z.string().optional(),
    service: z.string().optional(),
    view: z.enum(["grid", "table"]).optional(),
  }),
  head: () =>
    seo(
      "Clients",
      "Manage your client relationships, accounts, retainers, ad budgets and performance.",
    ),
  component: ClientsRoute,
});

function ClientsRoute() {
  const nav = useNavigate({ from: "/clients/" });
  const search = Route.useSearch();

  const normalizedView =
    search.view === "grid" || search.view === "table" ? search.view : undefined;

  const updateSearch = (patch: Partial<ClientsSearchParams>) => {
    void nav({
      to: "/clients/",
      search: (prev) => {
        const prevView = prev.view === "grid" || prev.view === "table" ? prev.view : undefined;
        const next: ClientsSearchParams = {
          ...(prev.status ? { status: prev.status } : {}),
          ...(prev.manager ? { manager: prev.manager } : {}),
          ...(prev.service ? { service: prev.service } : {}),
          ...(prevView ? { view: prevView } : {}),
          ...patch,
        };
        if (!next.status) delete next.status;
        if (!next.manager) delete next.manager;
        if (!next.service) delete next.service;
        if (!next.view) delete next.view;
        return next;
      },
      replace: true,
    });
  };

  const clearSearch = () => {
    void nav({
      to: "/clients/",
      search: (prev) => (prev.view === "grid" || prev.view === "table" ? { view: prev.view } : {}),
      replace: true,
    });
  };

  return (
    <ClientsDirectoryPage
      search={{
        status: search.status,
        manager: search.manager,
        service: search.service,
        view: normalizedView,
      }}
      onUpdateSearch={updateSearch}
      onClearSearch={clearSearch}
    />
  );
}
