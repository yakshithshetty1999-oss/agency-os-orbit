import * as React from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";

import { cn } from "@/lib/utils";
import { useSessionState } from "@/hooks/useSessionState";

type TabsProps = React.ComponentPropsWithoutRef<typeof TabsPrimitive.Root> & {
  /** Set false for tabs that must always open on their default (e.g. deep links). */
  remember?: boolean;
};

/**
 * Tabs without an owner (`defaultValue` only) remember the open tab per page,
 * so a refresh or a restored browser tab returns to the same sub-tab. Tabs
 * driven by `value` are left to whoever controls them.
 */
const Tabs = React.forwardRef<React.ElementRef<typeof TabsPrimitive.Root>, TabsProps>(
  ({ remember = true, value, defaultValue, onValueChange, ...props }, ref) => {
    const [stored, setStored] = useSessionState<string>(`tabs:${defaultValue ?? ""}`, defaultValue ?? "");
    const local = React.useRef<HTMLDivElement | null>(null);
    const managed = remember && value === undefined && defaultValue !== undefined;
    // A remembered tab that no longer exists (role or data changed) falls back to the default.
    React.useEffect(() => {
      if (!managed || stored === defaultValue) return;
      const active = local.current?.querySelector('[role="tab"][data-state="active"]');
      if (!active) setStored(defaultValue ?? "");
    }, [managed, stored, defaultValue, setStored]);
    const setRef = (node: HTMLDivElement | null) => {
      local.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    };
    if (!managed) {
      return (
        <TabsPrimitive.Root
          ref={setRef}
          {...(value !== undefined ? { value } : {})}
          {...(defaultValue !== undefined ? { defaultValue } : {})}
          {...(onValueChange ? { onValueChange } : {})}
          {...props}
        />
      );
    }
    return (
      <TabsPrimitive.Root
        ref={setRef}
        value={stored}
        onValueChange={(next) => {
          setStored(next);
          onValueChange?.(next);
        }}
        {...props}
      />
    );
  },
);
Tabs.displayName = "Tabs";

const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn(
      "inline-flex h-9 items-center justify-center rounded-lg bg-muted p-1 text-muted-foreground",
      className,
    )}
    {...props}
  />
));
TabsList.displayName = TabsPrimitive.List.displayName;

const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      "inline-flex items-center justify-center whitespace-nowrap rounded-md px-3 py-1 text-sm font-medium ring-offset-background cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow",
      className,
    )}
    {...props}
  />
));
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      "mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
      className,
    )}
    {...props}
  />
));
TabsContent.displayName = TabsPrimitive.Content.displayName;

export { Tabs, TabsList, TabsTrigger, TabsContent };
