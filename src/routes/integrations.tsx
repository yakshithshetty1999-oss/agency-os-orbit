import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Settings2 } from "lucide-react";
import { PageHeader, StatusBadge } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useDemo } from "@/lib/demo/store";
import type { Integration } from "@/lib/demo/data";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/integrations")({
  head: () => seo("Integrations", "Connect Meta Ads, Google Ads, GA4, Shopify, WhatsApp, Gmail, Google Calendar and Slack."),
  component: Integrations,
});

function Integrations() {
  const { integrations, update } = useDemo();
  const [cfg, setCfg] = useState<Integration | null>(null);
  const [connecting, setConnecting] = useState<string | null>(null);
  const set = (id: string, status: Integration["status"]) => update("integrations", (l) => l.map((i) => (i.id === id ? { ...i, status } : i)));
  const connect = (i: Integration) => { setConnecting(i.id); setTimeout(() => { set(i.id, "Connected (demo)"); setConnecting(null); toast.success(`${i.name} connected in demo mode`, { description: "No real authentication happened — sample data only." }); }, 900); };
  return (
    <>
      <PageHeader title="Integrations" description="Connection states here are simulated. Real OAuth connections would be configured when a backend is added." />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {integrations.map((i) => (
          <div key={i.id} className="flex flex-col rounded-lg border bg-card p-4">
            <div className="flex items-start justify-between"><span className="flex size-10 items-center justify-center rounded-lg border bg-secondary font-mono text-sm font-semibold">{i.mark}</span><StatusBadge status={i.status} /></div>
            <p className="mt-3 font-medium">{i.name}</p><p className="text-[11px] uppercase tracking-wider text-muted-foreground">{i.category}</p>
            <p className="mt-2 flex-1 text-xs text-muted-foreground">{i.description}</p>
            <div className="mt-4 flex gap-2">
              {i.status === "Not connected" ? <Button size="sm" className="flex-1" disabled={connecting === i.id} onClick={() => connect(i)}>{connecting === i.id ? "Connecting…" : "Connect"}</Button>
                : i.status === "Needs attention" ? <Button size="sm" className="flex-1" onClick={() => connect(i)}>Reconnect</Button>
                  : <Button size="sm" variant="outline" className="flex-1" onClick={() => { set(i.id, "Not connected"); toast(`${i.name} disconnected`); }}>Disconnect</Button>}
              <Button size="icon" variant="outline" className="size-8" aria-label={`Configure ${i.name}`} onClick={() => setCfg(i)}><Settings2 className="size-3.5" /></Button>
            </div>
          </div>
        ))}
      </div>
      <Dialog open={!!cfg} onOpenChange={(o) => !o && setCfg(null)}>
        <DialogContent><DialogHeader><DialogTitle>Configure {cfg?.name}</DialogTitle><DialogDescription>Demo settings — saved locally in your browser.</DialogDescription></DialogHeader>
          <div className="space-y-3">{["Sync daily at 6:00 AM IST", "Include paused campaigns", "Send sync errors to Slack", "Allow brand users to see this source"].map((o, k) => <div key={o} className="flex items-center justify-between rounded-md border px-3 py-2"><Label htmlFor={`o${k}`} className="text-sm font-normal">{o}</Label><Switch id={`o${k}`} defaultChecked={k < 2} /></div>)}</div>
          <DialogFooter><Button onClick={() => { toast.success("Configuration saved"); setCfg(null); }}>Save</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
