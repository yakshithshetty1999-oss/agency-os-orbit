import { useAgencyAssistant } from "@/lib/agency-assistant/store";
import { OsSwitcher } from "./OsSwitcher";
import { ActivityTracker } from "@/components/team/ActivityTracker";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Bell, Home, Menu, RotateCcw, Search, Hexagon, LogOut, LogIn } from "lucide-react";
import { Bot as BotIcon } from "lucide-react";
import { toast } from "sonner";
import { agencyNav, brandNav } from "./nav";
import { DemoBadge, Avatar } from "./ui-bits";
import { ThemeToggle } from "./theme";
import { useDemo } from "@/lib/demo/store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDemoAccess } from "@/components/demo-access/DemoAccess";
import { demoHome, demoPageAllowed } from "@/lib/demo-access/model";
import { useSessionUser } from "@/components/agency-assistant/useAgencyAI";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

function SidebarNav({ brand, onNavigate }: { brand: boolean; onNavigate?: () => void }) {
  const path = useRouterState({ select: (r) => r.location.pathname });
  const { slug } = useDemoAccess();
  const groups = (brand ? brandNav : agencyNav).map(g => ({...g,items:g.items.filter(i=>!slug || demoPageAllowed(i.to,slug))})).filter(g=>g.items.length);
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
                className={cn("flex min-h-9 items-center gap-2.5 rounded-md px-2 text-sm text-sidebar-foreground transition-colors hover:bg-sidebar-accent", isActive(i.to) && "bg-sidebar-accent font-medium text-sidebar-accent-foreground")}>
                <i.icon className={cn("size-4 text-muted-foreground", isActive(i.to) && "text-primary")} /><span className={cn("isNew" in i && i.isNew && "font-medium")}>{i.title}</span>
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
  const queryClient = useQueryClient();
  const groups = (brand ? brandNav : agencyNav).map(g => ({...g,items:g.items.filter(i=>!slug || demoPageAllowed(i.to,slug))})).filter(g=>g.items.length);
  const { alerts, clients, brandClientId, update, reset } = useDemo();
  const unread = alerts.filter((a) => !a.read).length;
  const brandClient = clients.find((c) => c.id === brandClientId);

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
        <SheetContent side="left" safeArea className="w-64 overflow-hidden bg-sidebar p-0"><SheetTitle className="sr-only">Navigation</SheetTitle><SidebarNav brand={brand} onNavigate={() => setMobile(false)} /></SheetContent>
      </Sheet>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/90 px-3 backdrop-blur md:px-6">
          <Button variant="ghost" size="icon" className="size-11 lg:hidden" onClick={() => setMobile(true)} aria-label="Open navigation"><Menu className="size-4" /></Button>
          <Button variant="ghost" size="sm" className="h-9 shrink-0 gap-1.5 px-2" aria-label="Home" title="Home" asChild>
            <Link to={slug ? demoHome(slug) : "/"}><Home className="size-4" /><span className="hidden sm:inline">Home</span></Link>
          </Button>
          <button onClick={() => setCmd(true)} className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-md border bg-card px-2.5 text-sm text-muted-foreground hover:bg-secondary md:max-w-sm">
            <Search className="size-3.5 shrink-0" /><span className="truncate">Search pages & clients…</span><kbd className="ml-auto hidden font-mono text-[10px] sm:inline">⌘K</kbd>
          </button>
          {!slug && <OsSwitcher />}
          <div className="ml-auto flex items-center gap-1.5">
            {!brand && !slug && path !== "/ai" && (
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
            {!brand && !slug && (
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
            {user ? <Button variant="ghost" size="icon" className="size-9" aria-label="Sign out" title="Sign out" onClick={async()=>{await queryClient.cancelQueries();queryClient.clear();await supabase.auth.signOut();void navigate({to:'/agency-login',replace:true});}}><LogOut className="size-4"/></Button> : <Button variant="ghost" size="icon" className="size-9" aria-label="Agency sign in" title="Agency sign in" asChild><Link to="/agency-login"><LogIn className="size-4"/></Link></Button>}
            <Button variant="ghost" size="icon" className="size-9" aria-label="Reset demo data" title="Reset demo data" onClick={() => { reset(); toast.success("Demo data reset to defaults"); }}><RotateCcw className="size-4" /></Button>
            <div className="hidden items-center gap-2 pl-1 md:flex">
              <Avatar name={slug ? `Demo ${slug}` : brand ? (brandClient?.contacts[0]?.name ?? "Brand User") : "Yakshith Shetty"} />
              <div className="leading-tight"><p className="text-xs font-medium">{slug ? `Demo ${slug}` : brand ? brandClient?.contacts[0]?.name : "Yakshith Shetty"}</p><p className="text-[10px] text-muted-foreground">{slug ? 'Orbit Demo Agency' : brand ? `Brand user · ${brandClient?.name}` : "Agency Owner"}</p></div>
            </div>
          </div>
        </header>
        <main className="ds-page-gutter min-w-0 flex-1 py-6 md:py-8">{children}</main>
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
