import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/app/ui-bits";
import { supabase } from "@/integrations/supabase/client";
import type { Team } from "./useTeam";

/** Red "NEW" marker so the user can find everything added in this update. */
export function NewMark({ className = "" }: { className?: string }) {
  return <span className={`rounded border border-new px-1 text-[9px] font-semibold uppercase tracking-wider text-new ${className}`}>New</span>;
}
export function NewHeader({ title, description, actions }: { title: string; description: string; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-l-4 border-new pl-3">
      <div><h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-new">{title}<NewMark /></h1><p className="mt-1 max-w-3xl text-sm text-muted-foreground">{description}</p></div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
export function TeamGate({ team, title, children }: { team: Team; title: string; children: ReactNode }) {
  const [name, setName] = useState(""), [busy, setBusy] = useState(false);
  if (team.state === "loading") return <div className="flex items-center gap-2 p-8 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" />Loading your team workspace…</div>;
  if (team.state === "signed-out") return <><NewHeader title={title} description="Your personal team workspace." /><EmptyState title="Sign in to open your team workspace" hint="Tasks, projects and reviews are shared with your agency team and saved to your account." action={<Button asChild size="sm"><Link to="/brand/login">Sign in</Link></Button>} /></>;
  if (team.state === "error") return <><NewHeader title={title} description="" /><EmptyState title="Couldn't load your team" hint={team.error ?? ""} action={<Button size="sm" onClick={() => void team.reload()}>Retry</Button>} /></>;
  if (team.state === "no-agency") return (
    <>
      <NewHeader title={title} description="You're not part of an agency team yet." />
      <div className="mx-auto max-w-md rounded-lg border border-new/40 bg-card p-6">
        <h2 className="font-semibold">Set up your agency team</h2>
        <p className="mt-1 text-sm text-muted-foreground">If a manager invited you, ask them to invite <b>{team.user?.email}</b> and reload. Otherwise create your agency — you'll become the Agency Owner.</p>
        <form className="mt-4 flex gap-2" onSubmit={async (e) => { e.preventDefault(); setBusy(true); const { error } = await supabase.rpc("team_create_agency", { _name: name.trim(), _display_name: (team.user?.user_metadata?.["display_name"] as string | undefined) || team.user?.email?.split("@")[0] || "Owner" }); setBusy(false); if (error) toast.error(error.message); else { toast.success("Agency created"); void team.reload(); } }}>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Agency name" aria-label="Agency name" required minLength={2} />
          <Button disabled={busy || name.trim().length < 2}>{busy && <Loader2 className="animate-spin" />}Create</Button>
        </form>
      </div>
    </>
  );
  return <>{children}</>;
}
