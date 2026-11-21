import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Upload, Hexagon } from "lucide-react";
import { PageHeader, Panel } from "@/components/app/ui-bits";
import { Field, Pick } from "@/components/app/forms";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useDemo } from "@/lib/demo/store";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/profile")({
  head: () => seo("Agency Profile & Settings", "Agency details, branding, currency, time zone, notifications and security settings."),
  component: Profile,
});

function Profile() {
  const { profile, update } = useDemo();
  const [f, setF] = useState(profile);
  const [err, setErr] = useState<Record<string, string>>({});
  const save = () => {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 2) e["name"] = "Agency name is required";
    if (!/^\S+@\S+\.\S+$/.test(f.email)) e["email"] = "Enter a valid email";
    setErr(e); if (Object.keys(e).length) return;
    update("profile", () => f); toast.success("Agency profile saved");
  };
  const t = (k: keyof typeof f, label: string, d: string) => <div className="flex items-center justify-between gap-4 rounded-md border px-3 py-2.5"><div><Label htmlFor={k} className="text-sm">{label}</Label><p className="text-xs text-muted-foreground">{d}</p></div><Switch id={k} checked={!!f[k]} onCheckedChange={(v) => setF({ ...f, [k]: v })} /></div>;
  const i = (k: keyof typeof f, label: string) => <Field label={label} htmlFor={k} {...(err[k] ? { error: err[k] } : {})}><Input id={k} value={String(f[k])} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field>;
  return (
    <>
      <PageHeader title="Agency Profile & Settings" description="How your agency appears to clients, plus regional, notification and security preferences." actions={<Button size="sm" onClick={save}>Save changes</Button>} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Agency details"><div className="grid gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-3 sm:col-span-2"><span className="flex size-14 items-center justify-center rounded-lg bg-foreground text-background"><Hexagon className="size-6" /></span><Button size="sm" variant="outline" onClick={() => toast("Logo upload is simulated in the demo")}><Upload className="size-3.5" />Upload logo</Button></div>
          {i("name", "Agency name")}{i("website", "Website")}{i("email", "Contact email")}{i("phone", "Phone")}
          <div className="sm:col-span-2">{i("address", "Business address")}</div>
        </div></Panel>
        <Panel title="Region & branding"><div className="grid gap-3 sm:grid-cols-2">
          <Field label="Currency"><Pick value={f.currency} onChange={(v) => setF({ ...f, currency: v })} options={["INR", "USD", "AED", "GBP"]} /></Field>
          <Field label="Time zone"><Pick value={f.timezone} onChange={(v) => setF({ ...f, timezone: v })} options={["Asia/Kolkata (IST)", "Asia/Dubai (GST)", "Europe/London (GMT)", "America/New_York (EST)"]} /></Field>
          <Field label="Portal brand colour"><Pick value={f.brandColor} onChange={(v) => setF({ ...f, brandColor: v })} options={["Teal", "Charcoal", "Indigo", "Amber"]} /></Field>
          <p className="self-end text-xs text-muted-foreground">Used in the Brand Portal header and shared reports.</p>
        </div></Panel>
        <Panel title="Notification preferences"><div className="space-y-2">{t("notifyEmail", "Email alerts", "Critical performance and payment alerts")}{t("notifyWhatsapp", "WhatsApp alerts", "Requires WhatsApp Business (not connected)")}{t("notifyDigest", "Daily digest", "8:00 AM summary of tasks and approvals")}</div></Panel>
        <Panel title="Security"><div className="space-y-2">{t("twoFactor", "Two-factor authentication", "Required for all agency users")}{t("sso", "Google Workspace SSO", "Sign in with your company Google account")}
          <Button size="sm" variant="outline" onClick={() => toast.success("All other sessions signed out (demo)")}>Sign out other sessions</Button></div></Panel>
      </div>
    </>
  );
}
