// React hooks for notifications — wraps read/write with state, loading, error, realtime.

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchNotifications, fetchUnreadCount, createNotificationsSubscription } from "./read";
import { markNotificationRead, markAllNotificationsRead } from "./write";
import {
  normalizeNotification,
  classifyNotification,
  type NormalizedNotification,
  type NotificationCategory,
} from "./model";

export type { NormalizedNotification, NotificationCategory };

export interface UseNotificationsState {
  notifications: NormalizedNotification[];
  loading: boolean;
  loaded: boolean;
  error: string | null;
}

export function useNotifications(agencyId: string | undefined, userId: string | undefined) {
  const [state, setState] = useState<UseNotificationsState>({
    notifications: [],
    loading: false,
    loaded: false,
    error: null,
  });
  const [unreadCount, setUnreadCount] = useState(0);
  const request = useRef(0);

  const load = useCallback(
    async (silent = false) => {
      if (!agencyId || !userId) return;
      const requestId = ++request.current;
      if (!silent) setState((s) => ({ ...s, loading: true }));
      setState((s) => ({ ...s, error: null }));

      try {
        const [notificationsResult, unreadResult] = await Promise.all([
          fetchNotifications(agencyId, { userId, limit: 200 }),
          fetchUnreadCount(agencyId, userId),
        ]);
        if (requestId !== request.current) return;

        if (notificationsResult.error) {
          setState((s) => ({
            ...s,
            loading: false,
            loaded: true,
            error: notificationsResult.error?.message ?? "Unable to load notifications.",
          }));
          return;
        }

        const normalized = (notificationsResult.data ?? []).map((notification) => ({
          ...notification,
          category: classifyNotification(notification),
        }));
        setState({
          notifications: normalized,
          loading: false,
          loaded: true,
          error: unreadResult.error?.message ?? null,
        });
        if (!unreadResult.error) setUnreadCount(unreadResult.data ?? 0);
      } catch (error) {
        if (requestId !== request.current) return;
        setState((s) => ({
          ...s,
          loading: false,
          loaded: true,
          error: error instanceof Error ? error.message : String(error),
        }));
      }
    },
    [agencyId, userId],
  );

  useEffect(() => {
    setState((s) => ({ ...s, loaded: false, notifications: [] }));
    setUnreadCount(0);
    void load();

    if (!agencyId || !userId) return;

    const cleanup = createNotificationsSubscription(agencyId, userId, () => void load(true));
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") void load(true);
    }, 30_000);
    const focus = () => void load(true);
    window.addEventListener("focus", focus);

    return () => {
      request.current += 1;
      window.clearInterval(interval);
      window.removeEventListener("focus", focus);
      cleanup();
    };
  }, [load, agencyId, userId]);

  return { ...state, unreadCount, reload: load };
}

// Write hooks
export interface UseMarkReadState {
  marking: boolean;
  error: string | null;
  rlsBlocked: boolean;
}

export function useMarkRead(agencyId: string | undefined, userId: string | undefined) {
  const [state, setState] = useState<UseMarkReadState>({
    marking: false,
    error: null,
    rlsBlocked: false,
  });

  const markRead = useCallback(
    async (notificationId: string) => {
      if (!agencyId || !userId || !notificationId) {
        const result = {
          success: false,
          data: null,
          error: new Error("Missing required parameters"),
          rlsBlocked: false,
        };
        setState({ marking: false, error: result.error.message, rlsBlocked: false });
        return result;
      }

      setState((s) => ({ ...s, marking: true, error: null }));

      let result: Awaited<ReturnType<typeof markNotificationRead>>;
      try {
        result = await markNotificationRead(agencyId, notificationId, userId);
      } catch (error) {
        result = {
          success: false,
          data: null,
          error: error instanceof Error ? error : new Error(String(error)),
          rlsBlocked: false,
        };
      }

      setState({
        marking: false,
        error: result.error?.message ?? null,
        rlsBlocked: result.rlsBlocked,
      });

      return result;
    },
    [agencyId, userId],
  );

  const markAllRead = useCallback(async () => {
    if (!agencyId || !userId) {
      return {
        success: false,
        data: null,
        error: new Error("Missing required parameters"),
        rlsBlocked: false,
      };
    }

    setState((s) => ({ ...s, marking: true, error: null }));

    let result: Awaited<ReturnType<typeof markAllNotificationsRead>>;
    try {
      result = await markAllNotificationsRead(agencyId, userId);
    } catch (error) {
      result = {
        success: false,
        data: null,
        error: error instanceof Error ? error : new Error(String(error)),
        rlsBlocked: false,
      };
    }

    setState({
      marking: false,
      error: result.error?.message ?? null,
      rlsBlocked: result.rlsBlocked,
    });

    return result;
  }, [agencyId, userId]);

  const reset = useCallback(() => {
    setState({ marking: false, error: null, rlsBlocked: false });
  }, []);

  return { ...state, markRead, markAllRead, reset };
}

// Category helpers
export function getCategories(notifications: NormalizedNotification[]): NotificationCategory[] {
  const categories = new Set(notifications.map((n) => classifyNotification(n)));
  return Array.from(categories);
}

export function filterByCategory(
  notifications: NormalizedNotification[],
  category: NotificationCategory | "all",
) {
  if (category === "all") return notifications;
  return notifications.filter((n) => classifyNotification(n) === category);
}
