import { useAssistantStore } from "@/lib/assistant/store";
import { Bot, ShieldAlert } from "lucide-react";
import { OsSwitcher } from "@/components/app/OsSwitcher";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Bell,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  Hexagon,
  Home,
  LogIn,
  Menu,
  Search,
  LogOut,
  RotateCcw,
  Plus,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandItem,
  CommandGroup,
} from "@/components/ui/command";
import { ThemeToggle } from "@/components/app/theme";
import { Avatar } from "@/components/app/ui-bits";
import { brandNavigation, brandRoutePermission, brandSearchActions } from "@/lib/brand/nav";
import { can } from "@/lib/brand/model";
import { useBrandStore } from "@/lib/brand/store";
import { useBrand } from "./useBrand";
import { BrandActivityTracker } from "./BrandActivityTracker";
import { useBrandAccount, BrandAccountProvider } from "./account";
import { Modal } from "./ui";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
function BrandShellContent({ children }: { children: ReactNode }) {
  const b = useBrand(),
    account = useBrandAccount(),
    navigate = useNavigate(),
    path = useRouterState({ select: (r) => r.location.pathname });
  const [collapsed, setCollapsed] = useState(false),
    [mobile, setMobile] = useState(false),
    [search, setSearch] = useState(false),
    [reset, setReset] = useState(false);
  const auth = [
    "/brand/login",
    "/brand/register",
    "/brand/forgot-password",
    "/brand/reset-password",
    "/reset-password",
  ].includes(path);
  useEffect(() => {
    void useBrandStore.persist.rehydrate();
    void useAssistantStore.persist.rehydrate();
    const key = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setSearch((v) => !v);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const nav = brandNavigation
    .map((g) => ({ ...g, items: g.items.filter((i) => can(b.role, i.permission)) }))
    .filter((g) => g.items.length);
  const sidebar = (mini: boolean) => (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center gap-2.5 border-b px-4">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Hexagon className="size-5" />
        </span>
        {!mini && (
          <Link to="/brand/dashboard" className="text-lg font-semibold">
            Brand OS<span className="ml-1 text-primary">.</span>
          </Link>
        )}
      </div>
      {!mini && (
        <div className="border-b px-3 py-4">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="h-12 w-full justify-start gap-2 px-2.5">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-accent text-xs font-semibold text-primary">
                  {b.workspace.profile.logo ? (
                    <img src={b.workspace.profile.logo} alt="" className="size-7 object-contain" />
                  ) : (
                    b.workspace.profile.name
                      .split(" ")
                      .map((s) => s[0])
                      .join("")
                      .slice(0, 2)
                  )}
                </span>
                <span className="min-w-0 flex-1 text-left">
                  <span className="block truncate text-xs font-semibold">
                    {b.workspace.profile.name}
                  </span>
                  <span className="mt-0.5 block text-[10px] text-muted-foreground">
                    Brand workspace · demo
                  </span>
                </span>
                <ChevronDown className="size-3" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="brand-scope w-64 p-2">
              {b.workspaces.map((w) => (
                <Button
                  key={w.id}
                  variant="ghost"
                  className="w-full justify-start text-xs"
                  onClick={() => {
                    b.setActive(w.id);
                    void navigate({ to: "/brand/dashboard" });
                  }}
                >
                  {w.profile.name}
                  {w.id === b.activeId && <span className="ml-auto text-primary">✓</span>}
                </Button>
              ))}
              <Button variant="outline" className="mt-2 w-full text-xs" asChild>
                <Link to="/brand/onboarding">
                  <Plus />
                  Create demo workspace
                </Link>
              </Button>
            </PopoverContent>
          </Popover>
        </div>
      )}
      <nav className="min-h-0 flex-1 space-y-5 overflow-y-auto px-2 py-4">
        {nav.map((g) => (
          <div key={g.label}>
            {!mini && (
              <p className="mb-1 px-3 text-[9px] font-semibold uppercase text-muted-foreground">
                {g.label}
              </p>
            )}
            {g.items.map((i) => i.soon ? (
              <span key={i.to} title={mini ? `${i.title} — coming soon` : "Coming soon — not available yet"} aria-disabled="true"
                className={cn("mb-0.5 flex cursor-not-allowed items-center gap-2.5 rounded-md px-3 py-2 text-xs text-muted-foreground/70", mini && "justify-center px-2")}>
                <i.icon className="size-4 shrink-0" />
                {!mini && <><span>{i.title}</span><span className="ml-auto rounded border px-1 text-[9px] uppercase">Soon</span></>}
              </span>
            ) : (
              <Link
                key={i.to}
                to={i.to}
                title={mini ? i.title : undefined}
                onClick={() => setMobile(false)}
                className={cn(
                  "relative mb-0.5 flex items-center gap-2.5 rounded-md px-3 py-2 text-xs text-sidebar-foreground transition-colors hover:bg-sidebar-accent",
                  path === i.to && "bg-sidebar-accent font-medium text-primary",
                  mini && "justify-center px-2",
                )}
              >
                <i.icon className="size-4 shrink-0" />
                {!mini && <span>{i.title}</span>}
                {!mini &&
                  i.title === "Approvals" &&
                  b.workspace.approvals.some((a) => a.status === "Pending") && (
                    <span className="ml-auto rounded bg-primary/10 px-1.5 text-[10px] text-primary">
                      {b.workspace.approvals.filter((a) => a.status === "Pending").length}
                    </span>
                  )}
              </Link>
            ))}
          </div>
        ))}
      </nav>
      <div className="shrink-0 border-t p-3">
        <div className={cn("flex items-center gap-2", mini && "flex-col justify-center")}>
          <Avatar name={account.profile?.display_name || b.workspace.profile.contact} />
          {!mini && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold">
                {account.profile?.display_name || b.workspace.profile.contact}
              </p>
              <p className="mt-0.5 text-[10px] text-muted-foreground">
                {account.user ? "Cloud account" : "Demo account"} · {b.role}
              </p>
            </div>
          )}
          <button
            type="button"
            className="hidden shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground lg:inline-flex"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => setCollapsed(!collapsed)}
          >
            {collapsed ? <ChevronsRight className="size-4" /> : <ChevronsLeft className="size-4" />}
          </button>
        </div>
      </div>
    </div>
  );
  if (auth)
    return (
      <div className="brand-scope min-h-screen bg-background text-foreground">
        <div className="fixed right-3 top-3 z-50"><OsSwitcher /></div>
        {children}
      </div>
    );
  return (
    <div className="brand-scope flex min-h-screen w-full bg-background text-foreground">
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 border-r bg-sidebar transition-[width] lg:block",
          collapsed ? "w-16" : "w-60",
        )}
      >
        {sidebar(collapsed)}
      </aside>
      <Sheet open={mobile} onOpenChange={setMobile}>
        <SheetContent side="left" className="brand-scope w-64 bg-sidebar p-0">
          <SheetTitle className="sr-only">Brand OS navigation</SheetTitle>
          {sidebar(false)}
        </SheetContent>
      </Sheet>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/90 px-3 backdrop-blur md:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobile(true)} aria-label="Open Brand OS navigation"><Menu className="size-4" /></Button>
          <Button variant="ghost" size="sm" className="h-8 shrink-0 gap-1.5 px-2" aria-label="Home" title="Home" asChild>
            <Link to="/brand/dashboard"><Home className="size-4" /><span className="hidden sm:inline">Home</span></Link>
          </Button>
          <button onClick={() => setSearch(true)} className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md border bg-card px-2.5 text-sm text-muted-foreground hover:bg-secondary md:max-w-sm">
            <Search className="size-3.5 shrink-0" /><span className="truncate">Search pages & workspace…</span><kbd className="ml-auto hidden font-mono text-[10px] sm:inline">⌘K</kbd>
          </button>
          <OsSwitcher />
          <div className="ml-auto flex items-center gap-1.5">
            {can(b.role, "ai") && !path.startsWith("/brand/ai-assistant/chat") && (
              <Button variant="default" size="icon" className="size-8 shrink-0 bg-gradient-to-br from-assistant-from via-assistant-via to-assistant-to text-assistant-foreground hover:opacity-90" aria-label="Open AI assistant" title="Ask AI assistant" asChild>
                <Link to="/brand/ai-assistant/chat"><Bot className="size-4" /></Link>
              </Button>
            )}
            <Button variant="ghost" size="icon" className="relative size-8" aria-label="Brand notifications" asChild>
              <Link to="/brand/notifications">
                <Bell className="size-4" />
                {b.workspace.notifications.some((n) => !n.read) && (
                  <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-destructive text-[9px] font-semibold text-destructive-foreground">
                    {b.workspace.notifications.filter((n) => !n.read).length}
                  </span>
                )}
              </Link>
            </Button>
            <ThemeToggle />
            {account.user ? (
              <Button variant="ghost" size="icon" className="size-8" aria-label="Sign out" title="Sign out" onClick={async () => {
                await supabase.auth.signOut();
                await account.refresh();
                void navigate({ to: "/brand/login" });
              }}><LogOut className="size-4" /></Button>
            ) : (
              <Button variant="ghost" size="icon" className="size-8" aria-label="Brand sign in" title="Brand sign in" asChild><Link to="/brand/login"><LogIn className="size-4" /></Link></Button>
            )}
            <Button variant="ghost" size="icon" className="size-8" aria-label="Reset demo data" title="Reset demo data" onClick={() => setReset(true)}><RotateCcw className="size-4" /></Button>
            <div className="hidden items-center gap-2 pl-1 md:flex">
              <Avatar name={account.profile?.display_name || b.workspace.profile.contact} />
              <div className="leading-tight">
                <p className="text-xs font-medium">{account.profile?.display_name || b.workspace.profile.contact}</p>
                <p className="text-[10px] text-muted-foreground">{b.role} · {b.workspace.profile.name}</p>
              </div>
            </div>
          </div>
        </header>
        <BrandActivityTracker workspaceId={b.activeId} actor={account.profile?.display_name || b.workspace.profile.contact} role={b.role} />
        <main className={cn("mx-auto px-4 py-6 sm:px-6 lg:px-8", !path.startsWith("/brand/ai-assistant/chat") && "max-w-[1600px]")} key={b.activeId}>
          {(() => { const need = brandRoutePermission(path); return need && !can(b.role, need) ? (
            <div className="mx-auto mt-16 max-w-md rounded-lg border bg-card p-6 text-center">
              <ShieldAlert className="mx-auto mb-2 size-6 text-muted-foreground" />
              <h1 className="text-base font-semibold">You don't have access to this page</h1>
              <p className="mt-1 text-sm text-muted-foreground">Your role ({b.role}) in this workspace can't open this area. Ask a brand administrator for access.</p>
              <Link to="/brand/dashboard" className="mt-4 inline-block text-sm text-primary underline">Go to Business Overview</Link>
            </div>
          ) : children; })()}
        </main>
      </div>
      <CommandDialog open={search} onOpenChange={setSearch}>
        <CommandInput placeholder="Search Brand OS pages…" />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          {can(b.role, "ai") && (
            <CommandGroup heading="Actions">
              {brandSearchActions.filter((x) => can(b.role, x.permission)).map((x) => (
                <CommandItem
                  key={x.title}
                  value={`${x.title} ${x.keywords}`}
                  onSelect={() => {
                    setSearch(false);
                    void navigate({ to: x.to, search: x.search as never });
                  }}
                >
                  <x.icon />
                  {x.title}
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {nav.map((g) => (
            <CommandGroup key={g.label} heading={g.label}>
              {g.items.filter((i) => !i.soon).map((i) => (
                <CommandItem
                  key={i.to}
                  onSelect={() => {
                    setSearch(false);
                    void navigate({ to: i.to });
                  }}
                >
                  <i.icon />
                  {i.title}
                </CommandItem>
              ))}
            </CommandGroup>
          ))}
        </CommandList>
      </CommandDialog>
      <Modal
        open={reset}
        onOpenChange={setReset}
        title="Reset Brand OS demo?"
        description="This removes local demo changes and new demo workspaces. Your Cloud account and Agency OS remain untouched."
      >
        <Button
          variant="destructive"
          onClick={() => {
            b.reset();
            setReset(false);
            void navigate({ to: "/brand/dashboard" });
            toast.success("Brand OS demo reset");
          }}
        >
          Reset demo workspace
        </Button>
      </Modal>
    </div>
  );
}
export function BrandShell({ children }: { children: ReactNode }) {
  return (
    <BrandAccountProvider>
      <BrandShellContent>{children}</BrandShellContent>
    </BrandAccountProvider>
  );
}
