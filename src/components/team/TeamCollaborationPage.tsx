import { useCallback, useEffect, useMemo, useState } from "react";
import { useSessionState } from "@/hooks/useSessionState";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useTeam, type TMessage, type TNotif } from "./useTeam";
import { NewHeader, TeamGate } from "./TeamGate";
import { Panel } from "@/components/app/ui-bits";
import { parseMentions } from "@/lib/team/model";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Bell, Edit2, Loader2, Megaphone, MessageSquare, Send, Trash2 } from "lucide-react";

const ANNOUNCEMENT_LIMIT = 100;
const DISCUSSION_LIMIT = 200;
const NOTIFICATION_LIMIT = 50;

function formatTimestamp(value: string | null | undefined) {
  if (!value) return "just now";
  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function errorMessage(error: unknown, fallback: string) {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message.trim()) return message;
  }
  return fallback;
}

function AnnouncementForm({
  team,
  onSave,
  onClose,
  initial,
  isEdit,
}: {
  team: ReturnType<typeof useTeam>;
  onSave: (announcement: TMessage) => void;
  onClose: () => void;
  initial?: TMessage;
  isEdit?: boolean;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [body, setBody] = useState(initial?.body ?? "");
  const [mentions, setMentions] = useState<string[]>(
    initial?.mentions?.filter((id): id is string => typeof id === "string") ?? [],
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const members = team.data?.members ?? [];

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const agencyId = team.data?.agency.id;
    const authorId = team.user?.id;

    if (!agencyId || !authorId) {
      setError("Agency or authenticated user not found");
      return;
    }

    if (!title.trim() || !body.trim()) {
      setError("Title and message are required");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const payload = {
        title: title.trim(),
        body: body.trim(),
        mentions,
      };

      const { data, error: saveError } =
        isEdit && initial
          ? await supabase
              .from("team_messages")
              .update(payload)
              .eq("id", initial.id)
              .eq("agency_id", agencyId)
              .eq("kind", "announcement")
              .select("*")
              .single()
          : await supabase
              .from("team_messages")
              .insert({
                agency_id: agencyId,
                author_id: authorId,
                kind: "announcement",
                ...payload,
              })
              .select("*")
              .single();

      if (saveError) throw saveError;
      if (!data) throw new Error("The saved announcement was not returned");

      onSave(data);
      toast.success(isEdit ? "Announcement updated" : "Announcement published");
      onClose();
    } catch (saveError) {
      const message = errorMessage(saveError, "Failed to save announcement");
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-3 rounded-lg border p-4">
      <div>
        <label className="text-sm font-medium" htmlFor="announcement-title">
          Announcement title
        </label>
        <Input
          id="announcement-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Enter announcement title"
          required
        />
      </div>

      <div>
        <label className="text-sm font-medium" htmlFor="announcement-body">
          Message
        </label>
        <Textarea
          id="announcement-body"
          className="min-h-24"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="Write your announcement..."
          required
        />
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">Mention team members</p>
        {members.length === 0 ? (
          <p className="text-xs text-muted-foreground">No team members available.</p>
        ) : (
          <div className="flex flex-wrap gap-3">
            {members.map((member) => (
              <label key={member.user_id} className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={mentions.includes(member.user_id)}
                  onChange={(event) => {
                    setMentions((current) =>
                      event.target.checked
                        ? [...current, member.user_id]
                        : current.filter((id) => id !== member.user_id),
                    );
                  }}
                />
                {member.display_name || member.email}
              </label>
            ))}
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="break-words text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : isEdit ? "Update announcement" : "Publish announcement"}
        </Button>
      </div>
    </form>
  );
}

export function TeamCollaborationPage() {
  const team = useTeam();
  const agencyId = team.data?.agency.id;
  const userId = team.user?.id;
  const canAnnounce = team.can("announce");
  const members = useMemo(() => team.data?.members ?? [], [team.data?.members]);

  const [announcements, setAnnouncements] = useState<TMessage[]>([]);
  const [discussions, setDiscussions] = useState<TMessage[]>([]);
  const [notifications, setNotifications] = useState<TNotif[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sectionErrors, setSectionErrors] = useState<{
    announcements: string | null;
    discussions: string | null;
    notifications: string | null;
  }>({ announcements: null, discussions: null, notifications: null });
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<TMessage | null>(null);
  const [discussionBody, setDiscussionBody] = useSessionState("discussion", "");
  const [discussionError, setDiscussionError] = useState<string | null>(null);
  const [postingDiscussion, setPostingDiscussion] = useState(false);

  // Confirmation dialog state (COL-13)
  const [deleteAnnouncementDialog, setDeleteAnnouncementDialog] = useState<{
    open: boolean;
    announcement: TMessage | null;
  }>({ open: false, announcement: null });
  const [deleteDiscussionDialog, setDeleteDiscussionDialog] = useState<{
    open: boolean;
    message: TMessage | null;
  }>({ open: false, message: null });
  const [deleteNotificationDialog, setDeleteNotificationDialog] = useState<{
    open: boolean;
    notification: TNotif | null;
  }>({ open: false, notification: null });
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(
    async (silent = false) => {
      if (!agencyId || !userId) {
        setLoading(false);
        return;
      }

      if (!silent) setLoading(true);
      setError(null);

      try {
        const [announcementResult, discussionResult, notificationResult] = await Promise.all([
          supabase
            .from("team_messages")
            .select("*")
            .eq("agency_id", agencyId)
            .eq("kind", "announcement")
            .order("created_at", { ascending: false })
            .limit(ANNOUNCEMENT_LIMIT),
          supabase
            .from("team_messages")
            .select("*")
            .eq("agency_id", agencyId)
            .eq("kind", "discussion")
            .is("task_id", null)
            .is("project_id", null)
            .order("created_at", { ascending: true })
            .limit(DISCUSSION_LIMIT),
          supabase
            .from("team_notifications")
            .select("*")
            .eq("agency_id", agencyId)
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .limit(NOTIFICATION_LIMIT),
        ]);

        const announcementError = announcementResult.error?.message ?? null;
        const discussionLoadError = discussionResult.error?.message ?? null;
        const notificationError = notificationResult.error?.message ?? null;

        if (announcementResult.data) setAnnouncements(announcementResult.data);
        if (discussionResult.data) setDiscussions(discussionResult.data);
        if (notificationResult.data) setNotifications(notificationResult.data);
        setSectionErrors({
          announcements: announcementError,
          discussions: discussionLoadError,
          notifications: notificationError,
        });
        setError(announcementError ?? discussionLoadError ?? notificationError);
      } catch (loadError) {
        const message = errorMessage(loadError, "Could not load collaboration data");
        setSectionErrors({
          announcements: message,
          discussions: message,
          notifications: message,
        });
        setError(message);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [agencyId, userId],
  );

  useEffect(() => {
    void loadData();
    if (!agencyId || !userId) return;

    const channel = supabase
      .channel(`team-collaboration-${agencyId}-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "team_messages",
          filter: `agency_id=eq.${agencyId}`,
        },
        () => void loadData(true),
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "team_notifications",
          filter: `user_id=eq.${userId}`,
        },
        () => void loadData(true),
      )
      .subscribe();

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") void loadData(true);
    }, 30_000);
    const focus = () => void loadData(true);
    window.addEventListener("focus", focus);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", focus);
      void supabase.removeChannel(channel);
    };
  }, [agencyId, userId, loadData]);

  const handleSaved = useCallback(() => {
    setCreating(false);
    setEditing(null);
    void loadData(true);
  }, [loadData]);

  const handleEdit = (announcement: TMessage) => {
    if (announcement.author_id !== userId) {
      toast.error("You can only edit your own announcement");
      return;
    }
    setCreating(false);
    setEditing(announcement);
  };

  const handleDeleteAnnouncement = (announcement: TMessage) => {
    if (announcement.author_id !== userId) {
      toast.error("You can only delete your own announcement");
      return;
    }
    setDeleteAnnouncementDialog({ open: true, announcement });
  };

  const confirmDeleteAnnouncement = async () => {
    const { announcement } = deleteAnnouncementDialog;
    if (!agencyId || !userId || !announcement) return;

    setDeleting(true);
    try {
      const { data, error: deleteError } = await supabase
        .from("team_messages")
        .delete()
        .eq("id", announcement.id)
        .eq("agency_id", agencyId)
        .eq("author_id", userId)
        .eq("kind", "announcement")
        .select("id");

      if (deleteError) throw deleteError;
      if (!data?.length) throw new Error("Only the author can delete this announcement");

      toast.success("Announcement deleted");
      setDeleteAnnouncementDialog({ open: false, announcement: null });
      await loadData(true);
    } catch (deleteError) {
      const message = errorMessage(deleteError, "Failed to delete announcement");
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  };

  const handlePostDiscussion = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const body = discussionBody.trim();
    if (!body) return;

    if (!agencyId || !userId) {
      setDiscussionError("Agency or user not found");
      return;
    }

    setPostingDiscussion(true);
    setDiscussionError(null);

    try {
      const { data, error: postError } = await supabase
        .from("team_messages")
        .insert({
          agency_id: agencyId,
          author_id: userId,
          kind: "discussion",
          body,
          task_id: null,
          project_id: null,
          mentions: parseMentions(body, members),
        })
        .select("*")
        .single();

      if (postError) throw postError;
      if (!data) throw new Error("The discussion message was not returned");

      setDiscussionBody("");
      toast.success("Message posted");
      await loadData(true);
    } catch (postError) {
      const message = errorMessage(postError, "Could not post discussion message");
      setDiscussionError(message);
      toast.error(message);
    } finally {
      setPostingDiscussion(false);
    }
  };

  const handleDeleteDiscussion = (message: TMessage) => {
    if (message.author_id !== userId) {
      toast.error("Only the author can delete this discussion message");
      return;
    }
    setDeleteDiscussionDialog({ open: true, message });
  };

  const confirmDeleteDiscussion = async () => {
    const { message } = deleteDiscussionDialog;
    if (!agencyId || !userId || !message) return;

    setDeleting(true);
    try {
      const { data, error: deleteError } = await supabase
        .from("team_messages")
        .delete()
        .eq("id", message.id)
        .eq("agency_id", agencyId)
        .eq("author_id", userId)
        .eq("kind", "discussion")
        .select("id");

      if (deleteError) throw deleteError;
      if (!data?.length) throw new Error("Only the author can delete this discussion message");

      toast.success("Discussion message deleted");
      setDeleteDiscussionDialog({ open: false, message: null });
      await loadData(true);
    } catch (deleteError) {
      const message = errorMessage(deleteError, "Failed to delete discussion message");
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  };

  const handleMarkRead = async (notification: TNotif) => {
    if (notification.read) return;
    if (!agencyId || !userId) {
      toast.error("Agency or user not found");
      return;
    }

    const { data, error: updateError } = await supabase
      .from("team_notifications")
      .update({ read: true })
      .eq("id", notification.id)
      .eq("agency_id", agencyId)
      .eq("user_id", userId)
      .select("id");

    if (updateError) {
      toast.error(updateError.message);
      return;
    }
    if (!data?.length) {
      toast.error("That notification is no longer available");
      return;
    }

    setNotifications((current) =>
      current.map((item) => (item.id === notification.id ? { ...item, read: true } : item)),
    );
    toast.success("Marked as read");
  };

  const handleDeleteNotification = (notification: TNotif) => {
    setDeleteNotificationDialog({ open: true, notification });
  };

  const confirmDeleteNotification = async () => {
    const { notification } = deleteNotificationDialog;
    if (!agencyId || !userId || !notification) return;

    setDeleting(true);
    try {
      const { data, error: deleteError } = await supabase
        .from("team_notifications")
        .delete()
        .eq("id", notification.id)
        .eq("agency_id", agencyId)
        .eq("user_id", userId)
        .select("id");

      if (deleteError) throw deleteError;
      if (!data?.length) throw new Error("That notification is no longer available");

      setNotifications((current) => current.filter((item) => item.id !== notification.id));
      toast.success("Notification deleted");
      setDeleteNotificationDialog({ open: false, notification: null });
    } catch (deleteError) {
      const message = errorMessage(deleteError, "Failed to delete notification");
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  };

  const announcementsLoading = loading && announcements.length === 0;
  const discussionsLoading = loading && discussions.length === 0;
  const notificationsLoading = loading && notifications.length === 0;

  return (
    <TeamGate team={team} title="Collaboration">
      <NewHeader title="Collaboration" description="Announcements and team discussions" />

      {error && (
        <div
          role="alert"
          className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <span className="min-w-0 break-words">{error}</span>
          <Button size="sm" variant="outline" onClick={() => void loadData()}>
            Retry
          </Button>
        </div>
      )}

      <Panel
        title={
          <span className="flex items-center gap-2">
            <Megaphone className="size-4" />
            Announcements
          </span>
        }
        bodyClass="p-0"
        action={
          canAnnounce && !creating && !editing ? (
            <Button
              size="sm"
              onClick={() => {
                setEditing(null);
                setCreating(true);
              }}
            >
              New announcement
            </Button>
          ) : undefined
        }
      >
        <div className="space-y-3 p-5">
          {creating && (
            <AnnouncementForm team={team} onSave={handleSaved} onClose={() => setCreating(false)} />
          )}

          {editing && (
            <AnnouncementForm
              key={editing.id}
              team={team}
              initial={editing}
              isEdit
              onSave={handleSaved}
              onClose={() => setEditing(null)}
            />
          )}

          {announcementsLoading ? (
            <p className="flex items-center gap-2 text-[11px] text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" />
              Loading announcements...
            </p>
          ) : sectionErrors.announcements && announcements.length === 0 ? (
            <p className="text-[11px] text-muted-foreground">
              Announcements could not be loaded. Use Retry above.
            </p>
          ) : announcements.length === 0 ? (
            <div className="text-[11px] text-muted-foreground">
              <p>No announcements yet.</p>
              {canAnnounce && !creating && !editing && (
                <Button className="mt-2" size="sm" onClick={() => setCreating(true)}>
                  Create first announcement
                </Button>
              )}
            </div>
          ) : (
            <div className="max-h-96 space-y-3 overflow-y-auto">
              {announcements.map((announcement) => {
                const isAuthor = announcement.author_id === userId;
                const updated =
                  announcement.updated_at && announcement.updated_at !== announcement.created_at
                    ? announcement.updated_at
                    : null;

                return (
                  <article key={announcement.id} className="border-b py-3 last:border-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h3 className="break-words font-semibold">
                          {announcement.title || "Untitled announcement"}
                        </h3>
                        <p className="mt-1 whitespace-pre-wrap break-words text-sm">
                          {announcement.body}
                        </p>
                        <p className="mt-1 break-words text-[11px] text-muted-foreground">
                          By {team.nameOf(announcement.author_id)} · Posted{" "}
                          {formatTimestamp(announcement.created_at)}
                          {updated ? ` · Updated ${formatTimestamp(updated)}` : ""}
                        </p>
                      </div>
                      {isAuthor && (
                        <div className="flex shrink-0 gap-2">
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            aria-label={`Edit announcement ${announcement.title || "Untitled announcement"}`}
                            onClick={() => handleEdit(announcement)}
                          >
                            <Edit2 className="size-4" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="destructive"
                            aria-label={`Delete announcement ${announcement.title || "Untitled announcement"}`}
                            onClick={() => void handleDeleteAnnouncement(announcement)}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </Panel>

      <Panel
        title={
          <span className="flex items-center gap-2">
            <MessageSquare className="size-4" />
            Team Discussions
          </span>
        }
        bodyClass="p-0"
      >
        <div className="space-y-4 p-5">
          <p className="text-xs text-muted-foreground">
            Workspace-wide conversation. Task comments and project discussions stay in their own
            Part 3C surfaces.
          </p>

          <form onSubmit={handlePostDiscussion} className="space-y-2">
            <Textarea
              rows={3}
              value={discussionBody}
              onChange={(event) => setDiscussionBody(event.target.value)}
              placeholder="Write a message... Use @name to mention a teammate."
              aria-label="Discussion message"
            />
            {discussionError && (
              <p role="alert" className="break-words text-sm text-destructive">
                {discussionError}
              </p>
            )}
            <div className="flex justify-end">
              <Button type="submit" disabled={postingDiscussion || !discussionBody.trim()}>
                <Send className="size-4" />
                {postingDiscussion ? "Posting..." : "Post message"}
              </Button>
            </div>
          </form>

          {discussionsLoading ? (
            <p className="flex items-center gap-2 text-[11px] text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" />
              Loading discussions...
            </p>
          ) : sectionErrors.discussions && discussions.length === 0 ? (
            <p className="text-[11px] text-muted-foreground">
              Discussions could not be loaded. Use Retry above.
            </p>
          ) : discussions.length === 0 ? (
            <p className="text-[11px] text-muted-foreground">No discussion posts yet.</p>
          ) : (
            <div className="max-h-96 space-y-3 overflow-y-auto">
              {discussions.map((message) => (
                <article key={message.id} className="border-b py-3 last:border-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="whitespace-pre-wrap break-words text-sm">{message.body}</p>
                      <p className="mt-1 break-words text-[11px] text-muted-foreground">
                        {team.nameOf(message.author_id)} · {formatTimestamp(message.created_at)}
                      </p>
                    </div>
                    {message.author_id === userId && (
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label="Delete discussion message"
                        onClick={() => void handleDeleteDiscussion(message)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </Panel>

      <Panel
        title={
          <span className="flex items-center gap-2">
            <Bell className="size-4" />
            Notifications
          </span>
        }
        bodyClass="p-0"
        action={
          <Button size="sm" variant="outline" onClick={() => void loadData()} disabled={loading}>
            {loading ? "Refreshing..." : "Refresh"}
          </Button>
        }
      >
        <div className="space-y-3 p-5">
          {notificationsLoading ? (
            <p className="flex items-center gap-2 text-[11px] text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" />
              Loading notifications...
            </p>
          ) : sectionErrors.notifications && notifications.length === 0 ? (
            <p className="text-[11px] text-muted-foreground">
              Notifications could not be loaded. Use Retry above.
            </p>
          ) : notifications.length === 0 ? (
            <p className="text-[11px] text-muted-foreground">No new notifications.</p>
          ) : (
            <div className="max-h-80 space-y-3 overflow-y-auto">
              {notifications.map((notification) => (
                <div key={notification.id} className="border-b py-2 last:border-0">
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <strong className="break-words">{notification.title}</strong>
                      <p className="whitespace-pre-wrap break-words text-[11px] text-muted-foreground">
                        {notification.body}
                      </p>
                      <span className="text-[10px] text-muted-foreground">
                        {formatTimestamp(notification.created_at)}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        size="sm"
                        variant={notification.read ? "ghost" : "default"}
                        onClick={() => void handleMarkRead(notification)}
                        disabled={notification.read}
                        aria-label={
                          notification.read
                            ? `Notification read: ${notification.title}`
                            : `Mark notification as read: ${notification.title}`
                        }
                      >
                        {notification.read ? "Read" : "Mark read"}
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label={`Delete notification: ${notification.title}`}
                        onClick={() => void handleDeleteNotification(notification)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Panel>

      {/* Confirmation Dialogs (COL-13) */}
      <AlertDialog
        open={deleteAnnouncementDialog.open}
        onOpenChange={(open) =>
          setDeleteAnnouncementDialog({ open, announcement: deleteAnnouncementDialog.announcement })
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete announcement</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "
              {deleteAnnouncementDialog.announcement?.title || "Untitled announcement"}"? This
              action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteAnnouncement} disabled={deleting}>
              {deleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={deleteDiscussionDialog.open}
        onOpenChange={(open) =>
          setDeleteDiscussionDialog({ open, message: deleteDiscussionDialog.message })
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete discussion message</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this discussion message? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteDiscussion} disabled={deleting}>
              {deleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={deleteNotificationDialog.open}
        onOpenChange={(open) =>
          setDeleteNotificationDialog({ open, notification: deleteNotificationDialog.notification })
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete notification</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deleteNotificationDialog.notification?.title}"? This
              action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteNotification} disabled={deleting}>
              {deleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </TeamGate>
  );
}