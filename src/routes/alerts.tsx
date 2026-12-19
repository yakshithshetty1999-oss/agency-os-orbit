import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useSessionState } from "@/hooks/useSessionState";
import { useMemo, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { AlertCircle, AlertTriangle, Check, CheckCheck, Info, Undo2 } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/app/ui-bits";
import { NotificationList } from "@/components/notifications";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTeam } from "@/components/team/useTeam";
import { useMarkRead, useNotifications } from "@/lib/notifications/useNotifications";
import type { NotificationCategory } from "@/lib/notifications/model";
import type { Alert } from "@/lib/demo/data";
import { useDemo } from "@/lib/demo/store";
import { cn } from "@/lib/utils";
import { seo } from "@/lib/seo";

const notificationCategories = ["Task", "Approval", "Marketing", "System", "General"] as const;
const searchSchema = z.object({
  category: z.enum(["all", ...notificationCategories]).optional(),
  view: z.enum(["all", "unread", "read"]).optional(),
  alert: z.string().optional(),
});
const DEMO_CATEGORIES: Alert["category"][] = [
  "Performance",
  "Campaign",
  "Client",
  "Payment",
  "Approval",
  "Task",
  "Contract",
];

export const Route = createFileRoute("/alerts")({
  validateSearch: searchSchema,
  head: () =>
    seo(
      "Reminders & Alerts",
      "Your team notifications and separate local demo alerts.",
    ),
  component: Alerts,
});

function Alerts() {
  const team = useTeam();
  const demo = useDemo();
  const navigate = useNavigate();
  const search = Route.useSearch();
  const [query, setQuery] = useSessionState("q", "");
  const [demoCategory, setDemoCategory] = useSessionState<Alert["category"] | "all">("category", "all");
  const [demoView, setDemoView] = useSessionState<"open" | "unread" | "resolved">("view", "open");
  const agencyId = team.data?.agency.id;
  const userId = team.user?.id;
  const notifications = useNotifications(agencyId, userId);
  const readActions = useMarkRead(agencyId, userId);
  const category = search.category ?? "all";
  const view = search.view ?? "all";
  const updateSearch = (patch: {
    category?: NotificationCategory | "all";
    view?: "all" | "unread" | "read";
  }) => {
    void navigate({
      to: "/alerts",
      search: {
        ...search,
        ...(patch.category !== undefined
          ? { category: patch.category === "all" ? undefined : patch.category }
          : {}),
        ...(patch.view !== undefined ? { view: patch.view } : {}),
      },
      replace: true,
    });
  };

  const visibleDemoAlerts = useMemo(
    () =>
      demo.alerts.filter(
        (alert) =>
          (search.alert
            ? alert.id === search.alert
            : demoCategory === "all" || alert.category === demoCategory) &&
          (demoView === "open"
            ? !alert.resolved
            : demoView === "unread"
              ? !alert.read && !alert.resolved
              : alert.resolved),
      ),
    [demo.alerts, demoCategory, demoView, search.alert],
  );

  const setDemoAlert = (id: string, patch: { read?: boolean; resolved?: boolean }) =>
    demo.update("alerts", (alerts) =>
      alerts.map((alert) => (alert.id === id ? { ...alert, ...patch } : alert)),
    );

  const markRead = async (id: string) => {
    const result = await readActions.markRead(id);
    if (!result.success) {
      toast.error(result.error?.message ?? "Could not update notification.");
      return;
    }
    await notifications.reload();
  };

  const markAllRead = async () => {
    const result = await readActions.markAllRead();
    if (!result.success) {
      toast.error(result.error?.message ?? "Could not update notifications.");
      return;
    }
    await notifications.reload();
    toast.success("All team notifications marked as read");
  };

  const openLink = (link: string) => {
    try {
      const url = new URL(link, window.location.origin);
      if (url.origin !== window.location.origin) {
        toast.error("Only links within this application can be opened from notifications.");
        return;
      }
      window.open(url.toString(), "_blank", "noopener,noreferrer");
    } catch {
      toast.error("This notification link is invalid.");
    }
  };

  if (team.state === "loading") {
    return <p className="p-6 text-sm text-muted-foreground">Loading notifications…</p>;
  }
  if (team.state === "signed-out" || team.state === "no-agency") {
    return <EmptyState title="Agency team required" hint="Join or create an agency team to view notifications." />;
  }
  if (team.state === "error" || !team.data) {
    return <p role="alert" className="p-6 text-sm text-destructive">Unable to load agency context: {team.error ?? "Unknown error"}</p>;
  }

  return (
    <>
      <PageHeader
        title="Reminders & Alerts"
        description="Database-backed team notifications and local demo alerts are shown separately."
        actions={
          <Button
            size="sm"
            variant="outline"
            onClick={() => void markAllRead()}
            disabled={notifications.unreadCount === 0 || readActions.marking}
          >
            <CheckCheck className="size-3.5" />
            Mark all team notifications read
          </Button>
        }
      />

      {notifications.error && (
        <div role="alert" className="mb-4 rounded-md border border-destructive/40 p-3 text-sm text-destructive">
          <p>Unable to load all team notification data: {notifications.error}</p>
          <Button
            size="sm"
            variant="outline"
            className="mt-2"
            onClick={() => void notifications.reload()}
          >
            Retry
          </Button>
        </div>
      )}
      {!notifications.loaded && (
        <p className="mb-4 text-sm text-muted-foreground">Loading team notifications…</p>
      )}
      {notifications.loaded && !notifications.error && (
        <section>
          <h2 className="mb-2 text-lg font-semibold">Team notifications</h2>
          <NotificationList
            notifications={notifications.notifications}
            searchQuery={query}
            onSearchChange={setQuery}
            filterCategory={category as NotificationCategory | "all"}
            onFilterCategory={(value) => updateSearch({ category: value })}
            filterRead={view}
            onFilterRead={(value) => updateSearch({ view: value })}
            onMarkRead={markRead}
            onMarkAllRead={markAllRead}
            onOpenLink={openLink}
            markingAll={readActions.marking}
          />
        </section>
      )}

      <section className="mt-8 border-t pt-5">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Demo alerts</h2>
            <p className="text-xs text-muted-foreground">
              Local sample data only; these records are not database notifications.
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              demo.update("alerts", (alerts) => alerts.map((alert) => ({ ...alert, read: true })))
            }
          >
            <CheckCheck className="size-3.5" />
            Mark demo alerts read
          </Button>
        </div>
        <div className="mb-3 flex flex-wrap gap-2">
          <Tabs value={demoView} onValueChange={(value) => setDemoView(value as typeof demoView)}>
            <TabsList>
              <TabsTrigger value="open">Open</TabsTrigger>
              <TabsTrigger value="unread">Unread</TabsTrigger>
              <TabsTrigger value="resolved">Resolved</TabsTrigger>
            </TabsList>
          </Tabs>
          {(["all", ...DEMO_CATEGORIES] as const).map((value) => (
            <Button
              key={value}
              size="sm"
              variant={demoCategory === value ? "default" : "outline"}
              className="h-7 text-xs"
              onClick={() => setDemoCategory(value)}
            >
              {value === "all" ? "All demo categories" : value}
            </Button>
          ))}
        </div>
        <div className="space-y-2">
          {visibleDemoAlerts.map((alert) => {
            const Icon =
              alert.severity === "critical"
                ? AlertCircle
                : alert.severity === "warning"
                  ? AlertTriangle
                  : Info;
            return (
              <div
                key={alert.id}
                className={cn(
                  "flex flex-col gap-3 rounded-lg border bg-card p-4 sm:flex-row sm:items-center",
                  !alert.read && "border-l-2 border-l-primary",
                )}
              >
                <Icon className="size-5 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className={cn("text-sm", !alert.read && "font-semibold")}>{alert.title}</p>
                    <Badge variant="outline">{alert.category}</Badge>
                    <Badge variant="secondary">Demo</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {alert.detail} · {new Date(alert.at).toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="flex gap-1.5">
                  <Button size="sm" variant="ghost" onClick={() => setDemoAlert(alert.id, { read: !alert.read })}>
                    {alert.read ? "Mark unread" : "Mark read"}
                  </Button>
                  {alert.resolved ? (
                    <Button size="sm" variant="outline" onClick={() => setDemoAlert(alert.id, { resolved: false })}>
                      <Undo2 className="size-3.5" /> Reopen
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setDemoAlert(alert.id, { resolved: true, read: true });
                        toast.success("Demo alert resolved");
                      }}
                    >
                      <Check className="size-3.5" /> Resolve
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
          {!visibleDemoAlerts.length && (
            <EmptyState title="No demo alerts here" hint="Try another demo category or view." />
          )}
        </div>
      </section>
    </>
  );

}
