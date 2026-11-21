import { createFileRoute } from "@tanstack/react-router";
import { ContactsPage } from "@/components/imports/CrmPages";
import { seo } from "@/lib/seo";
export const Route = createFileRoute("/contacts")({ head: () => seo("Contacts", "Client and prospect contacts in the Agency OS CRM."), component: ContactsPage });
