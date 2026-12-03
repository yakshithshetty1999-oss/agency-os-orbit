import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { seo } from "@/lib/seo";
import { ClientsDirectoryPage } from "@/components/clients/ClientsDirectoryPage";

export const Route = createFileRoute("/clients/")({
  validateSearch: z.object({ status: z.string().optional(), manager: z.string().optional() }),
  head: () => seo("Clients & Brands", "Client CRM: directory, retainers, ad budgets, contracts and account managers."),
  component: Clients,
});

function Clients() {
  const search = Route.useSearch();
  return <ClientsDirectoryPage search={search} />;
}
