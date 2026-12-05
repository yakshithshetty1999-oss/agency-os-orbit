import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Hexagon, LockKeyhole, Save } from "lucide-react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { useBrandAccount } from "./account";
import { useBrand } from "./useBrand";
import { FormField, Heading, EmptyState } from "./ui";
import { ProfileFields, readProfile } from "./SettingsPages";
import { emptyWorkspace } from "@/lib/brand/data";
import { brandId } from "@/lib/brand/store";
const blankProfile = {
  ...emptyWorkspace().profile,
  name: "",
  website: "",
  industry: "",
  email: "",
  contact: "",
  phone: "",
};
function GoogleMark() {
  return (
    <svg aria-hidden="true" className="size-[18px]" viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}
export function AuthPage({ mode = "login" }: { mode?: "login" | "register" | "forgot" }) {
  const a = useBrandAccount(),
    navigate = useNavigate();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [sent, setSent] = useState(false),
    [logo, setLogo] = useState("");
  const register = mode === "register",
    forgot = mode === "forgot";
  useEffect(() => {
    if (a.user && !forgot && !sent) void navigate({ to: "/brand/onboarding" });
  }, [a.user, forgot, sent, navigate]);
  async function social(provider: "google" | "lovable") {
    setBusy(true);
    setError("");
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: window.location.origin + "/brand/login",
    });
    setBusy(false);
    if (result.error) {
      setError(result.error.message);
      return;
    }
    if (result.redirected) return;
    await a.refresh();
    void navigate({ to: "/brand/onboarding" });
  }
  return (
    <div className="mx-auto w-full max-w-2xl px-5 py-8">
      <div className="mb-7 flex items-center gap-2 text-lg font-semibold">
        <span className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Hexagon className="size-5" />
        </span>
        Brand OS
      </div>
      <h1 className="text-2xl font-semibold">
        {register ? "Create your brand account" : forgot ? "Reset your password" : "Welcome back"}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {register
          ? "Real account identity. A separate demo workspace to explore."
          : forgot
            ? "We’ll email a secure password-reset link."
            : "Sign in to your account, or explore the sample workspace."}
      </p>
      {sent ? (
        <div className="mt-7 rounded-md border bg-accent p-5">
          <h2 className="font-semibold">Check your email</h2>
          <p className="mt-2 text-sm">
            {forgot
              ? "If an account exists, a reset link has been requested. Open it to set a new password."
              : "Confirm your email before signing in. Your personal profile is created automatically."}
          </p>
          <Button variant="outline" className="mt-4" asChild>
            <Link to="/brand/login">Back to sign in</Link>
          </Button>
        </div>
      ) : (
        <form
          className="mt-7 space-y-5"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            const f = new FormData(e.currentTarget),
              email = String(f.get("email")),
              password = String(f.get("password"));
            try {
              if (register) {
                const profile = readProfile(f, blankProfile, logo);
                const { data, error } = await supabase.auth.signUp({
                  email,
                  password,
                  options: {
                    emailRedirectTo: window.location.origin + "/brand/login",
                    data: { display_name: profile.contact },
                  },
                });
                if (error) throw error;
                sessionStorage.setItem("brand-os-onboarding-draft", JSON.stringify(profile));
                if (!data.session) {
                  setSent(true);
                } else {
                  await a.refresh();
                  void navigate({ to: "/brand/onboarding" });
                }
              } else if (forgot) {
                const { error } = await supabase.auth.resetPasswordForEmail(email, {
                  redirectTo: window.location.origin + "/reset-password",
                });
                if (error) throw error;
                setSent(true);
              } else {
                const { error } = await supabase.auth.signInWithPassword({ email, password });
                if (error) throw error;
                await a.refresh();
                void navigate({ to: "/brand/onboarding" });
              }
            } catch (error) {
              setError(error instanceof Error ? error.message : "Could not complete this request");
            } finally {
              setBusy(false);
            }
          }}
        >
          {register ? (
            <ProfileFields profile={blankProfile} logo={logo} setLogo={setLogo} />
          ) : (
            <FormField label="Email">
              <Input name="email" type="email" autoComplete="email" required />
            </FormField>
          )}
          {!forgot && (
            <FormField label="Password">
              <Input
                name="password"
                type="password"
                minLength={register ? 8 : 1}
                autoComplete={register ? "new-password" : "current-password"}
                required
              />
            </FormField>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy
              ? "Please wait…"
              : register
                ? "Create account"
                : forgot
                  ? "Send reset link"
                  : "Sign in"}
            <ArrowRight />
          </Button>
        </form>
      )}
      {!forgot && !sent && (
        <>
          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            or
            <span className="h-px flex-1 bg-border" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Button
              variant="outline"
              className="google-signin h-10"
              disabled={busy}
              onClick={() => void social("google")}
            >
              <GoogleMark />
              Continue with Google
            </Button>
            <Button
              variant="outline"
              className="h-10"
              disabled={busy}
              onClick={() => void social("lovable")}
            >
              <LovableMark />
              Continue with Lovable
            </Button>
          </div>
        </>
      )}
      <div className="mt-5 flex flex-wrap gap-4 text-xs">
        <Link to={register ? "/brand/login" : "/brand/register"} className="text-primary">
          {register ? "Already have an account? Sign in" : "Create an account"}
        </Link>
        {!forgot && (
          <Link to="/brand/forgot-password" className="text-muted-foreground">
            Forgot password?
          </Link>
        )}
        <Link to="/brand/dashboard" className="ml-auto text-primary">
          Explore demo workspace
          <ArrowRight className="ml-1 inline size-3" />
        </Link>
      </div>
    </div>
  );
}
export function OnboardingPage() {
  const b = useBrand(),
    a = useBrandAccount(),
    navigate = useNavigate();
  const [step, setStep] = useState(1),
    [profile, setProfile] = useState(blankProfile),
    [logo, setLogo] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    const stored = sessionStorage.getItem("brand-os-onboarding-draft");
    if (stored) {
      try {
        const p = JSON.parse(stored) as typeof blankProfile;
        setProfile(p);
        setLogo(p.logo);
      } catch {
        sessionStorage.removeItem("brand-os-onboarding-draft");
      }
    } else if (a.profile) {
      setProfile({ ...blankProfile, contact: a.profile.display_name, email: a.user?.email ?? "" });
    }
  }, [a.profile, a.user?.email]);
  return (
    <div className="mx-auto max-w-3xl">
      <Heading
        eyebrow="Brand OS / Onboarding"
        title="Set up your brand workspace"
        description={
          a.user
            ? "Your personal account is saved in Cloud. Workspace setup below is a local demo."
            : "Set up a local demo workspace. Sign in separately to save a personal account."
        }
      />
      <div className="mb-6 flex items-center gap-3 text-xs">
        <span className="rounded bg-accent px-3 py-2 text-primary">1. Brand identity</span>
        <span
          className={
            step === 2 ? "rounded bg-accent px-3 py-2 text-primary" : "text-muted-foreground"
          }
        >
          2. Review & create
        </span>
      </div>
      <form
        className="space-y-5 border-y bg-card p-5"
        key={profile.contact + profile.email}
        onSubmit={async (e) => {
          e.preventDefault();
          const next = readProfile(new FormData(e.currentTarget), profile, logo);
          if (step === 1) {
            setProfile(next);
            setStep(2);
            return;
          }
          if (!a.user) return;
          setBusy(true);
          setError("");
          try {
            const id = brandId("workspace");
            const { error: workspaceError } = await supabase.from("brand_workspaces").insert({ id, name: next.name, owner_id: a.user.id, is_demo: true });
            if (workspaceError) throw workspaceError;
            const { error: memberError } = await supabase.from("brand_members").insert({ workspace_id: id, user_id: a.user.id, role: "Brand Owner", display_name: next.contact });
            if (memberError) throw memberError;
            b.createWorkspace(next, id);
            sessionStorage.removeItem("brand-os-onboarding-draft");
            await a.refresh();
            toast.success("New demo workspace created");
            void navigate({ to: "/brand/dashboard" });
          } catch (failure) {
            setError(failure instanceof Error ? failure.message : "The workspace could not be created.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <ProfileFields profile={profile} logo={logo} setLogo={setLogo} />
        {step === 2 && (
          <div className="rounded-md border bg-accent p-4 text-xs leading-relaxed">
            Your new workspace starts empty. No live accounts, agencies, payments or external
            services will be connected automatically.
          </div>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex justify-between gap-3">
          {step === 2 ? (
            <Button type="button" variant="outline" onClick={() => setStep(1)}>
              Back
            </Button>
          ) : (
            <Button type="button" variant="outline" asChild>
              <Link to="/brand/dashboard">Skip to sample workspace</Link>
            </Button>
          )}
          <Button type="submit" disabled={busy}>
            {busy ? "Creating workspace…" : step === 1 ? "Review workspace" : "Create demo workspace"}
            <ArrowRight />
          </Button>
        </div>
      </form>
    </div>
  );
}
export function ResetPasswordPage() {
  const a = useBrandAccount();
  const [complete, setComplete] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <div className="mx-auto max-w-md px-5 py-10">
      <h1 className="text-2xl font-semibold">Set a new password</h1>
      {complete ? (
        <div className="mt-5">
          <p className="text-sm">Your password has been updated.</p>
          <Button className="mt-4" asChild>
            <Link to="/login">Return to sign in</Link>
          </Button>
        </div>
      ) : !a.recovery || !a.user ? (
        <div className="mt-5">
          <p className="text-sm text-muted-foreground">
            Open a valid recovery link from your email to change your password.
          </p>
          <Button variant="outline" className="mt-4" asChild>
            <Link to="/brand/forgot-password">Request a new reset link</Link>
          </Button>
        </div>
      ) : (
        <form
          className="mt-6 space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            if (f.get("password") !== f.get("confirm")) {
              setError("Passwords do not match");
              return;
            }
            setBusy(true);
            const { error } = await supabase.auth.updateUser({
              password: String(f.get("password")),
            });
            setBusy(false);
            if (error) setError(error.message);
            else {
              await supabase.auth.signOut();
              setComplete(true);
            }
          }}
        >
          <FormField label="New password">
            <Input
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
            />
          </FormField>
          <FormField label="Confirm new password">
            <Input
              name="confirm"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
            />
          </FormField>
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" disabled={busy}>
            {busy ? "Updating…" : "Update password"}
          </Button>
        </form>
      )}
    </div>
  );
}
