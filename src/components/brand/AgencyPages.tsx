import { useState } from "react";
import { useSessionState } from "@/hooks/useSessionState";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Mail,
  Plus,
  ShieldCheck,
  Unplug,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Heading,
  Block,
  Modal,
  FormField,
  NativeSelect,
  BrandGuard,
  StatusBadge,
  EmptyState,
  DataTable,
} from "./ui";
import { useBrand } from "./useBrand";
import { demoBrandApi } from "@/lib/brand/store";
import { can, type Agency } from "@/lib/brand/model";
import { inr, fmtDate, fmtRoas, roas } from "@/lib/format";
import { totals } from "@/lib/brand/analytics";
export function AgenciesPage() {
  const b = useBrand(),
    w = b.workspace;
  const [tab, setTab] = useSessionState("tab", "Connected"),
    [q, setQ] = useState(""),
    [open, setOpen] = useState(false),
    [confirm, setConfirm] = useState<Agency | null>(null);
  const [servicesOpen, setServicesOpen] = useState(false);
  const admin = can(b.role, "admin");
  const list = w.agencies.filter(
    (a) =>
      (tab === "Connected"
        ? a.status === "Connected"
        : tab === "Invitations"
          ? a.status.includes("Invitation")
          : a.status === "Disconnected" || a.status === "Rejected") &&
      a.name.toLowerCase().includes(q.toLowerCase()),
  );
  function change(id: string, status: string) {
    if (!admin) return;
    b.update(
      (w) => ({
        ...w,
        agencies: w.agencies.map((a) =>
          a.id === id
            ? { ...a, status, grants: status === "Connected" ? ["Deliverables", "Messages"] : [] }
            : a,
        ),
      }),
      `Agency relationship ${status.toLowerCase()}`,
    );
    toast.success("Demo agency relationship updated");
  }
  return (
    <BrandGuard permission="collaboration">
      <Heading
        eyebrow="Agency management"
        title="Connected agencies"
        description="Your partners. Your workspace. Your data."
        actions={
          <Button size="sm" disabled={!admin} onClick={() => setOpen(true)}>
            <Plus />
            Connect an agency
          </Button>
        }
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        {[
          ["Connected agencies", w.agencies.filter((a) => a.status === "Connected").length],
          ["Pending invitations", w.agencies.filter((a) => a.status.includes("Invitation")).length],
          [
            "Active services",
            new Set(w.agencies.filter((a) => a.status === "Connected").flatMap((a) => a.services))
              .size,
          ],
        ].map(([l, v]) => (
          <Button key={l} variant="ghost" className="h-auto flex-col items-start rounded-lg border bg-card p-4 text-left" onClick={() => { setQ(""); if (l === "Active services") setServicesOpen(true); else setTab(l === "Pending invitations" ? "Invitations" : "Connected"); }}>
            <p className="text-xs text-muted-foreground">{l}</p>
            <p className="mt-2 text-2xl font-semibold">{v}</p>
          </Button>
        ))}
      </div>
      <div className="mb-5 flex flex-wrap justify-between gap-3">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            {["Connected", "Invitations", "Previous"].map((t) => (
              <TabsTrigger key={t} value={t}>
                {t}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search agencies…"
          aria-label="Search agencies"
          className="max-w-xs"
        />
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((a) => (
          <article key={a.id} className="rounded-lg border bg-card p-5">
            <div className="flex items-start justify-between gap-2">
              <span className="flex size-11 items-center justify-center rounded-md bg-secondary text-lg font-semibold">
                {a.name
                  .split(" ")
                  .map((s) => s[0])
                  .join("")
                  .slice(0, 2)}
              </span>
              <StatusBadge status={a.status} />
            </div>
            <h2 className="mt-4 text-base font-semibold"><Link to="/brand/agencies/$agencyId" params={{ agencyId: a.id }} className="hover:text-primary">{a.name}</Link></h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {a.contact} · {a.email}
            </p>
            <div className="my-4 flex flex-wrap gap-1.5">
              {a.services.map((s) => (
                <span key={s} className="rounded border bg-muted/40 px-2 py-1 text-[10px]">
                  {s}
                </span>
              ))}
            </div>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Account manager</dt>
                <dd>{a.manager}</dd>
              </div>
              {can(b.role, "finance") && (
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Monthly retainer</dt>
                  <dd>{inr(a.retainer)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Contract</dt>
                <dd>{a.start ? `${fmtDate(a.start)} – ${fmtDate(a.end)}` : "Pending"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Last activity</dt>
                <dd>{fmtDate(a.lastActivity)}</dd>
              </div>
            </dl>
            <div className="mt-5 flex flex-wrap gap-2 border-t pt-4">
              {a.status === "Invitation received" ? (
                <>
                  <Button size="sm" disabled={!admin} onClick={() => change(a.id, "Connected")}>
                    <Check />
                    Accept
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!admin}
                    onClick={() => change(a.id, "Rejected")}
                  >
                    Reject
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/brand/agencies/$agencyId" params={{ agencyId: a.id }}>
                      View agency
                      <ArrowRight />
                    </Link>
                  </Button>
                  {a.status === "Connected" && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="ml-auto size-8"
                      aria-label={`Disconnect ${a.name}`}
                      disabled={!admin}
                      onClick={() => setConfirm(a)}
                    >
                      <Unplug />
                    </Button>
                  )}
                </>
              )}
            </div>
          </article>
        ))}
      </div>
      {!list.length && (
        <EmptyState title="No agencies found" hint="Try another search or add a connection." />
      )}
      <Modal
        open={open}
        onOpenChange={setOpen}
        title="Connect an agency"
        description="Save a demo invitation. No email will be sent."
      >
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            try {
              await demoBrandApi.connectAgency(w.id, {
                name: String(f.get("name")),
                email: String(f.get("email")),
                services: String(f.get("services"))
                  .split(",")
                  .map((s) => s.trim()),
              });
              setOpen(false);
              toast.success("Demo invitation saved — no email sent");
            } catch (error) {
              toast.error(error instanceof Error ? error.message : "Invitation failed");
            }
          }}
        >
          <FormField label="Agency name">
            <Input name="name" required />
          </FormField>
          <FormField label="Agency email">
            <Input name="email" type="email" required />
          </FormField>
          <FormField label="Services (comma separated)">
            <Input name="services" required placeholder="Meta Ads, Creative" />
          </FormField>
          <Button type="submit">Save demo invitation</Button>
        </form>
      </Modal>
      <Modal open={servicesOpen} onOpenChange={setServicesOpen} title="Active services">
        {w.agencies.filter((a) => a.status === "Connected").map((a) => <div key={a.id}><Link to="/brand/agencies/$agencyId" params={{ agencyId: a.id }} className="font-medium hover:text-primary">{a.name}</Link><p className="mt-1 text-sm text-muted-foreground">{a.services.join(" · ")}</p></div>)}
      </Modal>
      <Modal
        open={!!confirm}
        onOpenChange={() => setConfirm(null)}
        title="Disconnect agency?"
        description="Access grants will be removed; your brand data and relationship history stay in the workspace."
      >
        <Button
          variant="destructive"
          onClick={() => {
            if (confirm) change(confirm.id, "Disconnected");
            setConfirm(null);
          }}
        >
          Confirm disconnection
        </Button>
      </Modal>
    </BrandGuard>
  );
}
export function AgencyDetail({ agencyId }: { agencyId: string }) {
  const navigate = useNavigate();
  const b = useBrand(),
    w = b.workspace,
    a = w.agencies.find((a) => a.id === agencyId);
  if (!a)
    return (
      <EmptyState
        title="Agency not found"
        hint="This agency is not part of your selected workspace."
      />
    );
  const campaigns = w.campaigns.filter((c) => c.agencyId === a.id),
    t = totals(campaigns);
  return (
    <BrandGuard permission="collaboration">
      <Button variant="ghost" size="sm" className="mb-4" asChild>
        <Link to="/brand/agencies">
          <ArrowLeft />
          All agencies
        </Link>
      </Button>
      <Heading
        title={a.name}
        description={`${a.contact} · ${a.email}`}
        actions={<StatusBadge status={a.status} />}
      />
      <Tabs defaultValue="Overview">
        <TabsList className="mb-5 h-auto flex-wrap">
          {[
            "Overview",
            "Performance",
            "Deliverables",
            "Reports",
            "Approvals",
            "Communication",
            "Contract",
            "Permissions",
          ].map((t) => (
            <TabsTrigger key={t} value={t}>
              {t}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="Overview">
          <div className="grid gap-5 md:grid-cols-2">
            <Block title="Agency overview">
              <dl className="space-y-3 text-sm">
                <p>Services: {a.services.join(", ")}</p>
                <p>Account manager: {a.manager}</p>
                <p>Last activity: {fmtDate(a.lastActivity)}</p>
                <p>Engagement: {a.status === "Connected" ? "Active" : a.status}</p>
              </dl>
            </Block>
            <Block title="Assigned team">
              {a.team.map((m) => (
                <p key={m} className="border-b py-3 text-sm last:border-0">
                  {m}
                </p>
              ))}
            </Block>
            <Block title="Active projects">
              {w.deliverables
                .filter((d) => d.agencyId === a.id && d.status !== "Completed")
                .map((d) => (
                  <Link key={d.id} to="/brand/deliverables" search={{ record: d.id, agency: a.id }} className="flex justify-between gap-2 border-b py-2 text-xs hover:text-primary">
                    <span>{d.title}</span>
                    <StatusBadge status={d.status} />
                  </Link>
                ))}
            </Block>
          </div>
        </TabsContent>
        <TabsContent value="Performance">
          <BrandGuard permission="marketing">
            <Block title="Agency campaign performance">
              <div className="mb-4 flex flex-wrap gap-6 text-sm">
                <span>Spend {inr(t.spend)}</span>
                <span>Revenue {inr(t.revenue)}</span>
                <span>ROAS {fmtRoas(roas(t.revenue, t.spend))}</span>
              </div>
              {campaigns.map((c) => (
                <Link key={c.id} to="/brand/marketing/campaigns" search={{ record: c.id, agency: a.id }} className="block border-b py-3 text-sm hover:text-primary">
                  {c.name} · {fmtRoas(roas(c.revenue, c.spend))}
                </Link>
              ))}
              {!campaigns.length && (
                <EmptyState
                  title="No campaign results"
                  hint="This agency has no shared campaign attribution."
                />
              )}
            </Block>
          </BrandGuard>
        </TabsContent>
        {(["Deliverables", "Reports", "Approvals"] as const).map((tab) => (
          <TabsContent key={tab} value={tab}>
            <DataTable
              rows={w[tab.toLowerCase() as "deliverables" | "reports" | "approvals"].filter(
                (r) => r.agencyId === a.id,
              )}
              columns={[
                { key: "title", label: tab, value: (r) => r.title },
                {
                  key: "status",
                  label: "Status",
                  value: (r) => r.status,
                  render: (r) => <StatusBadge status={r.status} />,
                },
                { key: "date", label: "Date", value: (r) => r.date },
              ]}
              onOpen={(r) => void navigate({ to: tab === "Reports" ? "/brand/marketing/reports" : tab === "Approvals" ? "/brand/approvals" : "/brand/deliverables", search: { record: r.id, agency: a.id, category: tab === "Approvals" ? "All approvals" : "" } })}
            />
            <Button variant="link" className="mt-3" asChild>
              <Link
                to={
                  tab === "Reports"
                    ? "/brand/marketing/reports"
                    : tab === "Approvals"
                      ? "/brand/approvals"
                      : "/brand/deliverables"
                }
                search={{ agency: a.id }}
              >
                Open {tab.toLowerCase()}
                <ArrowRight />
              </Link>
            </Button>
          </TabsContent>
        ))}
        <TabsContent value="Communication">
          <Block title="Agency conversation">
            {w.messages
              .filter((m) => m.agencyId === a.id)
              .map((m) => (
                <div key={m.id} className="border-b py-3">
                  <p className="text-xs font-semibold">
                    {m.author} · {fmtDate(m.at)}
                  </p>
                  <p className="mt-1 text-sm">{m.text}</p>
                </div>
              ))}
            <Button variant="link" className="mt-3" asChild>
              <Link to="/brand/communication/messages" search={{ agency: a.id }}>
                Open messages
                <ArrowRight />
              </Link>
            </Button>
          </Block>
        </TabsContent>
        <TabsContent value="Contract">
          <Block title="Contract & payment information">
            <p className="text-sm">
              {a.start ? `${fmtDate(a.start)} – ${fmtDate(a.end)}` : "Contract not yet agreed"}
            </p>
            {can(b.role, "finance") ? (
              <>
                <p className="mt-4 text-sm">Monthly retainer: {inr(a.retainer)}</p>
                {w.invoices
                  .filter((i) => i.agencyId === a.id)
                  .map((i) => (
                    <Link key={i.id} to="/brand/business/invoices" search={{ record: i.id, agency: a.id }} className="mt-3 block text-xs hover:text-primary">
                      {i.title} · {inr(i.amount)} · {i.status}
                    </Link>
                  ))}
              </>
            ) : (
              <p className="mt-4 text-xs text-muted-foreground">
                Payment information requires finance access.
              </p>
            )}
          </Block>
        </TabsContent>
        <TabsContent value="Permissions">
          <Block
            title="Explicit sharing grants"
            subtitle="Only this agency's own assigned records are shared. Finance and other-agency records are never included."
          >
            <div className="space-y-4">
              {["Campaigns", "Reports", "Deliverables", "Messages"].map((grant) => (
                <label key={grant} className="flex items-center justify-between text-sm">
                  {grant}
                  <Checkbox
                    checked={a.grants.includes(grant)}
                    disabled={!can(b.role, "admin") || a.status !== "Connected"}
                    onCheckedChange={(checked) =>
                      b.update(
                        (w) => ({
                          ...w,
                          agencies: w.agencies.map((x) =>
                            x.id === a.id
                              ? {
                                  ...x,
                                  grants: checked
                                    ? [...x.grants, grant]
                                    : x.grants.filter((g) => g !== grant),
                                }
                              : x,
                          ),
                        }),
                        `${a.name}: ${grant} sharing ${checked ? "enabled" : "revoked"}`,
                      )
                    }
                  />
                </label>
              ))}
            </div>
          </Block>
        </TabsContent>
      </Tabs>
    </BrandGuard>
  );
}
