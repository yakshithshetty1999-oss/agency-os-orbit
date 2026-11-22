import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Check,
  CreditCard,
  Lock,
  Plus,
  Save,
  ShieldCheck,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Heading,
  Block,
  Modal,
  FormField,
  NativeSelect,
  BrandGuard,
  StatusBadge,
  DataTable,
} from "./ui";
import { useBrand } from "./useBrand";
import { useBrandAccount } from "./account";
import { BRAND_ROLES, can, type BrandRole, type BrandProfile } from "@/lib/brand/model";
import { brandId } from "@/lib/brand/store";
import { plans, integrations } from "@/lib/brand/data";
import { inr } from "@/lib/format";
import { supabase } from "@/integrations/supabase/client";
export function ProfileFields({
  profile,
  logo,
  setLogo,
}: {
  profile: BrandProfile;
  logo: string;
  setLogo: (v: string) => void;
}) {
  return (
    <>
      <div className="flex items-center gap-4">
        <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-secondary">
          {logo ? (
            <img src={logo} alt="Brand logo" className="size-full object-contain" />
          ) : (
            <span className="text-lg font-semibold">
              {profile.name
                .split(" ")
                .map((s) => s[0])
                .join("")
                .slice(0, 2)}
            </span>
          )}
        </div>
        <FormField label="Brand logo (PNG or JPEG, up to 2 MB)">
          <Input
            type="file"
            accept="image/png,image/jpeg"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (!["image/png", "image/jpeg"].includes(f.type) || f.size > 2 * 1024 * 1024) {
                toast.error("Choose a PNG or JPEG under 2 MB");
                e.target.value = "";
                return;
              }
              const reader = new FileReader();
              reader.onload = () => {
                if (typeof reader.result === "string") setLogo(reader.result);
              };
              reader.readAsDataURL(f);
            }}
          />
        </FormField>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {[
          ["Company / brand name", "name"],
          ["Website", "website"],
          ["Industry", "industry"],
          ["Company email", "email"],
          ["Contact person", "contact"],
          ["Phone number", "phone"],
        ].map(([label, key]) => (
          <FormField key={key} label={label ?? ""}>
            <Input
              name={key}
              type={key === "email" ? "email" : key === "phone" ? "tel" : "text"}
              required
              defaultValue={
                profile[key as "name" | "website" | "industry" | "email" | "contact" | "phone"]
              }
              maxLength={160}
            />
          </FormField>
        ))}
        <FormField label="Company size">
          <select
            name="size"
            className="h-9 rounded-md border bg-card px-2 text-sm"
            defaultValue={profile.size}
          >
            {["1–10", "11–50", "51–200", "201–500", "500+"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </FormField>
        <FormField label="Country">
          <Input name="country" required defaultValue={profile.country} />
        </FormField>
        <FormField label="Currency">
          <select
            name="currency"
            className="h-9 rounded-md border bg-card px-2 text-sm"
            defaultValue={profile.currency}
          >
            <option>INR</option>
            <option disabled>Other currencies — live workspace required</option>
          </select>
        </FormField>
        <FormField label="Time zone">
          <select
            name="timezone"
            className="h-9 rounded-md border bg-card px-2 text-sm"
            defaultValue={profile.timezone}
          >
            {["Asia/Kolkata", "Europe/London", "America/New_York", "Asia/Dubai"].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </FormField>
      </div>
    </>
  );
}
export function readProfile(f: FormData, base: BrandProfile, logo: string): BrandProfile {
  return {
    ...base,
    name: String(f.get("name")),
    website: String(f.get("website")),
    industry: String(f.get("industry")),
    email: String(f.get("email")),
    contact: String(f.get("contact")),
    phone: String(f.get("phone")),
    size: String(f.get("size")),
    country: String(f.get("country")),
    currency: String(f.get("currency")),
    timezone: String(f.get("timezone")),
    logo,
  };
}
export function ProfilePage() {
  const b = useBrand(),
    a = useBrandAccount();
  const [logo, setLogo] = useState(b.workspace.profile.logo),
    [password, setPassword] = useState(false),
    [saving, setSaving] = useState(false);
  const admin = can(b.role, "admin");
  return (
    <>
      <Heading
        title="Brand profile"
        description="Your workspace identity, personal profile and notification preferences."
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="border-y bg-card p-5">
          <h2 className="mb-5 text-sm font-semibold">Brand & workspace settings</h2>
          <form
            className="space-y-5"
            key={b.workspace.id}
            onSubmit={(e) => {
              e.preventDefault();
              if (!admin) return;
              const profile = readProfile(new FormData(e.currentTarget), b.workspace.profile, logo);
              b.update((w) => ({ ...w, profile }), "Brand workspace profile updated");
              toast.success("Demo workspace profile saved");
            }}
          >
            <fieldset disabled={!admin} className="space-y-5">
              <ProfileFields profile={b.workspace.profile} logo={logo} setLogo={setLogo} />
              <Button type="submit">
                <Save />
                Save demo workspace
              </Button>
            </fieldset>
          </form>
        </section>
        <div className="space-y-6">
          <section className="border-y bg-card p-5">
            <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold">
              <UserRound className="size-4" />
              Personal account · Lovable Cloud
            </h2>
            {a.user ? (
              <form
                className="space-y-4"
                key={a.user.id + String(a.profile?.display_name)}
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!a.user) return;
                  setSaving(true);
                  const f = new FormData(e.currentTarget);
                  const result = await supabase
                    .from("profiles")
                    .update({
                      display_name: String(f.get("display_name")),
                      avatar_url: String(f.get("avatar_url")),
                    })
                    .eq("id", a.user.id);
                  setSaving(false);
                  if (result.error) {
                    toast.error(result.error.message);
                    return;
                  }
                  await a.refresh();
                  toast.success("Personal profile saved in Lovable Cloud");
                }}
              >
                <FormField label="Display name">
                  <Input
                    name="display_name"
                    required
                    defaultValue={a.profile?.display_name ?? ""}
                  />
                </FormField>
                <FormField label="Avatar URL (HTTPS)">
                  <Input
                    name="avatar_url"
                    type="url"
                    pattern="https://.*"
                    defaultValue={a.profile?.avatar_url ?? ""}
                  />
                </FormField>
                <p className="text-xs text-muted-foreground">{a.user.email}</p>
                <Button size="sm" type="submit" disabled={saving}>
                  {saving ? "Saving…" : "Save personal profile"}
                </Button>
                <Button variant="outline" size="sm" type="button" onClick={() => setPassword(true)}>
                  <Lock />
                  Change password
                </Button>
              </form>
            ) : (
              <>
                <p className="text-sm text-muted-foreground">
                  Sign in to save your personal display name, avatar and preferences.
                </p>
                <Button size="sm" className="mt-4" asChild>
                  <Link to="/brand/login">Sign in</Link>
                </Button>
              </>
            )}
          </section>
          <section className="border-y bg-card p-5">
            <h2 className="mb-4 text-sm font-semibold">In-app notification preferences</h2>
            <div className="space-y-4">
              {Object.entries(b.workspace.profile.preferences).map(([key, value]) => (
                <label key={key} className="flex items-center justify-between gap-3 text-xs">
                  {key}
                  <Switch
                    checked={value}
                    onCheckedChange={(value) => {
                      b.update((w) => ({
                        ...w,
                        profile: {
                          ...w.profile,
                          preferences: { ...w.profile.preferences, [key]: value },
                        },
                      }));
                    }}
                  />
                </label>
              ))}
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Email, push and WhatsApp require authorised services.
            </p>
            {a.user && (
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={async () => {
                  if (!a.user) return;
                  const result = await supabase
                    .from("profiles")
                    .update({ preferences: b.workspace.profile.preferences })
                    .eq("id", a.user.id);
                  if (result.error) toast.error(result.error.message);
                  else {
                    await a.refresh();
                    toast.success("Personal preferences saved in Lovable Cloud");
                  }
                }}
              >
                Save as personal preferences
              </Button>
            )}
          </section>
          <section className="border-y bg-card p-5">
            <h2 className="mb-3 text-sm font-semibold">Security</h2>
            <p className="text-xs text-muted-foreground">
              Personal profiles are private to their account. Demo workspace roles are previews, not
              enforced account permissions.
            </p>
            <Button variant="outline" size="sm" className="mt-3" disabled>
              MFA / SSO · enterprise setup required
            </Button>
          </section>
        </div>
      </div>
      <Modal open={password} onOpenChange={setPassword} title="Change your password">
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            if (f.get("password") !== f.get("confirm")) {
              toast.error("New passwords do not match");
              return;
            }
            const { error } = await supabase.auth.updateUser({
              password: String(f.get("password")),
              current_password: String(f.get("current")),
            });
            if (error) toast.error(error.message);
            else {
              setPassword(false);
              toast.success("Password updated");
            }
          }}
        >
          <FormField label="Current password">
            <Input type="password" name="current" autoComplete="current-password" required />
          </FormField>
          <FormField label="New password">
            <Input
              type="password"
              name="password"
              minLength={8}
              autoComplete="new-password"
              required
            />
          </FormField>
          <FormField label="Confirm new password">
            <Input
              type="password"
              name="confirm"
              minLength={8}
              autoComplete="new-password"
              required
            />
          </FormField>
          <Button type="submit">Update password</Button>
        </form>
      </Modal>
    </>
  );
}
export function TeamPage() {
  const b = useBrand(),
    w = b.workspace;
  const [open, setOpen] = useState(false),
    [remove, setRemove] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const selected = w.team.find((m) => m.id === selectedId);
  return (
    <BrandGuard permission="admin">
      <Heading
        title="Team & permissions"
        description="Internal brand members and their workspace access."
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus />
            Invite member
          </Button>
        }
      />
      <div className="mb-5 rounded-md border border-warning/40 bg-warning/10 px-4 py-3 text-xs">
        Demo team permissions only. Invitations are saved locally; no invitation email is sent or
        real access granted.
      </div>
      <DataTable
        rows={w.team}
        columns={[
          { key: "name", label: "Member", value: (m) => m.name },
          { key: "email", label: "Email", value: (m) => m.email },
          {
            key: "role",
            label: "Role",
            value: (m) => m.role,
            render: (m) =>
              m.role === "Brand Owner" ? (
                <span>Brand Owner</span>
              ) : (
                <NativeSelect
                  label={`Role for ${m.name}`}
                  value={m.role}
                  options={BRAND_ROLES.filter((r) => r !== "Brand Owner")}
                  onChange={(role) =>
                    b.update(
                      (w) => ({
                        ...w,
                        team: w.team.map((t) =>
                          t.id === m.id ? { ...t, role: role as BrandRole } : t,
                        ),
                      }),
                      `${m.name} role changed to ${role}`,
                    )
                  }
                />
              ),
          },
          {
            key: "status",
            label: "Status",
            value: (m) => m.status,
            render: (m) => (
              <div className="flex items-center gap-3">
                <StatusBadge status={m.status} />
                {m.role !== "Brand Owner" && (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove ${m.name}`}
                    onClick={() => setRemove(m.id)}
                  >
                    <X />
                  </Button>
                )}
              </div>
            ),
          },
        ]}
        onOpen={(m) => setSelectedId(m.id)}
      />
      <Modal open={!!selected} onOpenChange={(open) => { if (!open) setSelectedId(""); }} title={selected?.name ?? "Team member"} description="Brand workspace member · demo permissions">
        {selected && <><dl className="grid gap-4 sm:grid-cols-2"><div><dt className="text-xs text-muted-foreground">Email</dt><dd className="mt-1 break-all text-sm">{selected.email}</dd></div><div><dt className="text-xs text-muted-foreground">Role</dt><dd className="mt-1 text-sm">{selected.role}</dd></div><div><dt className="text-xs text-muted-foreground">Status</dt><dd className="mt-1 text-sm">{selected.status}</dd></div></dl><Button variant="outline" onClick={() => { b.setRole(selected.role); setSelectedId(""); toast("Previewing " + selected.role + " navigation; this does not change account security"); }}>Preview this role</Button></>}
      </Modal>
      <section className="mt-6 border-y bg-card p-5">
        <h2 className="mb-4 text-sm font-semibold">Role access matrix</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr>
                <th className="pb-3">Role</th>
                {["Marketing", "Collaboration", "Approvals", "Finance", "Administration"].map(
                  (x) => (
                    <th key={x} className="px-3 pb-3">
                      {x}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {BRAND_ROLES.map((r) => (
                <tr key={r} className="border-t">
                  <td className="py-3 font-medium">{r}</td>
                  {(["marketing", "collaboration", "approve", "finance", "admin"] as const).map(
                    (p) => (
                      <td key={p} className="px-3">
                        {can(r, p) ? (
                          <Check className="size-4 text-success" />
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <Modal
        open={open}
        onOpenChange={setOpen}
        title="Invite internal team member"
        description="Create a demo invitation; no real email or access is granted."
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget),
              email = String(f.get("email"));
            if (w.team.some((t) => t.email.toLowerCase() === email.toLowerCase())) {
              toast.error("This email is already on your team");
              return;
            }
            b.update(
              (w) => ({
                ...w,
                team: [
                  ...w.team,
                  {
                    id: brandId("member"),
                    name: String(f.get("name")),
                    email,
                    role: String(f.get("role")) as BrandRole,
                    status: "Invited (demo)",
                  },
                ],
              }),
              "Team invitation saved (demo)",
            );
            setOpen(false);
            toast.success("Demo invitation saved — no email sent");
          }}
        >
          <FormField label="Full name">
            <Input name="name" required />
          </FormField>
          <FormField label="Email">
            <Input name="email" type="email" required />
          </FormField>
          <FormField label="Role">
            <select name="role" className="h-9 rounded-md border bg-card px-2 text-sm">
              {BRAND_ROLES.filter((r) => r !== "Brand Owner").map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </FormField>
          <Button type="submit">Save demo invitation</Button>
        </form>
      </Modal>
      <Modal
        open={!!remove}
        onOpenChange={() => setRemove("")}
        title="Remove team member?"
        description="This removes the member from the local demo workspace."
      >
        <Button
          variant="destructive"
          onClick={() => {
            b.update(
              (w) => ({ ...w, team: w.team.filter((t) => t.id !== remove) }),
              "Demo team member removed",
            );
            setRemove("");
          }}
        >
          Confirm removal
        </Button>
      </Modal>
    </BrandGuard>
  );
}
export function IntegrationsPage() {
  const [q, setQ] = useState(""),
    [tab, setTab] = useState("All"),
    [selected, setSelected] = useState("");
  const integration = integrations.find((i) => i.id === selected);
  return (
    <BrandGuard permission="admin">
      <Heading
        title="Integrations"
        description="Authorised connections for marketing, commerce and collaboration."
      />
      <div className="mb-5 flex flex-wrap justify-between gap-3">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="h-auto flex-wrap">
            {[
              "All",
              "Advertising",
              "Analytics",
              "Commerce",
              "Communication",
              "Productivity",
              "Finance",
            ].map((t) => (
              <TabsTrigger key={t} value={t}>
                {t}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <Input
          className="max-w-xs"
          aria-label="Search integrations"
          placeholder="Search integrations…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {integrations
          .filter(
            (i) =>
              (tab === "All" || i.category === tab) &&
              i.name.toLowerCase().includes(q.toLowerCase()),
          )
          .map((i) => (
            <article key={i.id} className="rounded-lg border bg-card p-5">
              <div className="flex items-center justify-between">
                <span className="flex size-11 items-center justify-center rounded-md bg-secondary text-xl font-semibold">
                  {i.mark}
                </span>
                <StatusBadge status="Not connected" />
              </div>
              <h2 className="mt-4 font-semibold">{i.name}</h2>
              <p className="mt-2 min-h-10 text-xs leading-relaxed text-muted-foreground">
                {i.description}
              </p>
              <p className="mt-4 text-[10px] text-muted-foreground">
                Last sync: never · no authorised account
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => setSelected(i.id)}>
                  Connect
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setSelected(i.id)}>
                  Manage settings
                </Button>
                <Button size="sm" variant="ghost" disabled>
                  Disconnect
                </Button>
              </div>
            </article>
          ))}
      </div>
      <Modal
        open={!!integration}
        onOpenChange={() => setSelected("")}
        title={integration?.name ?? "Integration"}
        description="Provider authorisation is not configured. No connection has been made."
      >
        {integration && (
          <>
            <div className="space-y-3 text-sm">
              <p>Connection status: Not connected</p>
              <p>Last sync: Never</p>
              <p>{integration.selection}: None selected</p>
              <p className="text-muted-foreground">
                Official account authorisation and workspace-specific permissions are required
                before data can sync. Sample dashboards do not come from this service.
              </p>
            </div>
            <Button disabled>Authorise account · setup required</Button>
            <p className="text-xs text-muted-foreground">
              Connection states supported by the future adapter: Not Connected, Connected, Syncing,
              Sync Failed, Permission Required.
            </p>
          </>
        )}
      </Modal>
    </BrandGuard>
  );
}
export function SubscriptionPage() {
  const b = useBrand(),
    w = b.workspace;
  const [plan, setPlan] = useState(""),
    [cancel, setCancel] = useState(false);
  return (
    <BrandGuard permission="admin">
      <Heading
        title="Subscription"
        description="Plans, usage and billing preferences. Configurable demo pricing only."
      />
      <section className="mb-6 flex flex-wrap justify-between gap-5 border-y bg-card p-5">
        <div>
          <p className="text-xs text-muted-foreground">Current demo plan</p>
          <p className="mt-2 text-xl font-semibold">
            {plans.find((p) => p.id === w.plan)?.name ?? "Free"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {w.cancelled ? "Demo cancellation requested" : w.billingCycle} · No active billing
            service
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Usage</p>
          <p className="mt-2 text-sm">
            {w.team.length} members · {w.agencies.filter((a) => a.status === "Connected").length}{" "}
            agencies
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {w.chats.length} demo AI conversations · no enforced plan limits
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Next payment</p>
          <p className="mt-2 text-sm">Not scheduled</p>
          <p className="mt-1 text-xs text-muted-foreground">No payment method connected</p>
        </div>
        <NativeSelect
          label="Demo billing cycle"
          value={w.billingCycle}
          options={["Monthly", "Yearly"]}
          onChange={(billingCycle) =>
            b.update((w) => ({ ...w, billingCycle }), "Demo billing preference updated")
          }
        />
      </section>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {plans.map((p) => (
          <article
            key={p.id}
            className={`flex flex-col rounded-lg border bg-card p-5 ${w.plan === p.id ? "border-primary" : ""}`}
          >
            <p className="text-base font-semibold">{p.name}</p>
            <p className="mt-4 text-2xl font-semibold">
              {p.price === null ? "Custom" : inr(p.price)}
              <span className="text-xs font-normal text-muted-foreground">
                {p.price !== null ? " / month" : ""}
              </span>
            </p>
            <p className="mt-1 text-[10px] text-muted-foreground">Configurable pricing example</p>
            <ul className="my-6 flex-1 space-y-3">
              {p.features.map((f) => (
                <li key={f} className="flex gap-2 text-xs">
                  <Check className="size-3.5 shrink-0 text-success" />
                  {f}
                </li>
              ))}
            </ul>
            <Button
              variant={w.plan === p.id ? "secondary" : "outline"}
              disabled={w.plan === p.id}
              onClick={() => setPlan(p.id)}
            >
              {w.plan === p.id
                ? "Current plan"
                : p.id === "enterprise"
                  ? "Request enterprise setup"
                  : "Select demo plan"}
            </Button>
          </article>
        ))}
      </div>
      <section className="mt-6 border-y bg-card p-5">
        <h2 className="text-sm font-semibold">Billing history</h2>
        <p className="mt-3 text-sm text-muted-foreground">
          No subscription payments. Changing demo plans does not charge a card.
        </p>
        <Button
          variant="outline"
          size="sm"
          className="mt-4"
          disabled={w.cancelled || w.plan === "free"}
          onClick={() => setCancel(true)}
        >
          Cancel demo subscription
        </Button>
      </section>
      <Modal
        open={!!plan}
        onOpenChange={() => setPlan("")}
        title={plan === "enterprise" ? "Enterprise setup" : "Change demo plan?"}
        description={
          plan === "enterprise"
            ? "Custom integrations, API access and enterprise billing require a separate setup."
            : "This changes a local preview only. No money will be charged."
        }
      >
        {plan === "enterprise" ? (
          <p className="text-sm text-muted-foreground">
            Enterprise setup is not connected. Your current plan will remain unchanged.
          </p>
        ) : (
          <Button
            onClick={() => {
              b.update((w) => ({ ...w, plan, cancelled: false }), "Demo subscription plan changed");
              setPlan("");
              toast.success("Demo plan updated — no charge");
            }}
          >
            Confirm demo plan
          </Button>
        )}
      </Modal>
      <Modal
        open={cancel}
        onOpenChange={setCancel}
        title="Cancel demo subscription?"
        description="No actual billing is active. Your workspace data will remain."
      >
        <Button
          variant="destructive"
          onClick={() => {
            b.update((w) => ({ ...w, cancelled: true }), "Demo subscription cancellation recorded");
            setCancel(false);
            toast.success("Demo cancellation recorded");
          }}
        >
          Confirm cancellation
        </Button>
      </Modal>
    </BrandGuard>
  );
}
