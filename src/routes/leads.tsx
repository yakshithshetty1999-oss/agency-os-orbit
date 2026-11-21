import { createFileRoute } from "@tanstack/react-router";
import { LeadsPage } from "@/components/imports/CrmPages";
import { seo } from "@/lib/seo";
export const Route = createFileRoute("/leads")({ head: () => seo("Leads", "Agency leads with source, status and follow-up dates."), component: LeadsPage });
