import { createFileRoute } from "@tanstack/react-router";
import { ImportDashboard } from "@/components/imports/ImportPages";
import { seo } from "@/lib/seo";
export const Route = createFileRoute("/imports/")({ head: () => seo("Import Data", "Import historical clients, contacts, leads, notes and reports into the Agency OS CRM."), component: ImportDashboard });
