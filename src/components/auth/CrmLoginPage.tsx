import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, Hexagon, LoaderCircle, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { ACTIVE_DEMO_ROLES, demoEmail, demoHome, type DemoSlug } from "@/lib/demo-access/model";
import { signInDemo } from "@/lib/demo-access/accounts.functions";
import { authorisedHome } from "@/lib/auth/access";
import { useCrmAuth } from "./CrmAuth";

export function CrmLoginPage({ mode = "login" }: { mode?: "login" | "forgot" }) {
  const auth = useCrmAuth();
  const navigate = useNavigate();
  const queries = useQueryClient();
  const loginDemo = useServerFn(signInDemo);
  const [slug, setSlug] = useState<DemoSlug | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const forgot = mode === "forgot";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (forgot) {
        const { error: failure } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
        if (failure) throw failure;
        setSent(true);
        return;
      }
      await queries.cancelQueries();
      queries.clear();
      if (slug) {
        const tokens = await loginDemo({ data: { slug } });
        const { error: failure } = await supabase.auth.setSession(tokens);
        if (failure) throw failure;
        await auth.refresh();
        void navigate({ to: demoHome(slug), replace: true });
      } else {
        const { error: failure } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (failure) throw failure;
        const access = await auth.refresh();
        void navigate({ to: authorisedHome(access), replace: true });
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "We couldn’t complete that request. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-8 text-foreground sm:px-6">
      <div className="w-full max-w-md">
        <div className="mb-8 flex items-center justify-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-md bg-foreground text-background"><Hexagon className="size-5" /></span>
          <span className="text-xl font-semibold tracking-tight">CRM OS</span>
        </div>
        <section className="rounded-xl border bg-card p-5 shadow-sm sm:p-7">
          <div className="text-center">
            <h1 className="text-2xl font-semibold tracking-tight">{forgot ? "Reset your password" : "Welcome back"}</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{forgot ? "Enter your registered email and we’ll request a secure recovery link." : "One secure sign-in for your authorised Agency OS and Brand OS workspaces."}</p>
          </div>
          {sent ? (
            <div className="mt-6 rounded-md border bg-accent p-4 text-center">
              <h2 className="text-sm font-semibold">Check your email</h2>
              <p className="mt-2 text-sm text-muted-foreground">If an account exists for that email, a password-reset link has been requested.</p>
              <Button variant="outline" className="mt-4" asChild><Link to="/login">Back to sign in</Link></Button>
            </div>
          ) : (
            <form className="mt-6 space-y-4" onSubmit={submit}>
              <label className="block space-y-1.5 text-sm font-medium">Email
                <Input type="email" required value={email} onChange={(event) => { setEmail(event.target.value); setSlug(null); }} autoComplete="username" placeholder="you@company.com" disabled={busy} />
              </label>
              {!forgot && <label className="block space-y-1.5 text-sm font-medium">Password
                <span className="relative block">
                  <Input type={showPassword ? "text" : "password"} required={!slug} disabled={busy || !!slug} value={slug ? "" : password} placeholder={slug ? "Protected demo password" : "Your password"} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" className="pr-10" />
                  {!slug && <Button type="button" variant="ghost" size="icon" className="absolute right-1 top-1 size-7" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"} title={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</Button>}
                </span>
              </label>}
              {!forgot && <div className="flex justify-end"><Link to="/brand/forgot-password" className="text-xs font-medium text-primary hover:underline">Forgot password?</Link></div>}
              {error && <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full" disabled={busy}>{busy ? <LoaderCircle className="animate-spin" /> : <LockKeyhole />}{busy ? "Please wait…" : forgot ? "Send reset link" : "Sign in"}</Button>
            </form>
          )}
          {!forgot && !sent && <>
            <div className="my-6 flex items-center gap-3 text-[11px] uppercase tracking-wider text-muted-foreground"><span className="h-px flex-1 bg-border" />Demo accounts<span className="h-px flex-1 bg-border" /></div>
            <div className="grid gap-2 sm:grid-cols-2">{ACTIVE_DEMO_ROLES.map((role) => <Button key={role.slug} type="button" disabled={busy} variant={slug === role.slug ? "default" : "outline"} className="h-auto min-h-10 justify-start whitespace-normal px-3 text-left text-xs" onClick={() => { setSlug(role.slug); setEmail(demoEmail(role.slug)); setPassword(""); setError(""); }}>Login as {role.label}</Button>)}</div>
            <p className="mt-3 text-center text-[11px] leading-relaxed text-muted-foreground">Fictional Orbit Demo Agency records. No payments, live integrations or paid AI.</p>
          </>}
        </section>
        <div className="mt-5 flex items-center justify-center gap-4 text-xs text-muted-foreground">
          <Link to="/brand/register" className="hover:text-foreground">Create a Brand account</Link>
          {forgot && <Link to="/login" className="hover:text-foreground">Back to sign in</Link>}
        </div>
      </div>
    </main>
  );
}
