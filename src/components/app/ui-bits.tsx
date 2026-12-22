import { isValidElement, type ReactNode } from "react";
import { Link, type LinkProps } from "@tanstack/react-router";
import { ArrowDownRight, ArrowUpRight, ChevronRight, Inbox, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getProfileInitials } from "@/lib/profileIdentity";

export function DemoBadge({ className, label = "DEMO DATA" }: { className?: string; label?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded border border-dashed border-warning/60 bg-warning/10 px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-wider text-foreground/80", className)}>
      <span className="size-1.5 rounded-full bg-warning" />{label}
    </span>
  );
}

export function PageHeader({ title, description, actions, demo = true }: { title: string; description: string; actions?: ReactNode; demo?: boolean }) {
  return (
    <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h1 className="ds-page-title min-w-0 break-words font-semibold tracking-tight">{title}</h1>
          {demo && <DemoBadge />}
        </div>
        <p className="mt-1 max-w-2xl break-words text-sm text-muted-foreground">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, description, action, children, className, bodyClass }: { title?: ReactNode; description?: string; action?: ReactNode; children: ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={cn("rounded-lg border bg-card", className)}>
      {(title || action) && (
        <header className="flex items-start justify-between gap-3 border-b px-5 py-4">
          <div className="min-w-0">
            <h2 className="ds-card-title font-semibold">{title}</h2>
            {description && <p className="mt-1 text-[13px] text-muted-foreground">{description}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={cn("p-5", bodyClass)}>{children}</div>
    </section>
  );
}

type KpiProps = { label: string; value: string; delta?: number; hint?: string; badge?: string; tag?: "Platform" | "Store" | "Calculated" | "Estimated"; invert?: boolean; to?: LinkProps["to"]; search?: LinkProps["search"]; className?: string; labelClassName?: string; icon?: LucideIcon; iconClassName?: string; hintClassName?: string };

export function Kpi({ label, value, delta, hint, tag, badge, invert, to, search, className, labelClassName, icon: Icon, iconClassName, hintClassName }: KpiProps) {
  const good = delta === undefined ? null : invert ? delta < 0 : delta >= 0;
  const content = <>
    <div className="flex items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-2">
        {Icon && <Icon aria-hidden="true" className={cn("size-4 shrink-0 text-primary", iconClassName)} />}
        <p className={cn("dashboard-kpi-label truncate text-[13px] font-medium text-muted-foreground", labelClassName)}>{label}</p>
      </div>
      <span className="flex shrink-0 items-center gap-1">{tag && <MetricTag tag={tag} />}{badge && <StatusBadge status={badge} />}{to && <ChevronRight className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />}</span>
    </div>
    <p className="dashboard-kpi-value ds-kpi-value mt-2 font-semibold tracking-tight tabular-nums">{value}</p>
    <div className="mt-1 flex items-center gap-1.5 text-xs">
      {delta !== undefined && (
        <span className={cn("inline-flex items-center font-medium", good ? "text-success" : "text-destructive")}>
          {delta >= 0 ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
          {Math.abs(delta).toFixed(1)}%
        </span>
      )}
      {hint && <span className={cn("truncate text-muted-foreground", hintClassName)}>{hint}</span>}
    </div>
  </>;
  if (to) return <Link to={to} {...(search !== undefined ? { search } : {})} aria-label={`Open ${label}`} className={cn("group block min-w-0 cursor-pointer rounded-lg border bg-card p-5 transition hover:border-primary/40 hover:bg-secondary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", className)}>{content}</Link>;
  return <div className={cn("min-w-0 rounded-lg border bg-card p-5", className)}>{content}</div>;
}

const tagStyle = { Platform: "bg-info/10 text-info", Store: "bg-success/10 text-success", Calculated: "bg-secondary text-muted-foreground", Estimated: "bg-warning/15 text-foreground/70" };
export function MetricTag({ tag }: { tag: keyof typeof tagStyle }) {
  return <span className={cn("rounded px-1.5 py-0.5 text-[10px] font-medium", tagStyle[tag])}>{tag}</span>;
}

const tones: Record<string, string> = {
  good: "bg-success/10 text-success border-success/20",
  warn: "bg-warning/15 text-foreground/80 border-warning/30",
  bad: "bg-destructive/10 text-destructive border-destructive/20",
  info: "bg-info/10 text-info border-info/20",
  muted: "bg-secondary text-muted-foreground border-border",
  primary: "bg-accent text-accent-foreground border-primary/20",
};
const map: Record<string, keyof typeof tones> = {
  Active: "good", Paid: "good", Approved: "good", Completed: "good", Resolved: "good", Shared: "good", Connected: "good", "Connected (demo)": "good", Replied: "good", Low: "muted",
  Onboarding: "info", Sent: "info", "In Progress": "info", "In progress": "info", Learning: "info", Ready: "info", Review: "primary", Medium: "info", P3: "muted",
  Pending: "warn", "Changes requested": "warn", "Needs attention": "warn", "Awaiting reply": "warn", "Follow-up": "warn", High: "warn", P2: "warn", Draft: "muted",
  Paused: "muted", "Not Started": "muted", "Not connected": "muted", Cancelled: "muted", Closed: "muted", Open: "warn",
  Overdue: "bad", Rejected: "bad", "Churn risk": "bad", Critical: "bad", Urgent: "bad", P1: "bad",
};
export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return <Badge variant="outline" className={cn("font-medium whitespace-nowrap", tones[map[status] ?? "muted"], className)}>{status}</Badge>;
}

type EmptyAction = { label: string; onClick: () => void; icon?: LucideIcon };
export function EmptyState({ title, hint, description, action }: { title: string; hint?: string; description?: string; action?: ReactNode | EmptyAction }) {
  const descriptor = action && typeof action === "object" && !isValidElement(action) && "label" in action ? action as EmptyAction : null;
  const Icon = descriptor?.icon;
  const actionNode = descriptor ? <Button onClick={descriptor.onClick}>{Icon && <Icon className="size-4" />}{descriptor.label}</Button> : action as ReactNode;
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed px-6 py-10 text-center">
      <Inbox className="size-6 text-muted-foreground" />
      <p className="mt-2 text-sm font-medium">{title}</p>
      <p className="mt-1 max-w-sm text-xs text-muted-foreground">{hint ?? description}</p>
      {actionNode && <div className="mt-4">{actionNode}</div>}
    </div>
  );
}

export function ClientDot({ color, name }: { color: string; name: string }) {
  return (
    <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-[11px] font-semibold text-primary-foreground" style={{ background: color }}>
      {name.split(" ").filter((w) => w !== "The").map((w) => w[0]).join("").slice(0, 2)}
    </span>
  );
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span className={cn("inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-[11px] font-semibold text-secondary-foreground", className)}>
      {name.split(" ").map((w) => w[0]).join("").slice(0, 2)}
    </span>
  );
}

export function ProfileAvatar({ name, className }: { name: string; className?: string }) {
  return (
    <span className={cn("inline-flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary text-[10px] font-semibold text-secondary-foreground", className)}>
      {getProfileInitials(name)}
    </span>
  );
}

export function Bar({ value, className }: { value: number; className?: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
      <div className={cn("h-full rounded-full", v > 90 ? "bg-destructive" : v > 75 ? "bg-warning" : "bg-primary", className)} style={{ width: `${v}%` }} />
    </div>
  );
}
