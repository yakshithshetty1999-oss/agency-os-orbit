import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Trash2, Upload } from "lucide-react";
import { PageHeader, Panel, EmptyState, StatusBadge } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useDemo } from "@/lib/demo/store";
import { useSessionUser } from "@/components/agency-assistant/useAgencyAI";

type T = "crm_contacts" | "crm_leads" | "crm_activities";
function useRows<R>(table: T, order: string) {
  const { user, loading } = useSessionUser();
  const [rows, setRows] = useState<R[] | null>(null);
  useEffect(() => { if (user) supabase.from(table).select("*").order(order, { ascending: false }).then(({ data, error }) => { if (error) toast.error(error.message); setRows((data ?? []) as R[]); }); }, [user, table, order]);
  const remove = async (id: string) => { const { error } = await supabase.from(table).delete().eq("id", id); if (error) { toast.error(error.message); return; } setRows((l) => (l ?? []).filter((r) => (r as { id: string }).id !== id)); toast.success("Deleted"); };
  return { user, loading, rows, remove };
}
const Src = ({ s }: { s: string | null }) => s ? <Link to="/imports/history/$sessionId" params={{ sessionId: s }} className="text-xs text-primary underline">Import {s.slice(0, 8)}</Link> : <span className="text-xs text-muted-foreground">Manual</span>;
const ImportBtn = <Button asChild><Link to="/imports/new"><Upload />Import data</Link></Button>;
const SignIn = <EmptyState title="Sign in to see this list" hint="CRM entries are stored privately in your account." action={<Button asChild size="sm"><Link to="/brand/login">Sign in</Link></Button>} />;
const match = (q: string, ...v: (string | null | undefined)[]) => !q || v.some((x) => x?.toLowerCase().includes(q.toLowerCase()));

type Contact = { id: string; name: string; email: string | null; phone: string | null; role: string | null; company: string | null; client_id: string | null; source_session_id: string | null };
export function ContactsPage() {
  const { user, loading, rows, remove } = useRows<Contact>("crm_contacts", "created_at");
  const demo = useDemo(); const [q, setQ] = useState("");
  const clientContacts = demo.clients.flatMap((c) => c.contacts.map((k, i) => ({ id: `${c.id}-${i}`, ...k, company: c.name, clientId: c.id })));
  return (<>
    <PageHeader title="Contacts" description="People at your clients and prospects — imported or from client profiles." demo={false} actions={ImportBtn} />
    {!loading && !user ? SignIn : <>
      <Input placeholder="Search contacts" value={q} onChange={(e) => setQ(e.target.value)} className="mb-3 max-w-xs" aria-label="Search contacts" />
      <Panel title={`Saved contacts (${rows?.length ?? 0})`} bodyClass="p-0">{rows?.length === 0 ? <div className="p-4"><EmptyState title="No saved contacts yet" hint="Import a contact list or client database." /></div> :
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="border-b text-left text-xs text-muted-foreground"><tr><th className="p-3">Name</th><th>Role</th><th>Company</th><th>Email</th><th>Phone</th><th>Source</th><th /></tr></thead><tbody>
          {(rows ?? []).filter((r) => match(q, r.name, r.email, r.company, r.phone)).map((r) => <tr key={r.id} className="border-b last:border-0"><td className="p-3 font-medium">{r.name}</td><td>{r.role}</td><td>{r.client_id ? <Link to="/clients/$clientId" params={{ clientId: r.client_id }} className="underline">{r.company ?? demo.clients.find((c) => c.id === r.client_id)?.name}</Link> : r.company}</td><td>{r.email}</td><td>{r.phone}</td><td><Src s={r.source_session_id} /></td><td className="pr-2"><Button size="icon" variant="ghost" aria-label={`Delete ${r.name}`} onClick={() => void remove(r.id)}><Trash2 /></Button></td></tr>)}</tbody></table></div>}
      </Panel>
      <Panel title={`From client profiles (${clientContacts.length}) · demo data`} className="mt-4" bodyClass="p-0"><div className="overflow-x-auto"><table className="w-full text-sm"><tbody>
        {clientContacts.filter((r) => match(q, r.name, r.email, r.company)).map((r) => <tr key={r.id} className="border-b last:border-0"><td className="p-3 font-medium">{r.name}</td><td>{r.role}</td><td><Link to="/clients/$clientId" params={{ clientId: r.clientId }} className="underline">{r.company}</Link></td><td>{r.email}</td><td>{r.phone}</td></tr>)}</tbody></table></div></Panel>
    </>}
  </>);
}

type Lead = { id: string; name: string; company: string | null; email: string | null; phone: string | null; source: string | null; status: string; follow_up: string | null; source_session_id: string | null };
export function LeadsPage() {
  const { user, loading, rows, remove } = useRows<Lead>("crm_leads", "created_at"); const [q, setQ] = useState("");
  const setStatus = async (id: string, status: string) => { const { error } = await supabase.from("crm_leads").update({ status, updated_at: new Date().toISOString() }).eq("id", id); if (error) toast.error(error.message); else toast.success("Status updated"); };
  return (<>
    <PageHeader title="Leads" description="Prospective clients with their source, status and follow-up dates." demo={false} actions={ImportBtn} />
    {!loading && !user ? SignIn : <>
      <Input placeholder="Search leads" value={q} onChange={(e) => setQ(e.target.value)} className="mb-3 max-w-xs" aria-label="Search leads" />
      <Panel title={`${rows?.length ?? 0} leads`} bodyClass="p-0">{rows?.length === 0 ? <div className="p-4"><EmptyState title="No leads yet" hint="Import a leads spreadsheet to get started." /></div> :
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="border-b text-left text-xs text-muted-foreground"><tr><th className="p-3">Lead</th><th>Company</th><th>Email</th><th>Phone</th><th>Lead source</th><th>Status</th><th>Follow-up</th><th>Source</th><th /></tr></thead><tbody>
          {(rows ?? []).filter((r) => match(q, r.name, r.company, r.email, r.source)).map((r) => <tr key={r.id} className="border-b last:border-0"><td className="p-3 font-medium">{r.name}</td><td>{r.company}</td><td>{r.email}</td><td>{r.phone}</td><td className="text-xs">{r.source}</td>
            <td><select aria-label={`Status of ${r.name}`} defaultValue={r.status} onChange={(e) => void setStatus(r.id, e.target.value)} className="h-7 rounded border bg-background px-1 text-xs">{Array.from(new Set([r.status, "New", "Contacted", "Qualified", "Proposal", "Won", "Lost"])).map((s) => <option key={s}>{s}</option>)}</select></td>
            <td className="text-xs">{r.follow_up ?? "—"}</td><td><Src s={r.source_session_id} /></td><td className="pr-2"><Button size="icon" variant="ghost" aria-label={`Delete ${r.name}`} onClick={() => void remove(r.id)}><Trash2 /></Button></td></tr>)}</tbody></table></div>}
      </Panel></>}
  </>);
}

type Act = { id: string; kind: string; summary: string; occurred_on: string | null; company: string | null; client_id: string | null; source_session_id: string | null };
export function ActivitiesPage() {
  const { user, loading, rows, remove } = useRows<Act>("crm_activities", "occurred_on"); const demo = useDemo(); const [q, setQ] = useState("");
  return (<>
    <PageHeader title="Activities" description="Historical interactions, meeting notes and follow-ups, dated by when they actually happened." demo={false} actions={ImportBtn} />
    {!loading && !user ? SignIn : <>
      <Input placeholder="Search activities" value={q} onChange={(e) => setQ(e.target.value)} className="mb-3 max-w-xs" aria-label="Search activities" />
      <Panel title={`${rows?.length ?? 0} activities`} bodyClass="p-0">{rows?.length === 0 ? <div className="p-4"><EmptyState title="No activities yet" hint="Import meeting notes, call logs or follow-up history." /></div> :
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="border-b text-left text-xs text-muted-foreground"><tr><th className="p-3">Date</th><th>Type</th><th>Client</th><th>Activity</th><th>Source</th><th /></tr></thead><tbody>
          {(rows ?? []).filter((r) => match(q, r.summary, r.company, r.kind)).map((r) => <tr key={r.id} className="border-b last:border-0"><td className="p-3 text-xs whitespace-nowrap">{r.occurred_on ?? "Undated"}</td><td><StatusBadge status={r.kind} /></td><td className="text-xs">{r.client_id ? <Link to="/clients/$clientId" params={{ clientId: r.client_id }} className="underline">{demo.clients.find((c) => c.id === r.client_id)?.name ?? r.company}</Link> : r.company}</td><td className="max-w-md">{r.summary}</td><td><Src s={r.source_session_id} /></td><td className="pr-2"><Button size="icon" variant="ghost" aria-label="Delete activity" onClick={() => void remove(r.id)}><Trash2 /></Button></td></tr>)}</tbody></table></div>}
      </Panel></>}
  </>);
}
