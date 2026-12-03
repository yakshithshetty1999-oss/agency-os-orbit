import { createFileRoute } from "@tanstack/react-router";
import { seo } from "@/lib/seo";
import { ClientProfilePage } from "@/components/clients/ClientProfilePage";

export const Route = createFileRoute("/clients/$clientId")({
  head: () => seo("Client profile", "Brand profile with contacts, services, performance, projects, payments and notes."),
  component: Profile,
});

function Profile() {
  return <ClientProfilePage />;
}
