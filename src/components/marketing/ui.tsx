import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";

/** Red "NEW" chip — the marker for everything added with My Marketing Workspace. */
export function NewTag({ className }: { className?: string }) {
  return (
    <span className={cn("rounded border border-new/50 bg-new/10 px-1 text-[9px] font-semibold uppercase tracking-wider text-new", className)}>
      New
    </span>
  );
}

/** Page header for the new workspace: red rule on the left, red NEW chip. */
export function MarketingHeader({ title, description, actions }: { title: string; description: string; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-l-4 border-new pl-3">
      <div className="min-w-0">
        <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          {title}
          <NewTag />
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/** Panel wrapper carrying the same red accent. */
export function RedPanel({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-lg border border-new/40", className)}>{children}</div>;
}

/** Small red label used on section headings inside a page. */
export function RedLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("text-[10px] font-semibold uppercase tracking-wider text-new", className)}>{children}</span>;
}

/** Red dot + link row used in the workspace panels. */
export function RedRow({ to, search, title, sub, danger }: { to: string; search?: Record<string, string>; title: string; sub: string; danger?: boolean }) {
  return (
    <Link
      to={to}
      {...(search ? { search: search as never } : {})}
      className="flex w-full items-center justify-between gap-3 border-b py-1.5 text-left text-sm last:border-0 transition hover:text-new focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="min-w-0 truncate">{title}</span>
      <span className={cn("shrink-0 text-xs", danger ? "font-medium text-destructive" : "text-muted-foreground")}>{sub}</span>
    </Link>
  );
}

/** Sign-in / no-agency gate reused by every page in the new area. */
export function MarketingGate({ title, children, state, error, onRetry }: { title: string; children: ReactNode; state: string; error?: string | null; onRetry?: () => void }) {
  if (state === "signed-out")
    return (
      <>
        <MarketingHeader title={title} description="Your personal marketing workspace." />
        <EmptyState title="Sign in to open your marketing workspace" hint="Insights, reports and reviews are shared with your agency team and saved to your account." action={<Button asChild size="sm"><Link to="/brand/login">Sign in</Link></Button>} />
      </>
    );
  if (state === "error")
    return (
      <>
        <MarketingHeader title={title} description="" />
        <EmptyState title="Couldn't load your marketing workspace" hint={error ?? ""} action={onRetry && <Button size="sm" onClick={onRetry}>Retry</Button>} />
      </>
    );
  if (state === "no-agency")
    return (
      <>
        <MarketingHeader title={title} description="You're not part of an agency team yet." />
        <EmptyState title="Join or create an agency first" hint="Ask a manager to invite you, or create your agency from My Workspace." action={<Button asChild size="sm" variant="outline"><Link to="/workspace">Open My Workspace</Link></Button>} />
      </>
    );
  return <>{children}</>;
}
