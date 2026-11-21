import { useDemo } from "@/lib/demo/store";
// Scopes every brand-portal read to the signed-in brand. Never exposes costs, internal notes or other clients.
export function useBrand() {
  const s = useDemo();
  const id = s.brandClientId;
  const client = s.clients.find((c) => c.id === id) ?? s.clients[0]!;
  return {
    client,
    campaigns: s.campaigns.filter((c) => c.clientId === client.id),
    approvals: s.approvals.filter((a) => a.clientId === client.id),
    reports: s.reports.filter((r) => r.clientId === client.id && r.status === "Shared"),
    messages: s.messages.filter((m) => m.clientId === client.id && m.channel !== "Meeting note"),
    meetings: s.meetings.filter((m) => m.clientId === client.id),
    documents: s.documents.filter((d) => d.clientId === client.id && d.shared),
    invoices: s.invoices.filter((i) => i.clientId === client.id && i.status !== "Draft"),
    findings: s.findings.filter((f) => f.clientId === client.id),
    user: client.contacts[0]?.name ?? "Brand user",
  };
}
