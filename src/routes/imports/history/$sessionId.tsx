import { createFileRoute } from "@tanstack/react-router";
import { ImportSessionDetail } from "@/components/imports/ImportPages";
import { seo } from "@/lib/seo";
export const Route = createFileRoute("/imports/history/$sessionId")({ head: () => seo("Import details", "Files, mappings, created records and errors for one import session."), component: Page });
function Page() { const { sessionId } = Route.useParams(); return <ImportSessionDetail sessionId={sessionId} />; }
