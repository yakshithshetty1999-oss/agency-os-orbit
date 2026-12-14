import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, ChevronDown, Info, LoaderCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { submitAccessRequest } from "@/lib/waitlist/functions";
import {
  INTENDED_USES,
  OPERATIONAL_CHALLENGES,
  WHATSAPP_DISPLAY_NUMBER,
  needsOtherChallenge,
  validateAccessRequest,
  whatsappLink,
  type ValidationErrors,
} from "@/lib/waitlist/model";
import { AuthLighting, OrELogo } from "@/components/auth/OrEAuthVisuals";
import { AuthBackButton } from "@/components/auth/AuthBackButton";

const field =
  "h-11 w-full rounded-xl border-auth-border bg-auth-input px-4 text-sm text-auth-foreground shadow-none placeholder:text-auth-muted focus-visible:border-auth-border-strong focus-visible:ring-auth-ring/30 focus-visible:ring-offset-auth-card";
const label = "mb-2 block text-sm font-medium text-auth-foreground";
const steps = ["Request Access", "Review", "Account Setup"];

function WhatsAppIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-8 shrink-0" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0 0 20.464 3.488" />
    </svg>
  );
}

function AccessProgress() {
  return (
    <ol className="mt-4 flex items-start justify-center sm:mt-7" aria-label="Access request progress">
      {steps.map((step, index) => (
        <li key={step} className="flex items-start">
          <div className="flex w-[76px] flex-col items-center gap-2 text-center sm:w-[104px]">
            <span className={`flex size-8 items-center justify-center rounded-full border text-xs font-semibold ${index === 0 ? "border-auth-primary bg-auth-primary text-auth-primary-foreground" : "border-auth-border-strong bg-auth-card text-auth-foreground"}`}>
              {index + 1}
            </span>
            <span className="text-xs font-medium text-auth-foreground">{step}</span>
          </div>
          {index < steps.length - 1 && <ArrowRight aria-hidden="true" className="-mx-3 mt-2 h-4 w-12 text-auth-subtle sm:-mx-1 sm:w-16" strokeWidth={1} />}
        </li>
      ))}
    </ol>
  );
}

/** Central Account Setup. This is a waitlist application, not a registration form:
 * submitting it never creates an account, a password, a session or a membership. */
export function AccountSetupPage() {
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    companyName: "",
    intendedUse: "",
    operationalChallenge: "",
    otherChallenge: "",
  });
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [failure, setFailure] = useState("");
  const set = (key: keyof typeof form, value: string) => {
    setForm((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => ({ ...previous, [key]: undefined }));
  };

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setFailure("");
    const outcome = validateAccessRequest(form);
    if (!outcome.ok) {
      setErrors(outcome.errors);
      setBusy(false);
      return;
    }
    try {
      const result = await submitAccessRequest({
        data: {
          fullName: outcome.value.fullName,
          email: outcome.value.email,
          companyName: outcome.value.companyName,
          intendedUse: outcome.value.intendedUse,
          operationalChallenge: outcome.value.operationalChallenge ?? "",
          otherChallenge: outcome.value.otherChallenge ?? "",
        },
      });
      if (!result.ok) throw new Error(result.error);
      setSent(true);
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "We couldn't submit your request. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const whatsappCard = (
    <a
      href={whatsappLink()}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center justify-center gap-4 rounded-xl border border-auth-border-strong bg-auth-card px-4 py-3 text-auth-foreground transition-colors hover:bg-auth-input focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-auth-ring"
    >
      <WhatsAppIcon />
      <span aria-hidden="true" className="h-8 w-px bg-auth-divider" />
      <span className="text-left">
        <span className="block text-xs font-medium text-auth-muted">WhatsApp me for access</span>
        <span className="mt-0.5 block text-lg font-semibold tracking-wide">{WHATSAPP_DISPLAY_NUMBER}</span>
      </span>
    </a>
  );

  return (
    <main className="auth-scene auth-access relative min-h-dvh overflow-x-hidden bg-auth-background px-4 py-8 text-auth-foreground sm:px-6 sm:py-10">
      <AuthLighting />
      <div className="relative z-20 mb-4 w-fit"><AuthBackButton /></div>
      <div className="relative z-10 mx-auto w-full max-w-[600px]">
        <div className="flex flex-col items-center">
          <OrELogo className="w-[280px] max-w-full sm:w-[320px]" />
          <AccessProgress />
        </div>

        <header className="mt-5 text-center sm:mt-8">
          <h1 className="text-3xl font-semibold tracking-tight">Account Setup</h1>
          <p className="mt-2 text-sm leading-relaxed text-auth-muted sm:text-base">Request access to OR-E and join the waitlist.</p>
        </header>

        <section className="mt-5 rounded-2xl border border-auth-border bg-auth-card p-5 shadow-auth-card sm:p-7">
          {sent ? (
            <div className="py-4 text-center">
              <span className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full border border-auth-border-strong bg-auth-input text-auth-foreground">
                <CheckCircle2 className="size-6" />
              </span>
              <h2 className="text-2xl font-semibold tracking-tight">Your request has been received.</h2>
              <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-auth-muted">
                Your application is now in the OR-E waitlist. We will review your request and contact you
                by email if your access is approved.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Button asChild variant="outline" className="rounded-full border-auth-border bg-auth-card text-auth-foreground hover:bg-auth-input hover:text-auth-foreground">
                  <Link to="/login">Back to sign in</Link>
                </Button>
              </div>
              <div className="mt-6">{whatsappCard}</div>
            </div>
          ) : (
            <form onSubmit={submit} noValidate>
              <div className="space-y-4">
                <div>
                  <label className={label} htmlFor="fullName">Full name <span aria-hidden="true">*</span></label>
                  <Input
                    id="fullName"
                    name="fullName"
                    aria-label="Full name"
                    className={field}
                    required
                    autoComplete="name"
                    placeholder="Your full name"
                    value={form.fullName}
                    onChange={(event) => set("fullName", event.target.value)}
                  />
                  {errors.fullName && <p className="mt-1.5 text-xs text-auth-error">{errors.fullName}</p>}
                </div>

                <div>
                  <label className={label} htmlFor="email">Email address <span aria-hidden="true">*</span></label>
                  <Input
                    id="email"
                    name="email"
                    aria-label="Email address"
                    type="email"
                    className={field}
                    required
                    autoComplete="email"
                    placeholder="you@company.com"
                    value={form.email}
                    onChange={(event) => set("email", event.target.value)}
                  />
                  {errors.email && <p className="mt-1.5 text-xs text-auth-error">{errors.email}</p>}
                </div>

                <div>
                  <label className={label} htmlFor="companyName">Company / Agency name <span aria-hidden="true">(optional)</span></label>
                  <Input
                    id="companyName"
                    name="companyName"
                    aria-label="Company / agency name"
                    className={field}
                    autoComplete="organization"
                    placeholder="e.g. Orbit Agency"
                    value={form.companyName}
                    onChange={(event) => set("companyName", event.target.value)}
                  />
                  {errors.companyName && <p className="mt-1.5 text-xs text-auth-error">{errors.companyName}</p>}
                </div>

                <div>
                  <label className={label} htmlFor="intendedUse">How do you plan to use OR-E? <span aria-hidden="true">*</span></label>
                  <div className="relative">
                    <select
                      id="intendedUse"
                      name="intendedUse"
                      aria-label="How do you plan to use OR-E?"
                      required
                      className={`${field} appearance-none pr-10`}
                      value={form.intendedUse}
                      onChange={(event) => set("intendedUse", event.target.value)}
                    >
                      <option value="">Select an option</option>
                      {INTENDED_USES.map((option) => (
                        <option key={option} value={option} className="bg-auth-input text-auth-foreground">{option}</option>
                      ))}
                    </select>
                    <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-auth-muted" />
                  </div>
                  {errors.intendedUse && <p className="mt-1.5 text-xs text-auth-error">{errors.intendedUse}</p>}
                </div>

                <div>
                  <label className={label} htmlFor="operationalChallenge">
                    What is the biggest operational challenge you want OR-E to solve? <span aria-hidden="true">(optional)</span>
                  </label>
                  <div className="relative">
                    <select
                      id="operationalChallenge"
                      name="operationalChallenge"
                      aria-label="What is the biggest operational challenge you want OR-E to solve?"
                      className={`${field} appearance-none pr-10`}
                      value={form.operationalChallenge}
                      onChange={(event) => set("operationalChallenge", event.target.value)}
                    >
                      <option value="">Select an option</option>
                      {OPERATIONAL_CHALLENGES.map((option) => (
                        <option key={option} value={option} className="bg-auth-input text-auth-foreground">{option}</option>
                      ))}
                    </select>
                    <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-auth-muted" />
                  </div>
                  {errors.operationalChallenge && <p className="mt-1.5 text-xs text-auth-error">{errors.operationalChallenge}</p>}
                </div>

                {needsOtherChallenge(form.operationalChallenge) && (
                  <div>
                    <label className={label} htmlFor="otherChallenge">Tell us more</label>
                    <Input
                      id="otherChallenge"
                      name="otherChallenge"
                      className={field}
                      placeholder="Your biggest challenge"
                      value={form.otherChallenge}
                      onChange={(event) => set("otherChallenge", event.target.value)}
                    />
                    {errors.otherChallenge && <p className="mt-1.5 text-xs text-auth-error">{errors.otherChallenge}</p>}
                  </div>
                )}
              </div>

              {failure && (
                <p role="alert" className="mt-4 rounded-xl border border-auth-error/30 bg-auth-error-surface px-4 py-3 text-sm text-auth-error">
                  {failure}
                </p>
              )}

              <Button
                type="submit"
                disabled={busy}
                className="mt-6 h-12 w-full rounded-full bg-auth-primary text-base font-semibold text-auth-primary-foreground shadow-none hover:bg-auth-primary-hover focus-visible:ring-auth-ring focus-visible:ring-offset-auth-card"
              >
                {busy ? <LoaderCircle aria-hidden="true" className="animate-spin" /> : <Send aria-hidden="true" className="size-4" />}
                {busy ? "Sending your request…" : "Request Access"}
              </Button>

              <div className="mt-4">{whatsappCard}</div>

              <p className="mt-5 flex items-start gap-2.5 text-xs leading-relaxed text-auth-muted sm:text-sm">
                <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <span>Your request will be added to the waitlist. We&apos;ll review it and email you if access is approved. Submitting this form does not create an account or password.</span>
              </p>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}
