import * as React from "react";
import { ArrowDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

/** Remembers the desktop history preference without reading storage during SSR. */
export function useCollapsibleHistory(storageKey: string) {
  const [collapsed, setCollapsed] = React.useState(false);
  React.useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(storageKey) === "true");
    } catch {
      // Storage can be unavailable in private browsing; the toggle still works.
    }
  }, [storageKey]);
  const toggle = React.useCallback(() => {
    setCollapsed((value) => {
      try {
        window.localStorage.setItem(storageKey, String(!value));
      } catch {
        // Keep the in-memory preference when storage is unavailable.
      }
      return !value;
    });
  }, [storageKey]);
  return { collapsed, toggle };
}

/** Follows new messages only while the reader is already near the latest message. */
export function useChatScroll(changeKey: number, busy: boolean) {
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const endRef = React.useRef<HTMLDivElement>(null);
  const follow = React.useRef(true);
  const [showLatest, setShowLatest] = React.useState(false);

  React.useEffect(() => {
    if (follow.current) endRef.current?.scrollIntoView({ block: "end" });
  }, [changeKey, busy]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const away = el.scrollHeight - el.scrollTop - el.clientHeight > 96;
    follow.current = !away;
    setShowLatest(away);
  };
  const scrollToLatest = (behavior: ScrollBehavior = "smooth") => {
    follow.current = true;
    setShowLatest(false);
    endRef.current?.scrollIntoView({ block: "end", behavior });
  };
  return { scrollRef, endRef, showLatest, onScroll, scrollToLatest };
}

export function ScrollToLatest({ show, onClick }: { show: boolean; onClick: () => void }) {
  if (!show) return null;
  return (
    <Button
      type="button"
      size="sm"
      variant="secondary"
      className="absolute bottom-3 left-1/2 z-10 -translate-x-1/2 shadow-md"
      onClick={onClick}
      aria-label="Scroll to latest message"
    >
      <ArrowDown />Latest message
    </Button>
  );
}

/** Composer that grows with long messages, capped so it never covers the conversation. */
export const ChatTextarea = React.forwardRef<HTMLTextAreaElement, React.ComponentProps<"textarea">>(
  ({ className, value, ...props }, forwardedRef) => {
    const innerRef = React.useRef<HTMLTextAreaElement>(null);
    React.useImperativeHandle(forwardedRef, () => innerRef.current as HTMLTextAreaElement);
    React.useEffect(() => {
      const el = innerRef.current;
      if (!el) return;
      el.style.height = "auto";
      el.style.height = `${Math.min(Math.max(el.scrollHeight, 44), 160)}px`;
    }, [value]);
    return (
      <Textarea
        ref={innerRef}
        rows={1}
        value={value}
        className={cn("max-h-40 min-h-11 resize-none overflow-y-auto border-0 px-1 shadow-none focus-visible:ring-0", className)}
        {...props}
      />
    );
  },
);
ChatTextarea.displayName = "ChatTextarea";
