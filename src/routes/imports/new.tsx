import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { NewImport } from "@/components/imports/ImportPages";
import { seo } from "@/lib/seo";
export const Route = createFileRoute("/imports/new")({
  validateSearch: z.object({ session: z.string().optional(), client: z.string().optional() }),
  head: () => seo("Import New Data", "Upload DOC, DOCX, PDF, XLS, XLSX and CSV files, map fields and confirm CRM imports."),
  component: Page,
});
function Page() { const { session, client } = Route.useSearch(); return <NewImport sessionId={session} clientId={client} />; }
