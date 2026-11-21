import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Check, Download } from "lucide-react";
import { PageHeader, Panel, Bar, StatusBadge, DemoBadge } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import { useDemo } from "@/lib/demo/store";
import { plans } from "@/lib/demo/data";
import { inr } from "@/lib/format";
import { cn } from "@/lib/utils";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/billing")({
  head: () => seo("Subscription & Billing", "Agency OS plans, usage limits, AI credits and billing history (demo pricing)."),
  component: Billing,
});

function Billing() {
  const s = useDemo();
  const cur = plans.find((p) => p.id === s.plan) ?? plans[1]!;
  const idx = plans.findIndex((p) => p.id === cur.id);
  const aiUsed = 1120;
  return (
    <>
      <PageHeader title="Subscription & Billing" description="Your Agency OS plan and usage. All prices below are demo pricing, billed monthly in INR + GST." />
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-1" title="Current plan" action={<DemoBadge label="DEMO PRICING" />}>
          <p className="text-2xl font-semibold">{cur.name}</p><p className="text-sm text-muted-foreground">{inr(cur.price)}/month · renews 1 Dec 2026</p>
          <div className="mt-4 space-y-3 text-xs">
            <div><div className="mb-1 flex justify-between"><span>Clients</span><span>{s.clients.length} / {cur.clients}</span></div><Bar value={(s.clients.length / cur.clients) * 100} /></div>
            <div><div className="mb-1 flex justify-between"><span>Team members</span><span>{s.employees.length} / {cur.team}</span></div><Bar value={(s.employees.length / cur.team) * 100} /></div>
            <div><div className="mb-1 flex justify-between"><span>AI credits (Nov)</span><span>{Math.min(aiUsed, cur.ai)} / {cur.ai}</span></div><Bar value={(aiUsed / cur.ai) * 100} /></div>
          </div>
        </Panel>
        <div className="grid gap-3 sm:grid-cols-3 lg:col-span-2">
          {plans.map((p, i) => (
            <div key={p.id} className={cn("flex flex-col rounded-lg border bg-card p-4", p.id === cur.id && "border-primary ring-1 ring-primary/30")}>
              <p className="font-medium">{p.name}</p><p className="mt-1 text-2xl font-semibold">{inr(p.price)}<span className="text-xs font-normal text-muted-foreground">/mo</span></p>
              <p className="text-xs text-muted-foreground">{p.clients} clients · {p.team} seats · {p.ai.toLocaleString("en-IN")} AI credits</p>
              <ul className="mt-3 flex-1 space-y-1.5 text-xs">{p.features.map((f) => <li key={f} className="flex gap-1.5"><Check className="size-3.5 shrink-0 text-primary" />{f}</li>)}</ul>
              <Button size="sm" className="mt-4" variant={p.id === cur.id ? "outline" : i > idx ? "default" : "outline"} disabled={p.id === cur.id}
                onClick={() => { if (s.clients.length > p.clients || s.employees.length > p.team) { toast.error(`You have more clients or team members than ${p.name} allows`); return; } s.update("plan", () => p.id); toast.success(`${i > idx ? "Upgraded" : "Downgraded"} to ${p.name} (demo — no charge)`); }}>
                {p.id === cur.id ? "Current plan" : i > idx ? "Upgrade" : "Downgrade"}</Button>
            </div>
          ))}
        </div>
      </div>
      <Panel className="mt-4" title="Billing history" bodyClass="p-0">
        {[["1 Nov 2026", "AOS-INV-1124", cur.price], ["1 Oct 2026", "AOS-INV-1031", 3999], ["1 Sep 2026", "AOS-INV-0930", 3999], ["1 Aug 2026", "AOS-INV-0831", 1499]].map(([d, n, a]) => (
          <div key={String(n)} className="flex items-center gap-3 border-b px-4 py-3 text-sm last:border-0"><span className="w-28 text-muted-foreground">{d}</span><span className="flex-1 font-mono text-xs">{n}</span><span className="tabular-nums">{inr(Math.round(Number(a) * 1.18))}</span><StatusBadge status="Paid" /><Button size="icon" variant="ghost" className="size-8" aria-label="Download invoice" onClick={() => toast("Demo invoice — download simulated")}><Download className="size-3.5" /></Button></div>
        ))}
      </Panel>
    </>
  );
}
