// Notification list — displays notifications with filtering and read/unread controls.

import { useMemo } from "react";
import {
  Search,
  Filter,
  X,
  Mail,
  Bell,
  Check,
  CheckCheck,
  Clock,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { fmtDate } from "@/lib/format";
import { EmptyState } from "@/components/app/ui-bits";
import { StatusBadge } from "@/components/app/ui-bits";
import type { NormalizedNotification, NotificationCategory } from "@/lib/notifications/model";
import { getCategoryIcon, getCategoryLabel, classifyNotification } from "@/lib/notifications/model";
import type { ComponentType } from "react";

interface NotificationListProps {
  notifications: NormalizedNotification[];
  searchQuery: string;
  onSearchChange: (query: string) => void;
  filterCategory: NotificationCategory | "all";
  onFilterCategory: (category: NotificationCategory | "all") => void;
  filterRead: "all" | "unread" | "read";
  onFilterRead: (filter: "all" | "unread" | "read") => void;
  onMarkRead: (notificationId: string) => Promise<void>;
  onMarkAllRead: () => Promise<void>;
  onOpenLink: (link: string) => void;
  markingAll?: boolean;
  marking?: Record<string, boolean>;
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

export function NotificationList({
  notifications,
  searchQuery,
  onSearchChange,
  filterCategory,
  onFilterCategory,
  filterRead,
  onFilterRead,
  onMarkRead,
  onMarkAllRead,
  onOpenLink,
  markingAll,
  marking,
}: NotificationListProps) {
  const filtered = useMemo(() => {
    return notifications.filter((n) => {
      const matchesSearch =
        n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        n.body.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (n.link?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);

      const matchesCategory =
        filterCategory === "all" || classifyNotification(n) === filterCategory;

      const matchesRead = filterRead === "all" || (filterRead === "unread" ? !n.read : n.read);

      return matchesSearch && matchesCategory && matchesRead;
    });
  }, [notifications, searchQuery, filterCategory, filterRead]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="flex flex-col h-full">
      {/* Search and filters */}
      <div className="border-b p-4 space-y-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Search notifications…"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-8"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <Tabs
            value={filterRead}
            onValueChange={(v) => onFilterRead(v as "all" | "unread" | "read")}
            className="flex-1"
          >
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="unread">
                Unread ({notifications.filter((n) => !n.read).length})
              </TabsTrigger>
              <TabsTrigger value="read">Read</TabsTrigger>
            </TabsList>
          </Tabs>

          <Select
            value={filterCategory}
            onValueChange={(v) => onFilterCategory(v as NotificationCategory | "all")}
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {["Task", "Approval", "Marketing", "System", "General"].map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {(searchQuery || filterCategory !== "all" || filterRead !== "all") && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                onSearchChange("");
                onFilterCategory("all");
                onFilterRead("all");
              }}
              className="gap-1"
            >
              <X className="size-3.5" />
              Clear
            </Button>
          )}
        </div>
      </div>

      {/* Notification list */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground py-12">
            <Bell className="size-12 text-muted-foreground/50" />
            <p className="mt-3 text-sm">
              {searchQuery || filterCategory !== "all" || filterRead !== "all"
                ? "No notifications match your filters"
                : "No notifications yet"}
            </p>
            <p className="text-xs mt-1">
              {searchQuery || filterCategory !== "all" || filterRead !== "all"
                ? "Try adjusting your search or filters"
                : "Notifications will appear here when you receive them"}
            </p>
          </div>
        ) : (
          <>
            {unreadCount > 0 && (
              <div className="flex items-center justify-between px-2 py-2 text-xs text-muted-foreground border-b">
                <span>Unread: {notifications.filter((n) => !n.read).length}</span>
                <Button variant="ghost" size="sm" onClick={onMarkAllRead} disabled={markingAll}>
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
                      Marking all read…
                    </>
                  ) : (
                    <>
                      <CheckCheck className="size-3.5 mr-1.5" />
                      Mark all read
                    </>
                  )}
                </Button>
              </div>
            )}

            {filtered.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                onMarkRead={onMarkRead}
                onOpenLink={onOpenLink}
                isMarking={marking?.[notification.id] ?? false}
              />
            ))}

            {!filtered.length && notifications.length > 0 && (
              <div className="text-center text-sm text-muted-foreground py-8">
                No notifications match your filters
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function NotificationItem({
  notification,
  onMarkRead,
  onOpenLink,
  isMarking,
}: {
  notification: NormalizedNotification;
  onMarkRead: (notificationId: string) => Promise<void>;
  onOpenLink: (link: string) => void;
  isMarking?: boolean;
}) {
  const category = notification.category ?? classifyNotification(notification);
  const categoryIcon = getCategoryIcon(category);

  return (
    <div
      className={cn(
        "flex gap-3 p-4 rounded-lg border transition-colors",
        !notification.read && "bg-accent/30 border-l-4 border-l-primary",
        notification.read && "bg-card",
      )}
    >
      <div
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-lg",
          getCategoryColor(category),
        )}
      >
        <CategoryIconWrapper icon={categoryIcon} size={4} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start gap-2">
          <span className="font-medium">{notification.title}</span>
          <Badge variant="outline" className="font-normal gap-1">
            <CategoryIconWrapper icon={categoryIcon} size={3} />
            {getCategoryLabel(category)}
          </Badge>
          <span className="text-muted-foreground text-xs">{fmtDate(notification.createdAt)}</span>
          {!notification.read && <span className="size-1.5 rounded-full bg-primary" />}
        </div>

        <p className="mt-1.5 text-sm text-muted-foreground line-clamp-2">{notification.body}</p>

        {notification.link && (
          <div className="mt-2 flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onOpenLink(notification.link!)}
              className="gap-1"
            >
              <ExternalLink className="size-3.5" />
              Open link
            </Button>
          </div>
        )}

        <div className="mt-3 flex items-center justify-end gap-2">
          {!notification.read && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onMarkRead(notification.id)}
              disabled={isMarking}
              className="gap-1"
            >
              <Check className="size-3.5" />
              Mark read
            </Button>
          )}
          {notification.read && (
            <Button size="sm" variant="ghost" className="text-muted-foreground">
              <Check className="size-3.5" />
              Read
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
