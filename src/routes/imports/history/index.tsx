import { createFileRoute } from "@tanstack/react-router";
import { ImportDashboard } from "@/components/imports/ImportPages";
import { seo } from "@/lib/seo";
export const Route = createFileRoute("/imports/history/")({ head: () => seo("Import History", "Permanent history of every Agency OS data import with source files and results."), component: () => <ImportDashboard initialTab="history" /> });
