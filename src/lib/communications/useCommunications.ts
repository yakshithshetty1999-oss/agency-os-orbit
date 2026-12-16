// React hooks for communications — wraps read.ts with state, loading, error, realtime.

import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchClientMessages,
  fetchTeamMessages,
  fetchTeamAnnouncements,
  fetchTeamMessagesByProject,
  fetchTeamMessagesByTask,
  createClientMessagesSubscription,
  createTeamMessagesSubscription,
  type ClientMessagesFilters,
  type TeamMessagesFilters,
} from "./read";
import {
  normalizeClientMessage,
  normalizeTeamMessage,
  groupClientMessagesByClient,
  type NormalizedClientMessage,
  type NormalizedTeamMessage,
} from "./model";

export function useClientMessages(
  agencyId: string | undefined,
  filters: ClientMessagesFilters = {},
) {
  const { clientId, channel, status, direction, limit, offset } = filters;
  const [messages, setMessages] = useState<NormalizedClientMessage[]>([]);
  const [groups, setGroups] = useState<Map<string, NormalizedClientMessage[]>>(new Map());
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const request = useRef(0);

  const load = useCallback(
    async (silent = false) => {
      if (!agencyId) return;
      const requestId = ++request.current;
      if (!silent) setLoading(true);
      setError(null);

      try {
        const queryFilters: ClientMessagesFilters = {};
        if (clientId !== undefined) queryFilters.clientId = clientId;
        if (channel !== undefined) queryFilters.channel = channel;
        if (status !== undefined) queryFilters.status = status;
        if (direction !== undefined) queryFilters.direction = direction;
        if (limit !== undefined) queryFilters.limit = limit;
        if (offset !== undefined) queryFilters.offset = offset;
        const { data, error: fetchError } = await fetchClientMessages(agencyId, queryFilters);
        if (requestId !== request.current) return;
        if (fetchError) {
          setError(fetchError.message);
          setLoading(false);
          setLoaded(true);
          return;
        }

        const normalized = (data ?? []).map(normalizeClientMessage);
        setMessages(normalized);
        setGroups(groupClientMessagesByClient(normalized));
        setLoaded(true);
        setLoading(false);
      } catch (error) {
        if (requestId !== request.current) return;
        setError(error instanceof Error ? error.message : String(error));
        setLoaded(true);
        setLoading(false);
      }
    },
    [
      agencyId,
      clientId,
      channel,
      status,
      direction,
      limit,
      offset,
    ],
  );

  useEffect(() => {
    setLoaded(false);
    setMessages([]);
    setGroups(new Map());
    void load();

    if (!agencyId) return;
    const cleanup = createClientMessagesSubscription(
      agencyId,
      clientId,
      () => void load(true),
    );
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
  }, [load, agencyId, clientId]);

  return { messages, groups, loading, loaded, error, reload: load };
}

export function useClientConversation(agencyId: string | undefined, clientId: string | undefined) {
  const { messages, groups, loading, loaded, error, reload } = useClientMessages(
    agencyId,
    clientId ? { clientId } : {},
  );
  const conversation = clientId ? (groups.get(clientId) ?? []) : [];
  const latestMessage = clientId ? conversation[conversation.length - 1] : undefined;

  return { conversation, latestMessage, loading, loaded, error, reload };
}

export function useTeamMessages(agencyId: string | undefined, filters: TeamMessagesFilters = {}) {
  const { kind, projectId, taskId, authorId, limit, offset } = filters;
  const [messages, setMessages] = useState<NormalizedTeamMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const request = useRef(0);

  const load = useCallback(
    async (silent = false) => {
      if (!agencyId) return;
      const requestId = ++request.current;
      if (!silent) setLoading(true);
      setError(null);

      try {
        const queryFilters: TeamMessagesFilters = {};
        if (kind !== undefined) queryFilters.kind = kind;
        if (projectId !== undefined) queryFilters.projectId = projectId;
        if (taskId !== undefined) queryFilters.taskId = taskId;
        if (authorId !== undefined) queryFilters.authorId = authorId;
        if (limit !== undefined) queryFilters.limit = limit;
        if (offset !== undefined) queryFilters.offset = offset;
        const { data, error: fetchError } = await fetchTeamMessages(agencyId, queryFilters);
        if (requestId !== request.current) return;
        if (fetchError) {
          setError(fetchError.message);
          setLoading(false);
          setLoaded(true);
          return;
        }

        const normalized = (data ?? []).map(normalizeTeamMessage);
        setMessages(normalized);
        setLoaded(true);
        setLoading(false);
      } catch (error) {
        if (requestId !== request.current) return;
        setError(error instanceof Error ? error.message : String(error));
        setLoaded(true);
        setLoading(false);
      }
    },
    [
      agencyId,
      kind,
      projectId,
      taskId,
      authorId,
      limit,
      offset,
    ],
  );

  useEffect(() => {
    setLoaded(false);
    setMessages([]);
    void load();

    if (!agencyId) return;
    const cleanup = createTeamMessagesSubscription(agencyId, () => void load(true));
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
  }, [load, agencyId]);

  return { messages, loading, loaded, error, reload: load };
}

export function useTeamAnnouncements(agencyId: string | undefined, limit = 50) {
  const [announcements, setAnnouncements] = useState<NormalizedTeamMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const request = useRef(0);

  const load = useCallback(
    async (silent = false) => {
      if (!agencyId) return;
      const requestId = ++request.current;
      if (!silent) setLoading(true);
      setError(null);

      try {
        const { data, error: fetchError } = await fetchTeamAnnouncements(agencyId, limit);
        if (requestId !== request.current) return;
        if (fetchError) {
          setError(fetchError.message);
          setLoading(false);
          setLoaded(true);
          return;
        }

        const normalized = (data ?? []).map(normalizeTeamMessage);
        setAnnouncements(normalized);
        setLoaded(true);
        setLoading(false);
      } catch (error) {
        if (requestId !== request.current) return;
        setError(error instanceof Error ? error.message : String(error));
        setLoaded(true);
        setLoading(false);
      }
    },
    [agencyId, limit],
  );

  useEffect(() => {
    setLoaded(false);
    setAnnouncements([]);
    void load();

    if (!agencyId) return;
    const cleanup = createTeamMessagesSubscription(agencyId, () => void load(true));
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
  }, [load, agencyId]);

  return { announcements, loading, loaded, error, reload: load };
}

export function useProjectMessages(
  agencyId: string | undefined,
  projectId: string | undefined,
  limit = 200,
) {
  const [messages, setMessages] = useState<NormalizedTeamMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const request = useRef(0);

  const load = useCallback(
    async (silent = false) => {
      if (!agencyId || !projectId) return;
      const requestId = ++request.current;
      if (!silent) setLoading(true);
      setError(null);

      try {
        const { data, error: fetchError } = await fetchTeamMessagesByProject(
          agencyId,
          projectId,
          limit,
        );
        if (requestId !== request.current) return;
        if (fetchError) {
          setError(fetchError.message);
          setLoading(false);
          setLoaded(true);
          return;
        }

        const normalized = (data ?? []).map(normalizeTeamMessage);
        setMessages(normalized);
        setLoaded(true);
        setLoading(false);
      } catch (error) {
        if (requestId !== request.current) return;
        setError(error instanceof Error ? error.message : String(error));
        setLoaded(true);
        setLoading(false);
      }
    },
    [agencyId, projectId, limit],
  );

  useEffect(() => {
    setLoaded(false);
    setMessages([]);
    void load();

    if (!agencyId || !projectId) return;
    const cleanup = createTeamMessagesSubscription(agencyId, () => void load(true));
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
  }, [load, agencyId, projectId]);

  return { messages, loading, loaded, error, reload: load };
}

export function useTaskMessages(
  agencyId: string | undefined,
  taskId: string | undefined,
  limit = 200,
) {
  const [messages, setMessages] = useState<NormalizedTeamMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const request = useRef(0);

  const load = useCallback(
    async (silent = false) => {
      if (!agencyId || !taskId) return;
      const requestId = ++request.current;
      if (!silent) setLoading(true);
      setError(null);

      try {
        const { data, error: fetchError } = await fetchTeamMessagesByTask(agencyId, taskId, limit);
        if (requestId !== request.current) return;
        if (fetchError) {
          setError(fetchError.message);
          setLoading(false);
          setLoaded(true);
          return;
        }

        const normalized = (data ?? []).map(normalizeTeamMessage);
        setMessages(normalized);
        setLoaded(true);
        setLoading(false);
      } catch (error) {
        if (requestId !== request.current) return;
        setError(error instanceof Error ? error.message : String(error));
        setLoaded(true);
        setLoading(false);
      }
    },
    [agencyId, taskId, limit],
  );

  useEffect(() => {
    setLoaded(false);
    setMessages([]);
    void load();

    if (!agencyId || !taskId) return;
    const cleanup = createTeamMessagesSubscription(agencyId, () => void load(true));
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
  }, [load, agencyId, taskId]);

  return { messages, loading, loaded, error, reload: load };
}
