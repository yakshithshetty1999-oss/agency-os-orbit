import { useCallback, useState, type Dispatch, type SetStateAction } from "react";
import { useHydrated } from "@tanstack/react-router";
import { useBrandStore } from "@/lib/brand/store";

/**
 * `useState` that survives a refresh and a tab Chrome discarded in the background.
 *
 * Values are kept per browser tab (sessionStorage) and scoped to the signed-in
 * person and the current page, so one account never sees another account's
 * half-written work and the same form on two pages keeps separate drafts.
 * Only plain JSON values belong here: no files, dates or functions.
 */
const PREFIX = "ore:ui:";
let owner = "anon";

/** Called by the auth provider as soon as the signed-in person is known. */
export function setSessionStateOwner(userId: string | null) {
  owner = userId ?? "anon";
}

/** Forget every remembered tab, filter and draft in this browser tab (sign-out). */
export function clearSessionState() {
  if (typeof window === "undefined") return;
  try {
    const store = window.sessionStorage;
    for (let i = store.length - 1; i >= 0; i -= 1) {
      const name = store.key(i);
      if (name?.startsWith(PREFIX)) store.removeItem(name);
    }
  } catch {
    // Storage can be unavailable (private mode); nothing was remembered then.
  }
}

const fullKey = (key: string, workspace: string) =>
  `${PREFIX}${owner}:${workspace}:${window.location.pathname}:${key}`;

function read<T>(name: string, fallback: T): T {
  if (!name) return fallback;
  try {
    const raw = window.sessionStorage.getItem(name);
    if (raw === null) return fallback;
    const parsed = JSON.parse(raw) as { v?: T };
    return parsed && "v" in parsed ? (parsed.v as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(name: string, value: unknown) {
  if (!name) return;
  try {
    window.sessionStorage.setItem(name, JSON.stringify({ v: value }));
  } catch {
    // Quota or private mode: the screen still works, it just is not remembered.
  }
}

const resolve = <T,>(initial: T | (() => T)) =>
  typeof initial === "function" ? (initial as () => T)() : initial;

export function useSessionState<T>(key: string, initial: T | (() => T)): [T, Dispatch<SetStateAction<T>>] {
  const hydrated = useHydrated();
  const workspace = useBrandStore((s) => s.activeId);
  const name = hydrated ? fullKey(key, window.location.pathname.startsWith("/brand/") ? workspace : "agency") : "";
  const [state, setState] = useState(() => ({ name, value: read(name, resolve(initial)) }));
  let current = state;
  // The key changed (another record or page): switch to that record's remembered value.
  if (state.name !== name) {
    current = { name, value: read(name, resolve(initial)) };
    setState(current);
  }
  const set = useCallback<Dispatch<SetStateAction<T>>>((action) => {
    setState((previous) => {
      const value = typeof action === "function" ? (action as (p: T) => T)(previous.value) : action;
      write(previous.name, value);
      return { name: previous.name, value };
    });
  }, []);
  return [current.value, set];
}
