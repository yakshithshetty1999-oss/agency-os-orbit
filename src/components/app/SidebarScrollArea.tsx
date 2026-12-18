import { useEffect, useRef, type ReactNode } from "react";

/**
 * Scrollable side-menu list that remembers where the user left it.
 *
 * The offset is kept per browser tab (sessionStorage), so a refresh, a tab
 * Chrome discarded in the background, or the shell re-mounting after a session
 * check all return to the same place instead of jumping to the top.
 * Rows mark themselves with `data-nav-active="true"`; the current page is
 * brought into view when there is nothing saved yet, or when navigation
 * (search, links inside a page) lands on a row that is off screen.
 */
const PREFIX = "ore:sidebar-scroll:";

function readOffset(key: string): number | null {
  try {
    const raw = window.sessionStorage.getItem(PREFIX + key);
    if (raw === null) return null;
    const value = Number(raw);
    return Number.isFinite(value) && value >= 0 ? value : null;
  } catch {
    return null;
  }
}

function writeOffset(key: string, value: number) {
  try {
    window.sessionStorage.setItem(PREFIX + key, String(Math.round(value)));
  } catch {
    // Storage can be unavailable (private mode, quota); the menu still works.
  }
}

function revealActive(el: HTMLElement): boolean {
  const rows = el.querySelectorAll<HTMLElement>('[data-nav-active="true"]');
  const row = rows[rows.length - 1];
  if (!row) return false;
  const box = el.getBoundingClientRect();
  const rect = row.getBoundingClientRect();
  if (rect.top < box.top || rect.bottom > box.bottom) {
    el.scrollTop += rect.top - box.top - (box.height - rect.height) / 2;
  }
  return true;
}

export function SidebarScrollArea({
  storageKey,
  activePath,
  className,
  children,
}: {
  /** One key per menu, so Agency OS and Brand OS keep separate positions. */
  storageKey: string;
  activePath: string;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const lastPath = useRef(activePath);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Until the saved place is reached (rows can arrive after sign-in data
    // loads, and a hidden menu has no height), nothing is written back, so a
    // half-built list can never overwrite the remembered position.
    let pending = true;
    const restore = () => {
      if (!pending || el.clientHeight === 0) return;
      const saved = readOffset(storageKey);
      if (saved === null) {
        if (revealActive(el)) pending = false;
        return;
      }
      el.scrollTop = saved;
      if (Math.abs(el.scrollTop - saved) <= 1) pending = false;
    };
    const takeOver = () => {
      pending = false;
    };
    const onScroll = () => {
      if (!pending) writeOffset(storageKey, el.scrollTop);
    };

    restore();
    el.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("wheel", takeOver, { passive: true });
    el.addEventListener("touchstart", takeOver, { passive: true });
    el.addEventListener("pointerdown", takeOver);
    el.addEventListener("keydown", takeOver);
    const mutations = new MutationObserver(restore);
    mutations.observe(el, { childList: true, subtree: true });
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(restore);
    resize?.observe(el);
    return () => {
      el.removeEventListener("scroll", onScroll);
      el.removeEventListener("wheel", takeOver);
      el.removeEventListener("touchstart", takeOver);
      el.removeEventListener("pointerdown", takeOver);
      el.removeEventListener("keydown", takeOver);
      mutations.disconnect();
      resize?.disconnect();
    };
  }, [storageKey]);

  useEffect(() => {
    if (lastPath.current === activePath) return;
    lastPath.current = activePath;
    const el = ref.current;
    if (el && el.clientHeight > 0) revealActive(el);
  }, [activePath]);

  return (
    <nav ref={ref} className={className}>
      {children}
    </nav>
  );
}
