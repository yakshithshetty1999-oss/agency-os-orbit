import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { authorisedHome } from "@/lib/auth/access";
import { useCrmAuth } from "./CrmAuth";
import { AuthLighting, OrELogo } from "./OrEAuthVisuals";
import { PublicNavigation } from "@/components/public/PublicNavigation";

const authField =
  "h-12 rounded-full border-auth-border bg-auth-input pl-11 text-sm text-auth-foreground shadow-none placeholder:text-auth-muted focus-visible:border-auth-border-strong focus-visible:ring-auth-ring/30 focus-visible:ring-offset-auth-card";

export function CrmLoginPage({ mode = "login", showBack = false }: { mode?: "login" | "forgot"; showBack?: boolean }) {
  const auth = useCrmAuth();
  const navigate = useNavigate();
  const queries = useQueryClient();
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
      const { error: failure } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (failure) throw failure;
      const access = await auth.refresh();
      void navigate({ to: authorisedHome(access), replace: true });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "We couldn’t complete that request. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-scene auth-login relative min-h-dvh overflow-x-hidden bg-auth-background text-auth-foreground">
      <AuthLighting />
      <PublicNavigation showBack={showBack} />
      <div className="auth-login-content relative z-10 mx-auto flex min-h-dvh w-full max-w-[1500px] items-center px-5 pb-10 pt-32 sm:px-8 sm:pt-24 lg:px-12 lg:py-20 xl:px-16">
        <div className="grid w-full items-center gap-10 lg:grid-cols-[minmax(0,1fr)_1px_minmax(0,1.15fr)] lg:gap-10 xl:gap-16">
          <section className="hidden lg:block mx-auto w-full max-w-[520px] lg:mx-0 lg:pl-[clamp(0rem,2vw,2rem)]" aria-label="OR-E introduction">
            <OrELogo className="w-[290px] max-w-full sm:w-[340px]" />
            <div className="mt-10 sm:mt-14 lg:mt-20">
              <p className="text-3xl font-semibold leading-[1.15] tracking-tight sm:text-4xl xl:text-[44px]">
                The Marketing<br />Operating System
              </p>
              <p className="mt-5 text-base leading-relaxed text-auth-muted sm:text-lg">
                Agency CRM, Brand CRM and an<br className="hidden sm:block" /> AI Marketing Copilot.
              </p>
            </div>
          </section>

          <div aria-hidden="true" className="hidden h-[560px] w-px bg-auth-divider lg:block" />

          <section className="auth-login-card mx-auto w-full max-w-[620px] rounded-[22px] border border-auth-border bg-auth-card p-6 shadow-auth-card sm:p-8 lg:p-9" aria-label={forgot ? "Password recovery" : "Sign in"}>
            <div className="text-center">
              <OrELogo className="mx-auto w-[270px] max-w-full sm:w-[310px]" />
              <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-[34px]">{forgot ? "Reset your password" : "Welcome back"}</h1>
              <p className="mt-2 text-sm leading-relaxed text-auth-muted sm:text-base">
                {forgot ? "Enter your registered email and we’ll request a secure recovery link." : "Sign in to your workspace"}
              </p>
            </div>

            {sent ? (
              <div className="mt-8 rounded-xl border border-auth-border bg-auth-input p-5 text-center">
                <h2 className="text-base font-semibold">Check your email</h2>
                <p className="mt-2 text-sm leading-relaxed text-auth-muted">If an account exists for that email, a password-reset link has been requested.</p>
                <Button variant="outline" className="mt-5 rounded-full border-auth-border bg-auth-card text-auth-foreground hover:bg-auth-input hover:text-auth-foreground" asChild>
                  <Link to="/login">Back to sign in</Link>
                </Button>
              </div>
            ) : (
              <form className="mt-8 space-y-4" onSubmit={submit}>
                <div>
                  <label className="sr-only" htmlFor="login-email">Work email</label>
                  <div className="relative">
                    <Mail aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-auth-muted" strokeWidth={1.5} />
                    <Input
                      id="login-email"
                      type="email"
                      required
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      autoComplete="username"
                      placeholder="Work email"
                      disabled={busy}
                      className={authField}
                    />
                  </div>
                </div>

                {!forgot && (
                  <div>
                    <label className="sr-only" htmlFor="login-password">Password</label>
                    <div className="relative">
                      <LockKeyhole aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-auth-muted" strokeWidth={1.5} />
                      <Input
                        id="login-password"
                        type={showPassword ? "text" : "password"}
                        required
                        disabled={busy}
                        value={password}
                        placeholder="Password"
                        onChange={(event) => setPassword(event.target.value)}
                        autoComplete="current-password"
                        className={`${authField} pr-12`}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="absolute right-1.5 top-1/2 size-9 min-h-9 min-w-9 -translate-y-1/2 rounded-full text-auth-muted hover:bg-auth-input hover:text-auth-foreground"
                        onClick={() => setShowPassword((value) => !value)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        title={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </Button>
                    </div>
                    <div className="mt-3 flex justify-end">
                      <Link to="/brand/forgot-password" className="text-xs font-medium text-auth-foreground underline underline-offset-4 hover:text-auth-muted">Forgot password?</Link>
                    </div>
                  </div>
                )}

                {error && <p role="alert" className="rounded-xl border border-auth-error/30 bg-auth-error-surface px-4 py-3 text-sm text-auth-error">{error}</p>}

                <Button
                  type="submit"
                  className="h-12 w-full rounded-full bg-auth-primary text-base font-semibold text-auth-primary-foreground shadow-none hover:bg-auth-primary-hover focus-visible:ring-auth-ring focus-visible:ring-offset-auth-card"
                  disabled={busy}
                >
                  {busy ? <LoaderCircle aria-hidden="true" className="animate-spin" /> : null}
                  <span>{busy ? "Please wait…" : forgot ? "Send reset link" : "Sign in"}</span>
                  {!busy && <ArrowRight aria-hidden="true" className="size-4" />}
                </Button>
              </form>
            )}

            {!forgot && (
              <>
                <div className="mt-7 flex items-center gap-4" aria-hidden="true">
                  <span className="h-px flex-1 bg-auth-divider" />
                  <span className="text-xs text-auth-muted">or continue with</span>
                  <span className="h-px flex-1 bg-auth-divider" />
                </div>
                <p className="mt-7 text-center text-sm text-auth-muted">
                  Need access to OR-E?{" "}
                  <Link to="/account-setup" className="ml-2 font-medium text-auth-foreground underline underline-offset-4 hover:text-auth-muted">Request access</Link>
                </p>
              </>
            )}

            {forgot && !sent && (
              <p className="mt-7 text-center text-sm text-auth-muted">
                <Link to="/login" className="font-medium text-auth-foreground underline underline-offset-4 hover:text-auth-muted">Back to sign in</Link>
              </p>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

/** Agency sign-in entry: the same page without the Back control. */
export function AgencyLoginPage() {
  return <CrmLoginPage showBack={false} />;
}
