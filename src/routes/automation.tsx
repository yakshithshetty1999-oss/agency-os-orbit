import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Zap, Filter, Play, ArrowDown, History } from "lucide-react";
import { PageHeader, Panel, Kpi } from "@/components/app/ui-bits";
import { Field, Pick } from "@/components/app/forms";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useDemo, uid } from "@/lib/demo/store";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/automation")({
  head: () => seo("Automation", "Trigger-condition-action workflows for ROAS drops, reports, invoices, approvals and budgets."),
  component: Automation,
});
const TRIGGERS = ["ROAS falls below target", "Report is due", "Invoice becomes overdue", "Client approves creative", "Campaign reaches budget threshold", "New client added"];
const CONDS = ["7-day ROAS < client target for 2 days", "3 days before due date", "Status = Overdue", "Approval type = Creative", "Spend ≥ 90% of monthly budget", "Always"];
const ACTIONS = ["Create optimisation task for performance marketer", "Send report reminder to account manager", "Notify account manager and finance", "Move linked task to Completed", "Trigger alert in notification centre", "Create onboarding checklist"];

function Automation() {
  const s = useDemo();
  const [f, setF] = useState({ name: "", trigger: TRIGGERS[0]!, condition: CONDS[0]!, action: ACTIONS[0]! });
  const [err, setErr] = useState("");
  const Node = ({ icon: I, label, value, tone }: { icon: typeof Zap; label: string; value: string; tone: string }) => (
    <div className="rounded-lg border bg-background p-3"><p className={`flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider ${tone}`}><I className="size-3.5" />{label}</p><p className="mt-1 text-sm">{value}</p></div>
  );
  return (
    <>
      <PageHeader title="Automation" description="When something happens, check a condition, then act. Runs in the demo are simulated." />
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Active workflows" value={String(s.automations.filter((a) => a.active).length)} /><Kpi label="Total runs (30d)" value={String(s.automations.reduce((a, x) => a + x.runs, 0))} /><Kpi label="Hours saved (est.)" value={`${Math.round(s.automations.reduce((a, x) => a + x.runs, 0) * 0.4)}h`} /><Kpi label="Templates" value={String(TRIGGERS.length)} />
      </div>
      <div className="grid gap-4 xl:grid-cols-[1fr_380px]">
        <div className="space-y-3">
          {s.automations.map((a) => (
            <Panel key={a.id} title={a.name} description={`${a.runs} runs · last ${new Date(a.lastRun).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}`} action={<div className="flex items-center gap-2"><Button size="sm" variant="ghost" onClick={() => { s.update("automations", (l) => l.map((x) => (x.id === a.id ? { ...x, runs: x.runs + 1, lastRun: "2026-11-21T21:30" } : x))); toast.success(`Test run: “${a.action}” (simulated)`); }}><Play className="size-3.5" />Test</Button><Switch checked={a.active} aria-label="Active" onCheckedChange={(v) => { s.update("automations", (l) => l.map((x) => (x.id === a.id ? { ...x, active: v } : x))); toast(v ? "Workflow activated" : "Workflow paused"); }} /></div>}>
              <div className="grid items-center gap-2 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
                <Node icon={Zap} label="Trigger" value={a.trigger} tone="text-primary" /><ArrowDown className="mx-auto size-4 text-muted-foreground md:-rotate-90" />
                <Node icon={Filter} label="Condition" value={a.condition} tone="text-warning" /><ArrowDown className="mx-auto size-4 text-muted-foreground md:-rotate-90" />
                <Node icon={Play} label="Action" value={a.action} tone="text-info" />
              </div>
            </Panel>
          ))}
        </div>
        <div className="space-y-4">
          <Panel title="Workflow builder" description="Pick a template trigger, condition and action.">
            <div className="space-y-3">
              <Field label="Workflow name" htmlFor="wn" error={err}><Input id="wn" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. New client onboarding" /></Field>
              <Field label="1 · When (trigger)"><Pick value={f.trigger} onChange={(v) => setF({ ...f, trigger: v })} options={TRIGGERS} /></Field>
              <Field label="2 · If (condition)"><Pick value={f.condition} onChange={(v) => setF({ ...f, condition: v })} options={CONDS} /></Field>
              <Field label="3 · Then (action)"><Pick value={f.action} onChange={(v) => setF({ ...f, action: v })} options={ACTIONS} /></Field>
              <Button className="w-full" onClick={() => { if (f.name.trim().length < 3) { setErr("Name your workflow"); return; } s.update("automations", (l) => [...l, { id: uid("au"), ...f, active: true, runs: 0, lastRun: "2026-11-21T21:30" }]); toast.success("Workflow created and activated"); setF({ ...f, name: "" }); setErr(""); }}><Plus className="size-3.5" />Create workflow</Button>
            </div>
          </Panel>
          <Panel title={<span className="flex items-center gap-1.5"><History className="size-3.5" />Execution history</span>} bodyClass="p-0">
            {([["09:12", "ROAS guardrail", "Created task for Neha (Evolving Apes)"], ["08:40", "Budget threshold alert", "Alert: ROZ BFCM at 92%"], ["07:00", "Overdue invoice escalation", "Notified Arjun & Karthik — INV-2026-0142"], ["Yesterday", "Report due reminder", "Reminded Priya — ROZ monthly report"], ["10 Nov", "Creative approved → project", "Moved task to Completed"]] as const).map(([t, n, d]) => <div key={t + n} className="border-b px-4 py-2.5 text-xs last:border-0"><p><span className="font-medium">{n}</span> <span className="text-muted-foreground">· {t}</span></p><p className="text-muted-foreground">{d}</p></div>)}
          </Panel>
        </div>
      </div>
    </>
  );
}
