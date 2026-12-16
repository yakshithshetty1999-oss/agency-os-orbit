// Header notification bell — shows unread count and quick access to recent notifications.

import { useState, useEffect, useRef, type HTMLAttributes } from "react";
import {
  Bell,
  X,
  ExternalLink,
  CheckCheck,
  Check,
  Clock,
  AlertCircle,
  CheckCircle,
  BarChart2,
  Cpu,
  ClipboardList,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { fmtDate } from "@/lib/format";
import { EmptyState } from "@/components/app/ui-bits";
import { StatusBadge } from "@/components/app/ui-bits";
import {
  useNotifications,
  useMarkRead,
  type NormalizedNotification,
} from "@/lib/notifications/useNotifications";
import {
  classifyNotification,
  getCategoryIcon,
  type NotificationCategory,
} from "@/lib/notifications/model";
import type { ComponentType } from "react";

interface NotificationBellProps {
  agencyId: string | undefined;
  userId: string | undefined;
  onOpenCentre?: () => void;
  className?: HTMLAttributes<HTMLButtonElement>["className"];
}

function CategoryIconWrapper({
  icon: Icon,
  size,
}: {
  icon: ComponentType<{ className?: string }>;
  size: number;
}) {
  return <Icon className={`size-${size}`} />;
}

function getCategoryColor(category: string) {
  switch (category) {
    case "Task":
      return "bg-blue-100 text-blue-600";
    case "Approval":
      return "bg-green-100 text-green-600";
    case "Marketing":
      return "bg-purple-100 text-purple-600";
    case "System":
      return "bg-orange-100 text-orange-600";
    case "General":
    default:
      return "bg-gray-100 text-gray-600";
  }
}

export function NotificationBell({
  agencyId,
  userId,
  onOpenCentre,
  className,
}: NotificationBellProps) {
  const { notifications, unreadCount, loading, loaded, error, reload } = useNotifications(
    agencyId,
    userId,
  );
  const { markRead, markAllRead, marking: isMarkingGlobal } = useMarkRead(agencyId, userId);

  const [open, setOpen] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [markingItems, setMarkingItems] = useState<Record<string, boolean>>({});
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const handleMarkRead = async (notificationId: string) => {
    setMarkingItems((prev) => ({ ...prev, [notificationId]: true }));
    try {
      await markRead(notificationId);
    } finally {
      setMarkingItems((prev) => ({ ...prev, [notificationId]: false }));
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    await markAllRead();
    setMarkingAll(false);
  };

  const handleOpenLink = (link: string) => {
    window.open(link, "_blank", "noopener,noreferrer");
  };

  if (!agencyId || !userId) {
    return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className={cn("relative size-9 min-h-9 min-w-9 shrink-0", className)}
            aria-label="Notifications"
          >
            <svg
              className="size-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-muted text-[9px] font-semibold text-muted-foreground">
              0
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          collisionPadding={12}
          className="w-[min(20rem,calc(100vw-2rem))] p-0"
        >
          <div className="p-4 text-center text-sm text-muted-foreground">
            <svg
              className="size-8 mx-auto text-muted-foreground/50"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            <p className="mt-2">Sign in to view notifications</p>
          </div>
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn("relative size-9 min-h-9 min-w-9 shrink-0", className)}
          aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
        >
          <svg
            className="size-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
          {unreadCount > 0 && (
            <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-destructive text-[9px] font-semibold text-destructive-foreground">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={5}
        collisionPadding={12}
        className="w-[min(20rem,calc(100vw-2rem))] p-0"
      >
        <div className="flex items-center justify-between border-b px-3 py-2">
          <p className="text-sm font-semibold">Notifications</p>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleMarkAllRead}
                disabled={markingAll}
                className="gap-1"
              >
                {markingAll ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-3.5 w-3.5" viewBox="0 0 24 24">
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                        fill="none"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Marking all…
                  </>
                ) : (
                  <>
                    <svg
                      className="size-3.5 mr-1.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    Mark all read
                  </>
                )}
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                if (onOpenCentre) onOpenCentre();
                setOpen(false);
              }}
              className="text-primary"
            >
              View all
            </Button>
          </div>
        </div>

        <div className="max-h-96 overflow-y-auto">
          {loading && !loaded && (
            <div className="flex items-center justify-center p-8">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
            </div>
          )}

          {error && (
            <div className="p-4 text-center text-sm text-destructive">
              <p className="font-medium">Failed to load notifications</p>
              <p className="text-xs mt-1">{error}</p>
              <Button variant="outline" size="sm" className="mt-2" onClick={() => reload()}>
                Retry
              </Button>
            </div>
          )}

          {loaded && !error && notifications.length === 0 && (
            <div className="p-8 text-center text-sm text-muted-foreground">
              <svg
                className="size-12 mx-auto text-muted-foreground/50"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              <p className="mt-2">No notifications yet</p>
              <p className="text-xs mt-1">You're all caught up</p>
            </div>
          )}

          {loaded && !error && notifications.length > 0 && (
            <div className="divide-y">
              {notifications.slice(0, 10).map((notification) => (
                <NotificationBellItem
                  key={notification.id}
                  notification={notification}
                  onMarkRead={handleMarkRead}
                  onOpenLink={handleOpenLink}
                  isMarking={markingItems[notification.id] ?? false}
                />
              ))}
            </div>
          )}

          <Link
            to="/alerts"
            className="block border-t px-3 py-2 text-center text-xs font-medium text-primary"
          >
            Open notification centre
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function NotificationBellItem({
  notification,
  onMarkRead,
  onOpenLink,
  isMarking,
}: {
  notification: NormalizedNotification & { category?: string };
  onMarkRead: (notificationId: string) => Promise<void>;
  onOpenLink: (link: string) => void;
  isMarking?: boolean;
}) {
  const category =
    notification.category ?? classifyNotification(notification as NormalizedNotification);

  return (
    <button
      onClick={() => {
        if (!notification.read) onMarkRead(notification.id);
      }}
      className="flex w-full gap-3 p-3 text-left hover:bg-secondary last:border-0 border-b transition-colors"
    >
      <div
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full",
          getCategoryColor(category),
        )}
      >
        <CategoryIconWrapper icon={getCategoryIcon(category as NotificationCategory)} size={3} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start gap-2">
          <span className="font-medium truncate">{notification.title}</span>
          {!notification.read && <span className="size-1.5 rounded-full bg-primary" />}
        </div>
        <p className="mt-0.5 truncate text-sm text-muted-foreground">{notification.body}</p>
        <div className="mt-1.5 flex items-center gap-2 text-[10px] text-muted-foreground">
          <span>{fmtDate(notification.createdAt)}</span>
          {notification.link && (
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                onOpenLink(notification.link!);
              }}
              className="gap-1 text-xs"
            >
              <svg
                className="size-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                <polyline points="15 3 21 3 21 9" />
                <line x1="10" y1="14" x2="21" y2="3" />
              </svg>
              Open
            </Button>
          )}
        </div>
        {!notification.read && (
          <div className="mt-2 text-right">
            <Button
              size="sm"
              variant="outline"
              className="gap-1"
              onClick={(e) => {
                e.stopPropagation();
                onMarkRead(notification.id);
              }}
              disabled={isMarking}
            >
              <svg
                className="size-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
              Mark read
            </Button>
          </div>
        )}
      </div>
    </button>
  );
}
