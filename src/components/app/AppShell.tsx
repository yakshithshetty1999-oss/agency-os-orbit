import { useAgencyAssistant } from "@/lib/agency-assistant/store";
import { OsSwitcher } from "./OsSwitcher";
import { ActivityTracker } from "@/components/team/ActivityTracker";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Bell, Home, Menu, RotateCcw, Search, Hexagon, LogOut, LogIn } from "lucide-react";
import { Bot as BotIcon } from "lucide-react";
import { toast } from "sonner";
import { agencyNav, brandNav } from "./nav";
import { DemoBadge, Avatar, ProfileAvatar } from "./ui-bits";
import { getProfileFirstName, resolveProfileName } from "@/lib/profileIdentity";
import { ThemeToggle, setThemeMode, useThemeMode } from "./theme";
import { useDemo } from "@/lib/demo/store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDemoAccess } from "@/components/demo-access/DemoAccess";
import { demoHome, demoPageAllowed } from "@/lib/demo-access/model";
import { isAgencyOwner } from "@/lib/auth/access";
import { useSessionUser } from "@/components/agency-assistant/useAgencyAI";
import { useCrmAuth } from "@/components/auth/CrmAuth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function SidebarNav({ brand, onNavigate }: { brand: boolean; onNavigate?: () => void }) {
  const path = useRouterState({ select: (r) => r.location.pathname });
  const { slug } = useDemoAccess();
  const auth = useCrmAuth();
  const owner = isAgencyOwner(auth) || slug === "owner";
  const groups = (brand ? brandNav : agencyNav).map(g => ({...g,items:g.items.filter(i=>(!slug || demoPageAllowed(i.to,slug)) && (!i.ownerOnly || owner))})).filter(g=>g.items.length);
  const isActive = (to: string) => (to === "/" || to === "/brand" || to === "/assistant" ? path === to : path === to || path.startsWith(to + "/"));
  const client = useDemo((s) => s.clients.find((c) => c.id === s.brandClientId));
  const agency = useDemo((s) => s.profile.name);
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
        <span className="flex size-7 items-center justify-center rounded-md bg-foreground text-background"><Hexagon className="size-4" /></span>
        <div className="min-w-0 leading-tight">
          <p className="text-sm font-semibold">{brand ? "Brand OS" : "Agency OS"}</p>
          <p className="truncate text-[11px] text-muted-foreground">{brand ? client?.name ?? "Brand" : agency}</p>
        </div>
      </div>
      <nav className="no-scrollbar min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-2 py-4">
        {groups.map((g) => (
          <div key={g.label}>
            <p className="px-2 pb-1 font-mono text-xs font-medium uppercase tracking-widest text-muted-foreground">{g.label}</p>
            {g.items.map((i) => (
              <Link key={i.to} to={i.to} onClick={onNavigate}
                className={cn("relative flex min-h-9 items-center gap-2.5 rounded-md px-2 text-sm text-sidebar-foreground transition-colors hover:bg-sidebar-accent", isActive(i.to) && "bg-sidebar-accent font-medium text-sidebar-accent-foreground", i.highlight && "bg-gradient-to-r from-waitlist-from/22 via-waitlist-via/18 to-waitlist-to/22 font-semibold text-sidebar-accent-foreground hover:from-waitlist-from/32 hover:via-waitlist-via/26 hover:to-waitlist-to/32")}>
                {i.highlight && <span aria-hidden="true" className="absolute inset-y-1 left-0 w-[3px] rounded-full bg-gradient-to-b from-waitlist-from via-waitlist-via to-waitlist-to" />}
                <i.icon className={cn("size-4 text-muted-foreground", isActive(i.to) && "text-primary", i.highlight && "text-waitlist-via")} /><span className={cn("isNew" in i && i.isNew && "font-medium")}>{i.title}</span>
              </Link>
            ))}
          </div>
        ))}
      </nav>
      <div className="shrink-0 border-t p-3"><DemoBadge label="DEMO WORKSPACE" /></div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (r) => r.location.pathname });
  const brand = path === "/brand" || path.startsWith("/brand/");
  const [mobile, setMobile] = useState(false);
  const [cmd, setCmd] = useState(false);
  const navigate = useNavigate();
  const { slug } = useDemoAccess();
  const { user } = useSessionUser();
  const { signOut } = useCrmAuth();
  const auth = useCrmAuth();
  const owner = isAgencyOwner(auth) || slug === "owner";
  const groups = (brand ? brandNav : agencyNav).map(g => ({...g,items:g.items.filter(i=>(!slug || demoPageAllowed(i.to,slug)) && (!i.ownerOnly || owner))})).filter(g=>g.items.length);
  const { alerts, clients, employees, brandClientId, update, reset } = useDemo();
  const unread = alerts.filter((a) => !a.read).length;
  const brandClient = clients.find((c) => c.id === brandClientId);
  const demoUser = employees.find((employee) => employee.role === "Agency Owner") ?? employees[0];
  const profileName = user
    ? resolveProfileName(user.user_metadata?.['display_name'], user.user_metadata?.['full_name'], user.user_metadata?.['name'], user.email?.split("@")[0], "Signed-in user")
    : slug
      ? resolveProfileName(`Demo ${slug}`)
      : resolveProfileName(demoUser?.name, "Agency user");
  const themeMode = useThemeMode();

  useEffect(() => {
    void useAgencyAssistant.persist.rehydrate();
    const k = (e: KeyboardEvent) => { if (e.key === "k" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); setCmd((v) => !v); } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);

  return (
    <div className="flex min-h-screen w-full">
      {!brand && <ActivityTracker />}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r bg-sidebar lg:block"><SidebarNav brand={brand} /></aside>
      <Sheet open={mobile} onOpenChange={setMobile}>
        <SheetContent side="left" safeArea stickyClose stickyCloseOffset={6} className="w-64 overflow-hidden bg-sidebar p-0"><SheetTitle className="sr-only">Navigation</SheetTitle><SidebarNav brand={brand} onNavigate={() => setMobile(false)} /></SheetContent>
      </Sheet>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-0 border-b bg-background/90 px-3 backdrop-blur md:gap-2 md:px-6" style={{ height: "calc(3.5rem + env(safe-area-inset-top, 0px))", paddingTop: "env(safe-area-inset-top, 0px)", paddingLeft: "calc(clamp(0.5rem, 3.125vw, 1.5rem) + env(safe-area-inset-left, 0px))", paddingRight: "calc(clamp(0.5rem, 3.125vw, 1.5rem) + env(safe-area-inset-right, 0px))" }}>
          <Button variant="ghost" size="icon" className="size-10 min-h-10 min-w-10 shrink-0 lg:hidden" onClick={() => setMobile(true)} aria-label="Open navigation"><Menu className="size-4" /></Button>
          <Button variant="ghost" size="sm" className="h-9 min-h-9 w-9 shrink-0 p-0 md:h-9 md:min-h-9 md:w-auto md:gap-1.5 md:px-2" aria-label="Home" title="Home" asChild>
            <Link to={slug ? demoHome(slug) : brand ? "/brand/dashboard" : "/"}><Home className="size-4" /><span className="hidden md:inline">Home</span></Link>
          </Button>
          <button onClick={() => setCmd(true)} className="hidden h-9 min-w-0 flex-1 items-center gap-2 rounded-md border bg-card px-2.5 text-sm text-muted-foreground hover:bg-secondary md:flex md:max-w-sm">
            <Search className="size-3.5 shrink-0" /><span className="truncate">Search pages & clients…</span><kbd className="ml-auto hidden font-mono text-[10px] sm:inline">⌘K</kbd>
          </button>
          <button onClick={() => setCmd(true)} className="mr-3 flex h-10 min-w-10 flex-1 items-center gap-1 rounded-md border bg-card px-1 text-left text-[11px] text-muted-foreground hover:bg-secondary md:hidden" aria-label="Search pages and clients" title="Search pages and clients">
            <Search className="size-4 shrink-0" /><span className="hidden min-w-0 truncate min-[360px]:inline">Search</span>
          </button>
          {(!slug || demoPageAllowed("/brand", slug)) && <div className="hidden shrink-0 md:block"><OsSwitcher /></div>}
          <div className="ml-auto hidden shrink-0 items-center gap-1.5 md:flex">
            {!brand && path !== "/ai" && (!slug || demoPageAllowed("/ai", slug)) && (
              <Button variant="default" size="icon" className="size-9 shrink-0 bg-gradient-to-br from-assistant-from via-assistant-via to-assistant-to text-assistant-foreground hover:opacity-90" aria-label="Open AI assistant" title="Ask AI assistant" asChild>
                <Link to="/ai"><BotIcon className="size-4" /></Link>
              </Button>
            )}
            {brand && (
              <Select value={brandClientId} onValueChange={(v) => update("brandClientId", () => v)}>
                <SelectTrigger className="hidden h-9 w-44 text-sm sm:flex" aria-label="Brand being viewed"><SelectValue /></SelectTrigger>
                <SelectContent>{clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
              </Select>
            )}
            {!brand && (!slug || demoPageAllowed("/alerts", slug)) && (
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="ghost" size="icon" className="relative size-9" aria-label="Notifications">
                    <Bell className="size-4" />{unread > 0 && <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-destructive text-[9px] font-semibold text-destructive-foreground">{unread}</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-80 p-0">
                  <div className="flex items-center justify-between border-b px-3 py-2"><p className="text-sm font-semibold">Notifications</p>
                    <button className="text-xs text-primary" onClick={() => update("alerts", (a) => a.map((x) => ({ ...x, read: true })))}>Mark all read</button></div>
                  <div className="max-h-80 overflow-y-auto">
                    {alerts.slice(0, 6).map((a) => (
                      <button key={a.id} onClick={() => update("alerts", (l) => l.map((x) => (x.id === a.id ? { ...x, read: true } : x)))} className="flex w-full gap-2 border-b px-3 py-2.5 text-left last:border-0 hover:bg-secondary">
                        <span className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", a.read ? "bg-transparent" : "bg-primary")} />
                        <span className="min-w-0"><span className="block truncate text-xs font-medium">{a.title}</span><span className="block truncate text-[11px] text-muted-foreground">{a.detail}</span></span>
                      </button>
                    ))}
                  </div>
                  <Link to="/alerts" className="block border-t px-3 py-2 text-center text-xs font-medium text-primary">Open notification centre</Link>
                </PopoverContent>
              </Popover>
            )}
            <ThemeToggle />
            {user ? <Button variant="ghost" size="icon" className="size-9" aria-label="Sign out" title="Sign out" onClick={() => void signOut()}><LogOut className="size-4"/></Button> : <Button variant="ghost" size="icon" className="size-9" aria-label="Agency sign in" title="Agency sign in" asChild><Link to="/login"><LogIn className="size-4"/></Link></Button>}
            <Button variant="ghost" size="icon" className="size-9" aria-label="Reset demo data" title="Reset demo data" onClick={() => { reset(); toast.success("Demo data reset to defaults"); }}><RotateCcw className="size-4" /></Button>
            <div className="hidden items-center gap-2 pl-1 md:flex">
              <Avatar name={profileName} />
              <div className="leading-tight"><p className="text-xs font-medium">{profileName}</p><p className="text-[10px] text-muted-foreground">{user?.email ?? (slug ? "Demo workspace" : brand ? `Brand user · ${brandClient?.name}` : "Agency Owner")}</p></div>
            </div>
          </div>
          {!brand && (!slug || demoPageAllowed("/ai", slug)) && path !== "/ai" && (
            <Button variant="default" size="icon" className="size-9 min-h-9 min-w-9 shrink-0 bg-gradient-to-br from-assistant-from via-assistant-via to-assistant-to text-assistant-foreground hover:opacity-90 min-[375px]:min-h-10 min-[375px]:min-w-10 md:hidden" aria-label="Open AI assistant" title="Ask AI assistant" asChild>
              <Link to="/ai"><BotIcon className="size-4" /></Link>
            </Button>
          )}
          <Button variant="ghost" size="icon" className="size-9 min-h-9 min-w-9 shrink-0 min-[375px]:min-h-10 min-[375px]:min-w-10 md:hidden" aria-label="Reset demo data" title="Reset demo data" onClick={() => { reset(); toast.success("Demo data reset to defaults"); }}><RotateCcw className="size-4" /></Button>
          {!brand && (!slug || demoPageAllowed("/alerts", slug)) && (
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="relative size-9 min-h-9 min-w-9 shrink-0 min-[375px]:min-h-10 min-[375px]:min-w-10 md:hidden" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}>
                  <Bell className="size-4" />{unread > 0 && <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-destructive text-[9px] font-semibold text-destructive-foreground">{unread}</span>}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-[min(20rem,calc(100vw-2rem))] p-0">
                <div className="flex items-center justify-between border-b px-3 py-2"><p className="text-sm font-semibold">Notifications</p>
                  <button className="text-xs text-primary" onClick={() => update("alerts", (a) => a.map((x) => ({ ...x, read: true })))}>Mark all read</button></div>
                <div className="max-h-80 overflow-y-auto">
                  {alerts.slice(0, 6).map((a) => (
                    <button key={a.id} onClick={() => update("alerts", (l) => l.map((x) => (x.id === a.id ? { ...x, read: true } : x)))} className="flex w-full gap-2 border-b px-3 py-2.5 text-left last:border-0 hover:bg-secondary">
                      <span className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", a.read ? "bg-transparent" : "bg-primary")} />
                      <span className="min-w-0"><span className="block truncate text-xs font-medium">{a.title}</span><span className="block truncate text-[11px] text-muted-foreground">{a.detail}</span></span>
                    </button>
                  ))}
                </div>
                <Link to="/alerts" className="block border-t px-3 py-2 text-center text-xs font-medium text-primary">Open notification centre</Link>
              </PopoverContent>
            </Popover>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="size-10 min-h-10 min-w-10 shrink-0 p-1 md:hidden" aria-label={`Workspace profile for ${profileName}`} title={profileName}>
                <ProfileAvatar name={profileName} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="bottom" sideOffset={8} align="end" collisionPadding={12} className="w-[min(17rem,calc(100vw-1rem))] p-1.5" style={{ maxWidth: "calc(100vw - env(safe-area-inset-left, 0px) - env(safe-area-inset-right, 0px) - 1rem)" }}>
              <div className="flex min-w-0 items-center gap-2 px-2 py-1.5">
                <ProfileAvatar name={profileName} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{getProfileFirstName(profileName)}</p>
                  {user?.email && <p className="truncate text-xs text-muted-foreground">{user.email}</p>}
                </div>
              </div>
              <DropdownMenuSeparator />
              {(!slug || demoPageAllowed("/brand", slug)) && (
                <>
                  <DropdownMenuLabel className="px-2 text-xs text-muted-foreground">Workspace</DropdownMenuLabel>
                  <DropdownMenuRadioGroup value={brand ? "brand" : "agency"} aria-label="Workspace" onValueChange={(value) => { if (value === "brand") void navigate({ to: "/brand/dashboard" }); else if (value === "agency") void navigate({ to: slug ? demoHome(slug) : "/" }); }}>
                    <div className="grid grid-cols-2 gap-1 rounded-md bg-muted p-1">
                      <DropdownMenuRadioItem value="agency" className="min-h-9 justify-center rounded-md px-2 py-1.5 pl-2 text-xs data-[state=checked]:bg-background data-[state=checked]:text-foreground data-[state=checked]:shadow-sm [&>span]:hidden">Agency OS</DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="brand" className="min-h-9 justify-center rounded-md px-2 py-1.5 pl-2 text-xs data-[state=checked]:bg-background data-[state=checked]:text-foreground data-[state=checked]:shadow-sm [&>span]:hidden">Brand OS</DropdownMenuRadioItem>
                    </div>
                  </DropdownMenuRadioGroup>
                  <DropdownMenuSeparator />
                </>
              )}
              <DropdownMenuLabel className="px-2 text-xs text-muted-foreground">Theme</DropdownMenuLabel>
              <DropdownMenuRadioGroup value={themeMode} aria-label="Theme" onValueChange={(value) => { if (value === "light" || value === "dark") setThemeMode(value); }}>
                <div className="grid grid-cols-2 gap-1 rounded-md bg-muted p-1">
                  <DropdownMenuRadioItem value="light" onSelect={(event) => event.preventDefault()} className="min-h-9 justify-center rounded-md px-2 py-1.5 pl-2 text-xs data-[state=checked]:bg-background data-[state=checked]:text-foreground data-[state=checked]:shadow-sm [&>span]:hidden">Light</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="dark" onSelect={(event) => event.preventDefault()} className="min-h-9 justify-center rounded-md px-2 py-1.5 pl-2 text-xs data-[state=checked]:bg-background data-[state=checked]:text-foreground data-[state=checked]:shadow-sm [&>span]:hidden">Dark</DropdownMenuRadioItem>
                </div>
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator />
              <DropdownMenuLabel className="px-2 text-xs text-muted-foreground">Account</DropdownMenuLabel>
              {user ? (
                <DropdownMenuItem className="min-h-11" onSelect={() => { void signOut(); void navigate({ to: "/login", replace: true }); }}><LogOut aria-hidden="true" />Sign Out</DropdownMenuItem>
              ) : (
                <DropdownMenuItem asChild className="min-h-11"><Link to="/login"><LogIn aria-hidden="true" />Sign In</Link></DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        <main className="ds-page-gutter min-w-0 flex-1 py-6 md:py-8" style={{ paddingInlineStart: "calc(var(--ds-page-gutter) + env(safe-area-inset-left, 0px))", paddingInlineEnd: "calc(var(--ds-page-gutter) + env(safe-area-inset-right, 0px))" }}>{children}<div aria-hidden="true" className="pointer-events-none shrink-0" style={{ height: "env(safe-area-inset-bottom, 0px)" }} /></main>
      </div>
      <CommandDialog open={cmd} onOpenChange={setCmd}>
        <CommandInput placeholder="Jump to a page or client…" />
        <CommandList>
          <CommandEmpty>No results.</CommandEmpty>
          {groups.map((g) => (
            <CommandGroup key={g.label} heading={g.label}>
              {g.items.map((i) => <CommandItem key={i.to} onSelect={() => { setCmd(false); navigate({ to: i.to }); }}><i.icon className="size-4" />{i.title}</CommandItem>)}
            </CommandGroup>
          ))}
          {!brand && !slug && (
            <CommandGroup heading="Clients">
              {clients.map((c) => <CommandItem key={c.id} onSelect={() => { setCmd(false); navigate({ to: "/clients/$clientId", params: { clientId: c.id } }); }}>{c.name}</CommandItem>)}
            </CommandGroup>
          )}
        </CommandList>
      </CommandDialog>
    </div>
  );
}