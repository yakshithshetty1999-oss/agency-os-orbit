import { useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Bell,
  CheckCheck,
  FileText,
  Mail,
  Paperclip,
  Send,
  Settings2,
  MessagesSquare,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar } from "@/components/app/ui-bits";
import { Heading, Block, BrandGuard, NativeSelect, EmptyState, StatusBadge, Modal } from "./ui";
import { useBrand } from "./useBrand";
import { brandId } from "@/lib/brand/store";
import { fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { readBrandDrilldownSearch } from "@/lib/brand/drilldown";
import { brandRoutePermission } from "@/lib/brand/nav";
import { can } from "@/lib/brand/model";
export function MessagesPage() {
  const b = useBrand(),
    w = b.workspace;
  const navigate = useNavigate({ from: "/brand/approvals" });
  const search = readBrandDrilldownSearch(useRouterState({ select: (s) => s.location.search }));
  const agencyId = search.agency;
  const setAgencyId = (agency: string) => void navigate({ to: ".", search: (previous) => ({ ...previous, agency }) });
  const [text, setText] = useState(""),
    [attachment, setAttachment] = useState(""),
    [q, setQ] = useState("");
  const agencies = w.agencies.filter(
    (a) => a.status === "Connected" && a.name.toLowerCase().includes(q.toLowerCase()),
  );
  const selected = agencyId ? agencies.find((a) => a.id === agencyId) : agencies[0];
  const messages = w.messages.filter((m) => m.agencyId === selected?.id);
  return (
    <BrandGuard permission="collaboration">
      <Heading
        title="Messages"
        description="Direct conversations with each of your marketing partners."
      />
      <div className="grid min-h-[570px] overflow-hidden rounded-lg border bg-card md:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="border-b md:border-r md:border-b-0">
          <div className="border-b p-3">
            <Input
              aria-label="Search conversations"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search agencies…"
            />
          </div>
          <div className="flex overflow-x-auto md:block">
            {agencies.map((a) => (
              <Button
                key={a.id}
                variant="ghost"
                onClick={() => {
                  setAgencyId(a.id);
                  b.update((w) => ({
                    ...w,
                    messages: w.messages.map((m) =>
                      m.agencyId === a.id ? { ...m, read: true } : m,
                    ),
                  }));
                }}
                className={cn(
                  "h-auto min-w-52 justify-start gap-3 rounded-none p-4 md:w-full",
                  selected?.id === a.id && "bg-accent",
                )}
              >
                <Avatar name={a.name} />
                <span className="min-w-0 text-left">
                  <span className="block text-xs font-semibold">{a.name}</span>
                  <span className="mt-1 block text-[10px] text-muted-foreground">{a.manager}</span>
                </span>
                {w.messages.some((m) => m.agencyId === a.id && !m.read) && (
                  <span className="ml-auto size-2 rounded-full bg-primary" />
                )}
              </Button>
            ))}
          </div>
        </aside>
        <div className="flex min-w-0 flex-col">
          <div className="flex items-center gap-3 border-b px-5 py-4">
            <MessagesSquare className="size-5 text-primary" />
            <div>
              <p className="text-sm font-semibold">{selected?.name ?? "No conversations"}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Private to this agency · local demo conversation
              </p>
            </div>
          </div>
          <div className="flex max-h-[530px] min-h-72 flex-1 flex-col gap-5 overflow-y-auto p-5">
            {messages.map((m) => (
              <div
                key={m.id}
                className={cn("flex gap-3", m.author === w.profile.contact && "flex-row-reverse")}
              >
                <Avatar name={m.author} />
                <div
                  className={cn(
                    "max-w-[85%] rounded-md border p-3",
                    m.author === w.profile.contact ? "bg-accent" : "bg-muted/40",
                  )}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-semibold">{m.author}</p>
                    <span className="text-[10px] text-muted-foreground">
                      {fmtDate(m.at)} ·{" "}
                      {new Date(m.at).toLocaleTimeString("en-IN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed">
                    {m.text}
                  </p>
                  {m.attachments.map((a) => (
                    <p key={a} className="mt-2 flex items-center gap-1 text-xs">
                      <Paperclip className="size-3" />
                      {a} · demo metadata
                    </p>
                  ))}
                  <p className="mt-1 text-right text-[10px] text-muted-foreground">
                    {m.author === w.profile.contact
                      ? "Saved locally (demo)"
                      : m.read
                        ? "Read"
                        : "Unread"}
                  </p>
                </div>
              </div>
            ))}
            {!messages.length && (
              <EmptyState
                title="No messages yet"
                hint="Start a conversation with your connected agency."
              />
            )}
          </div>
          <form
            className="border-t p-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!text.trim() || !selected) return;
              b.update(
                (w) => ({
                  ...w,
                  messages: [
                    ...w.messages,
                    {
                      id: brandId("message"),
                      agencyId: selected.id,
                      author: w.profile.contact,
                      text: text.trim(),
                      at: new Date().toISOString(),
                      attachments: attachment ? [attachment] : [],
                      read: false,
                    },
                  ],
                }),
                "Agency message saved locally (demo)",
              );
              setText("");
              setAttachment("");
              toast.success("Demo message saved locally");
            }}
          >
            <Textarea
              aria-label="Message"
              placeholder="Write a message…"
              value={text}
              onChange={(e) => setText(e.target.value)}
              disabled={!selected}
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                <Paperclip className="size-4" />
                {attachment || "Attach file"}
                <input
                  type="file"
                  className="sr-only"
                  aria-label="Attach message file"
                  onChange={(e) => setAttachment(e.target.files?.[0]?.name ?? "")}
                />
              </label>
              <Button size="sm" type="submit" disabled={!text.trim() || !selected}>
                <Send />
                Save demo message
              </Button>
            </div>
          </form>
        </div>
      </div>
    </BrandGuard>
  );
}
export function ExternalCommsPage({ channel = "Email" }: { channel?: string }) {
  const b = useBrand();
  return (
    <BrandGuard permission="collaboration">
      <Heading
        title={channel}
        description={
          channel === "Email"
            ? "Agency emails and follow-ups."
            : "Authorised business conversations and messaging configuration."
        }
      />
      <div className="flex min-h-96 flex-col items-center justify-center border-y bg-card px-6 text-center">
        <Mail className="size-10 text-muted-foreground" />
        <h2 className="mt-5 text-lg font-semibold">{channel} is not connected</h2>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
                  Authorise {channel === "Email" ? "Gmail" : "WhatsApp Business"} before reading or sending
          external messages. No external messages have been sent.
        </p>
        {can(b.role, "admin") && <Button className="mt-5" asChild>
          <Link to="/brand/settings/integrations">View integrations</Link>
        </Button>}
      </div>
    </BrandGuard>
  );
}
export function ActivityPage() {
  const b = useBrand();
  const [q, setQ] = useState(""),
    [kind, setKind] = useState("All activity");
  const events = b.workspace.activity.filter(
    (a) =>
      a.title.toLowerCase().includes(q.toLowerCase()) &&
      (kind === "All activity" || a.kind === kind),
  );
  return (
    <BrandGuard permission="collaboration">
      <Heading
        title="Activity timeline"
        description="A chronological record of shared reports, decisions and workspace changes."
      />
      <div className="mb-5 flex flex-wrap gap-3">
        <Input
          className="max-w-sm"
          aria-label="Search activity"
          placeholder="Search activity…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <NativeSelect
          value={kind}
          label="Activity category"
          onChange={setKind}
          options={["All activity", "Report", "Approval", "Decision", "Workspace"]}
        />
      </div>
      <div className="max-w-4xl">
        {events.map((a) => (
          <div key={a.id} className="relative ml-3 border-l pb-7 pl-8">
            <span className="absolute top-1 -left-2 flex size-4 items-center justify-center rounded-full border bg-card">
              <span className="size-1.5 rounded-full bg-primary" />
            </span>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>{fmtDate(a.at)}</span>
              <span>· {a.actor}</span>
              <StatusBadge status={a.kind} />
            </div>
            <Link to={a.target} className="mt-2 block text-sm font-medium hover:text-primary">
              {a.title}
            </Link>
            {a.agencyId && (
              <p className="mt-1 text-xs text-muted-foreground">
                {b.workspace.agencies.find((x) => x.id === a.agencyId)?.name}
              </p>
            )}
          </div>
        ))}
        {!events.length && (
          <EmptyState title="No activity found" hint="Workspace actions will appear here." />
        )}
      </div>
    </BrandGuard>
  );
}
export function NotificationsPage({ alerts = false }: { alerts?: boolean }) {
  const b = useBrand(),
    w = b.workspace;
  const [filter, setFilter] = useState("All categories"),
    [read, setRead] = useState("All states");
  const categories = Array.from(new Set(w.notifications.map((n) => n.category)));
  const rows = w.notifications.filter(
    (n) =>
      (() => { const permission = brandRoutePermission(n.destination); return !permission || can(b.role, permission); })() &&
      (!alerts ||
        ["Marketing", "Integrations", "Tasks", "AI recommendations"].includes(n.category)) &&
      (filter === "All categories" || n.category === filter) &&
      (read === "All states" ||
        (read === "Unread" ? !n.read : read === "Resolved" ? n.resolved : !n.resolved)),
  );
  return (
    <>
      <Heading
        title={alerts ? "Alerts" : "Notifications"}
        description={
          alerts
            ? "Performance risks, missed deadlines and integration issues."
            : "Everything that needs your attention, in one place."
        }
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                b.update((w) => ({
                  ...w,
                  notifications: w.notifications.map((n) => ({ ...n, read: true })),
                }))
              }
            >
              <CheckCheck />
              Mark all as read
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link to="/brand/settings/profile">
                <Settings2 />
                Preferences
              </Link>
            </Button>
          </>
        }
      />
      <div className="mb-5 flex flex-wrap gap-3">
        <NativeSelect
          label="Notification category"
          value={filter}
          onChange={setFilter}
          options={["All categories", ...categories]}
        />
        <NativeSelect
          label="Notification state"
          value={read}
          onChange={setRead}
          options={["All states", "Unread", "Unresolved", "Resolved"]}
        />
      </div>
      <div className="overflow-hidden rounded-lg border bg-card">
        {rows.map((n) => (
          <div
            key={n.id}
            className={cn(
              "flex flex-col gap-3 border-b p-5 last:border-0 sm:flex-row sm:items-start",
              !n.read && "bg-accent/35",
            )}
          >
            <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-secondary">
              <Bell className="size-4 text-primary" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={n.destination}
                  onClick={() =>
                    b.update((w) => ({
                      ...w,
                      notifications: w.notifications.map((x) =>
                        x.id === n.id ? { ...x, read: true } : x,
                      ),
                    }))
                  }
                  className="text-sm font-medium hover:text-primary"
                >
                  {n.title}
                </Link>
                <StatusBadge status={n.severity} />
                {!n.read && <span className="size-1.5 rounded-full bg-primary" />}
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">{n.description}</p>
              <p className="mt-2 text-[10px] text-muted-foreground">
                {n.category} · {fmtDate(n.date)} · sample workspace
                {alerts ? " · Assigned to " + w.profile.contact : ""}
              </p>
              {alerts && (
                <p className="mt-2 text-xs">
                  Recommended action: Review the linked item and record your next step.
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  b.update((w) => ({
                    ...w,
                    notifications: w.notifications.map((x) =>
                      x.id === n.id ? { ...x, read: !x.read } : x,
                    ),
                  }))
                }
              >
                {n.read ? "Mark unread" : "Mark read"}
              </Button>
              {alerts && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    b.update(
                      (w) => ({
                        ...w,
                        notifications: w.notifications.map((x) =>
                          x.id === n.id ? { ...x, resolved: !x.resolved } : x,
                        ),
                      }),
                      `${n.title}: resolution updated`,
                    )
                  }
                >
                  {n.resolved ? "Reopen" : "Resolve"}
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
      {!rows.length && (
        <EmptyState title="You're all caught up" hint="No notifications match these filters." />
      )}
    </>
  );
}
