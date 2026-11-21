import { createFileRoute } from "@tanstack/react-router";
import { ActivitiesPage } from "@/components/imports/CrmPages";
import { seo } from "@/lib/seo";
export const Route = createFileRoute("/activities")({ head: () => seo("Activities", "Historical client interactions, meeting notes and follow-ups."), component: ActivitiesPage });
