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
  CircleHelp,
  Hexagon,
  Home,
  Menu,
  Search,
  ArrowLeftRight,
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
import { ThemeToggle, setThemeMode, useThemeMode } from "@/components/app/theme";
import { Avatar, DemoBadge, ProfileAvatar } from "@/components/app/ui-bits";
import { getProfileFirstName, resolveProfileName } from "@/lib/profileIdentity";
import { brandNavigation, brandRoutePermission, brandSearchActions } from "@/lib/brand/nav";
import { can } from "@/lib/brand/model";
import { useBrandStore } from "@/lib/brand/store";
import { useBrand } from "./useBrand";
import { BrandActivityTracker } from "./BrandActivityTracker";
import { useBrandAccount, BrandAccountProvider } from "./account";
import { Modal } from "./ui";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function BrandShellContent({ children }: { children: ReactNode }) {
  const b = useBrand(),
    account = useBrandAccount(),
    navigate = useNavigate(),
    path = useRouterState({ select: (r) => r.location.pathname });
  const [collapsed, setCollapsed] = useState(false),
    [mobile, setMobile] = useState(false),
    [search, setSearch] = useState(false),
    [help, setHelp] = useState(false),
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
  const profileName = resolveProfileName(account.profile?.display_name, account.user?.user_metadata?.display_name, account.user?.user_metadata?.full_name, account.user?.user_metadata?.name, account.user?.email?.split("@")[0], b.workspace.profile.contact, "Brand user");
  const themeMode = useThemeMode();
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
        <div className="shrink-0 border-b px-3 py-4">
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
      <nav className="no-scrollbar min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-2 py-4">
        {nav.map((g) => (
          <div key={g.label}>
            {!mini && (
              <p className="mb-1 px-3 text-xs font-semibold uppercase text-muted-foreground">
                {g.label}
              </p>
            )}
            {g.items.map((i) => i.soon ? (
              <span key={i.to} title={mini ? `${i.title} — coming soon` : "Coming soon — not available yet"} aria-disabled="true"
                className={cn("mb-0.5 flex min-h-9 cursor-not-allowed items-center gap-2.5 rounded-md px-3 text-sm text-muted-foreground/70", mini && "justify-center px-2")}>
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
                  "relative mb-0.5 flex min-h-9 items-center gap-2.5 rounded-md px-3 text-sm text-sidebar-foreground transition-colors hover:bg-sidebar-accent",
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
        <SheetContent side="left" safeArea stickyClose stickyCloseOffset={10} className="brand-scope w-64 overflow-hidden bg-sidebar p-0">
          <SheetTitle className="sr-only">Brand OS navigation</SheetTitle>
          {sidebar(false)}
        </SheetContent>
      </Sheet>
      <div className="min-w-0 flex-1">
        <header
          className="sticky top-0 z-20 flex h-16 items-center gap-0 border-b bg-card px-3 md:gap-2 md:px-6"
          style={{
            height: "calc(4rem + env(safe-area-inset-top, 0px))",
            paddingTop: "env(safe-area-inset-top, 0px)",
            paddingLeft: "calc(clamp(0.5rem, 3.125vw, 1.5rem) + env(safe-area-inset-left, 0px))",
            paddingRight: "calc(clamp(0.5rem, 3.125vw, 1.5rem) + env(safe-area-inset-right, 0px))",
          }}
        >
          <Button
            variant="ghost"
            size="icon"
            className="size-10 min-h-10 min-w-10 shrink-0 lg:hidden"
            aria-label="Open Brand OS navigation"
            onClick={() => setMobile(true)}
          >
            <Menu />
          </Button>
          <Button variant="ghost" size="sm" className="h-9 min-h-9 w-9 shrink-0 p-0 md:h-9 md:min-h-9 md:w-auto md:gap-1.5 md:px-2" aria-label="Home" title="Home" asChild>
            <Link to="/brand/dashboard"><Home className="size-4" /><span className="hidden md:inline">Home</span></Link>
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="mr-3 h-10 min-h-10 min-w-10 flex-1 justify-start gap-1 px-1 text-[11px] text-muted-foreground md:ml-auto md:mr-0 md:h-9 md:min-h-9 md:min-w-0 md:flex-none md:justify-start md:gap-2 md:px-3 md:text-sm xl:w-52"
            onClick={() => setSearch(true)}
            aria-label="Search Brand OS workspace"
            title="Search Brand OS workspace"
          >
            <Search className="size-4" />
            <span className="hidden min-w-0 truncate min-[360px]:inline md:hidden">Search</span>
            <span className="hidden xl:inline">Search workspace…</span>
            <span className="sr-only xl:not-sr-only xl:ml-auto xl:text-[10px]">⌘K</span>
          </Button>
          <div className="hidden shrink-0 md:block"><OsSwitcher /></div>
          <div className="ml-auto hidden shrink-0 items-center gap-1 md:flex">
            {can(b.role, "ai") && !path.startsWith("/brand/ai-assistant/chat") && (
              <Button
                variant="default"
                size="icon"
                className="size-9 shrink-0 bg-gradient-to-br from-assistant-from via-assistant-via to-assistant-to text-assistant-foreground hover:opacity-90"
                aria-label="Open AI assistant"
                title="Ask AI assistant"
                asChild
              >
                <Link to="/brand/ai-assistant/chat">
                  <Bot className="size-4" />
                </Link>
              </Button>
            )}
            <ThemeToggle />
            <Button
              variant="ghost"
              size="icon"
              className="size-9"
              aria-label="Brand notifications"
              asChild
            >
              <Link to="/brand/notifications">
                <Bell />
                {b.workspace.notifications.some((n) => !n.read) && (
                  <span className="absolute mt-[-16px] ml-4 size-1.5 rounded-full bg-primary" />
                )}
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-9"
              aria-label="Brand OS help"
              onClick={() => setHelp(true)}
            >
              <CircleHelp />
            </Button>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="size-9" aria-label="Account menu">
                  <Avatar name={account.profile?.display_name || b.workspace.profile.contact} />
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="brand-scope w-60 p-2">
                <Button variant="ghost" className="w-full justify-start" asChild>
                  <Link to="/brand/settings/profile">Profile & settings</Link>
                </Button>
                <Button variant="ghost" className="w-full justify-start" asChild>
                  <Link to="/">
                    <ArrowLeftRight />
                    Agency OS
                  </Link>
                </Button>
                {account.user ? (
                  <Button
                    variant="ghost"
                    className="w-full justify-start"
                    onClick={async () => {
                      await supabase.auth.signOut();
                      await account.refresh();
                      void navigate({ to: "/brand/login" });
                    }}
                  >
                    <LogOut />
                    Sign out
                  </Button>
                ) : (
                  <Button variant="ghost" className="w-full justify-start" asChild>
                    <Link to="/brand/login">Sign in</Link>
                  </Button>
                )}
                <Button
                  variant="ghost"
                  className="w-full justify-start"
                  onClick={() => setReset(true)}
                >
                  <RotateCcw />
                  Reset Brand OS demo
                </Button>
              </PopoverContent>
            </Popover>
          </div>
          {can(b.role, "ai") ? (
            <Button variant="default" size="icon" className="size-9 min-h-9 min-w-9 shrink-0 bg-gradient-to-br from-assistant-from via-assistant-via to-assistant-to text-assistant-foreground hover:opacity-90 min-[375px]:min-h-10 min-[375px]:min-w-10 md:hidden" aria-label="Open AI assistant" title="Ask AI assistant" asChild>
              <Link to="/brand/ai-assistant/chat"><Bot className="size-4" /></Link>
            </Button>
          ) : (
            <Button variant="default" size="icon" className="size-9 min-h-9 min-w-9 shrink-0 bg-gradient-to-br from-assistant-from via-assistant-via to-assistant-to text-assistant-foreground opacity-60 min-[375px]:min-h-10 min-[375px]:min-w-10 md:hidden" aria-label="AI Assistant unavailable for this role" title="AI Assistant unavailable for this role" disabled>
              <Bot className="size-4" />
            </Button>
          )}
          <Button variant="ghost" size="icon" className="size-9 min-h-9 min-w-9 shrink-0 min-[375px]:min-h-10 min-[375px]:min-w-10 md:hidden" aria-label="Reset Brand OS demo data" title="Reset demo data" onClick={() => setReset(true)}>
            <RotateCcw className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="relative size-9 min-h-9 min-w-9 shrink-0 md:hidden min-[375px]:min-h-10 min-[375px]:min-w-10"
            aria-label={`Brand notifications${b.workspace.notifications.some((n) => !n.read) ? ", unread notifications" : ""}`}
            asChild
          >
            <Link to="/brand/notifications">
              <Bell className="size-4" />
              {b.workspace.notifications.some((n) => !n.read) && (
                <span className="absolute right-2 top-2 size-2 rounded-full bg-primary" />
              )}
            </Link>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="size-10 min-h-10 min-w-10 shrink-0 p-1 md:hidden"
                aria-label={`Workspace profile for ${profileName}`}
                title={profileName}
              >
                <ProfileAvatar name={profileName} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="bottom" sideOffset={8} align="end" collisionPadding={12} className="brand-scope w-[min(17rem,calc(100vw-1rem))] p-1.5" style={{ maxWidth: "calc(100vw - env(safe-area-inset-left, 0px) - env(safe-area-inset-right, 0px) - 1rem)" }}>
              <div className="flex min-w-0 items-center gap-2 px-2 py-1.5">
                <ProfileAvatar name={profileName} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{getProfileFirstName(profileName)}</p>
                </div>
              </div>
              <DropdownMenuGroup className="grid grid-cols-2 gap-1">
                <DropdownMenuItem asChild className="min-h-8 justify-center px-1 text-[11px]">
                  <Link to="/brand/settings/profile">Profile &amp; settings</Link>
                </DropdownMenuItem>
                <DropdownMenuItem className="min-h-8 justify-center px-1 text-[11px]" onSelect={() => setHelp(true)}>
                  <CircleHelp aria-hidden="true" className="size-3.5" />
                  Help
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuLabel className="px-2 text-xs text-muted-foreground">Workspace</DropdownMenuLabel>
              <DropdownMenuRadioGroup value="brand" aria-label="Workspace" onValueChange={(value) => { if (value === "agency") void navigate({ to: "/" }); else if (value === "brand") void navigate({ to: "/brand/dashboard" }); }}>
                <div className="grid grid-cols-2 gap-1 rounded-md bg-muted p-1">
                  <DropdownMenuRadioItem value="agency" className="min-h-9 justify-center rounded-md px-2 py-1.5 pl-2 text-xs data-[state=checked]:bg-background data-[state=checked]:text-foreground data-[state=checked]:shadow-sm [&>span]:hidden">Agency OS</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="brand" className="min-h-9 justify-center rounded-md px-2 py-1.5 pl-2 text-xs data-[state=checked]:bg-background data-[state=checked]:text-foreground data-[state=checked]:shadow-sm [&>span]:hidden">Brand OS</DropdownMenuRadioItem>
                </div>
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator />
              <DropdownMenuLabel className="px-2 text-xs text-muted-foreground">Theme</DropdownMenuLabel>
              <DropdownMenuRadioGroup value={themeMode} aria-label="Theme" onValueChange={(value) => { if (value === "light" || value === "dark") setThemeMode(value); }}>
                <div className="grid grid-cols-2 gap-1 rounded-md bg-muted p-1">
                  <DropdownMenuRadioItem value="light" onSelect={(event) => event.preventDefault()} className="min-h-9 justify-center rounded-md px-2 py-1.5 pl-2 text-xs data-[state=checked]:bg-background data-[state=checked]:text-foreground data-[state=checked]:shadow-sm [&>span]:hidden">Light</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="dark" onSelect={(event) => event.preventDefault()} className="min-h-9 justify-center rounded-md px-2 py-1.5 pl-2 text-xs data-[state=checked]:bg-background data-[state=checked]:text-foreground data-[state=checked]:shadow-sm [&>span]:hidden">Dark</DropdownMenuRadioItem>
                </div>
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator />
              <DropdownMenuLabel className="px-2 text-xs text-muted-foreground">Account</DropdownMenuLabel>
              {account.user ? (
                <DropdownMenuItem
                  className="min-h-11"
                  onSelect={async () => {
                    await supabase.auth.signOut();
                    await account.refresh();
                    void navigate({ to: "/brand/login" });
                  }}
                >
                  <LogOut aria-hidden="true" />
                  Sign Out
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem asChild className="min-h-11">
                  <Link to="/brand/login">Sign In</Link>
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-card px-4 py-2 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <DemoBadge />
            <span className="text-[10px] text-muted-foreground">
              Marketing data & workspace actions are samples · no live sync
            </span>
          </div>
        </div>
        <BrandActivityTracker workspaceId={b.activeId} actor={account.profile?.display_name || b.workspace.profile.contact} role={b.role} />
        <main className={cn("ds-page-gutter mx-auto py-6 md:py-8", !path.startsWith("/brand/ai-assistant/chat") && "max-w-[1600px]")} key={b.activeId} style={{ paddingInlineStart: "calc(var(--ds-page-gutter) + env(safe-area-inset-left, 0px))", paddingInlineEnd: "calc(var(--ds-page-gutter) + env(safe-area-inset-right, 0px))" }}>
          {(() => { const need = brandRoutePermission(path); return need && !can(b.role, need) ? (
            <div className="mx-auto mt-16 max-w-md rounded-lg border bg-card p-6 text-center">
              <ShieldAlert className="mx-auto mb-2 size-6 text-muted-foreground" />
              <h1 className="text-base font-semibold">You don't have access to this page</h1>
              <p className="mt-1 text-sm text-muted-foreground">Your role ({b.role}) in this workspace can't open this area. Ask a brand administrator for access.</p>
              <Link to="/brand/dashboard" className="mt-4 inline-block text-sm text-primary underline">Go to Business Overview</Link>
            </div>
          ) : children; })()}
          <div aria-hidden="true" className="pointer-events-none shrink-0" style={{ height: "env(safe-area-inset-bottom, 0px)" }} />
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
        open={help}
        onOpenChange={setHelp}
        title="Brand OS workspace"
        description="Account identity and personal profiles are saved in Lovable Cloud."
      >
        <p className="text-sm">
          Marketing metrics, agency collaboration, team roles and billing are demo previews saved in
          this browser. External accounts are not connected. Agency OS remains a separate workspace.
        </p>
        <Button variant="outline" asChild>
          <Link to="/brand/settings/integrations">Connection settings</Link>
        </Button>
      </Modal>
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
