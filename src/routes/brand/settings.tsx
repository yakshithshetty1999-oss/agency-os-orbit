import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { PageHeader, Panel } from "@/components/app/ui-bits";
import { Field } from "@/components/app/forms";
import { useBrand } from "@/components/app/brand";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/brand/settings")({
  head: () => seo("Brand Settings", "Your portal profile and notification preferences."),
  component: BrandSettings,
});

function BrandSettings() {
  const b = useBrand();
  const p = b.client.contacts[0];
  return (
    <>
      <PageHeader title="Settings" description="Your profile and how we notify you." actions={<Button size="sm" onClick={() => toast.success("Preferences saved")}>Save</Button>} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Your profile"><div className="grid gap-3"><Field label="Name" htmlFor="bn"><Input id="bn" defaultValue={p?.name} /></Field><Field label="Email" htmlFor="be"><Input id="be" defaultValue={p?.email} /></Field><Field label="Brand" htmlFor="bb"><Input id="bb" value={b.client.name} disabled /></Field></div></Panel>
        <Panel title="Notifications"><div className="space-y-2">{["New approval requests", "Reports shared", "Meeting reminders", "Invoice issued"].map((n, i) => <div key={n} className="flex items-center justify-between rounded-md border px-3 py-2.5"><Label htmlFor={`bn${i}`} className="font-normal">{n}</Label><Switch id={`bn${i}`} defaultChecked /></div>)}</div></Panel>
      </div>
    </>
  );
}
