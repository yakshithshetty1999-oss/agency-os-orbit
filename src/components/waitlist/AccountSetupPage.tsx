import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { CheckCircle2, Hexagon, MessageCircle, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { submitAccessRequest } from "@/lib/waitlist/functions";
import {
  INTENDED_USES,
  OPERATIONAL_CHALLENGES,
  OTHER_CHALLENGE,
  WHATSAPP_DISPLAY_NUMBER,
  needsOtherChallenge,
  validateAccessRequest,
  whatsappLink,
  type ValidationErrors,
} from "@/lib/waitlist/model";

const field =
  "h-11 rounded-xl border-violet-400/25 bg-white/5 text-sm text-white placeholder:text-slate-400 focus-visible:border-violet-400 focus-visible:ring-violet-500/30";
const label = "mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-violet-200/70";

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

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-[#07060f] px-4 py-10 text-slate-100 sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-[34rem] w-[46rem] -translate-x-1/2 rounded-full bg-violet-600/25 blur-[110px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-52 right-0 h-[28rem] w-[28rem] rounded-full bg-fuchsia-600/15 blur-[110px]"
      />
      <div className="relative w-full max-w-xl">
        <div className="mb-6 flex items-center justify-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-[0_0_24px_-6px_rgba(139,92,246,0.9)]">
            <Hexagon className="size-5" />
          </span>
          <span className="text-lg font-semibold tracking-tight">OR-E</span>
        </div>

        <section className="rounded-2xl border border-violet-400/20 bg-white/[0.04] p-6 shadow-[0_0_60px_-24px_rgba(139,92,246,0.65)] backdrop-blur sm:p-8">
          {sent ? (
            <div className="text-center">
              <span className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-violet-500/20 text-violet-300">
                <CheckCircle2 className="size-6" />
              </span>
              <h1 className="text-2xl font-semibold tracking-tight text-white">Your request has been received.</h1>
              <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-slate-300">
                Your application is now in the OR-E waitlist. We will review your request and contact you
                by email if your access is approved.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Button asChild variant="outline" className="rounded-xl border-violet-400/30 text-slate-200 hover:bg-violet-500/10">
                  <Link to="/login">Back to sign in</Link>
                </Button>
              </div>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-semibold tracking-tight text-white">Account Setup</h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Request access to OR-E and join the waitlist.
              </p>

              <form className="mt-7 space-y-5" onSubmit={submit} noValidate>
                <div>
                  <label className={label} htmlFor="fullName">Full name</label>
                  <Input
                    id="fullName"
                    name="fullName"
                    className={field}
                    required
                    autoComplete="name"
                    placeholder="Your full name"
                    value={form.fullName}
                    onChange={(event) => set("fullName", event.target.value)}
                  />
                  {errors.fullName && <p className="mt-1 text-xs text-rose-300">{errors.fullName}</p>}
                </div>

                <div>
                  <label className={label} htmlFor="email">Email address</label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    className={field}
                    required
                    autoComplete="email"
                    placeholder="you@company.com"
                    value={form.email}
                    onChange={(event) => set("email", event.target.value)}
                  />
                  {errors.email && <p className="mt-1 text-xs text-rose-300">{errors.email}</p>}
                </div>

                <div>
                  <label className={label} htmlFor="companyName">Company / agency name</label>
                  <Input
                    id="companyName"
                    name="companyName"
                    className={field}
                    autoComplete="organization"
                    placeholder="Optional"
                    value={form.companyName}
                    onChange={(event) => set("companyName", event.target.value)}
                  />
                  {errors.companyName && <p className="mt-1 text-xs text-rose-300">{errors.companyName}</p>}
                </div>

                <div>
                  <label className={label} htmlFor="intendedUse">How do you plan to use OR-E?</label>
                  <select
                    id="intendedUse"
                    name="intendedUse"
                    required
                    className={`${field} w-full appearance-none px-3`}
                    value={form.intendedUse}
                    onChange={(event) => set("intendedUse", event.target.value)}
                  >
                    <option value="">Select an option</option>
                    {INTENDED_USES.map((option) => (
                      <option key={option} value={option} className="bg-[#0d0b1a]">
                        {option}
                      </option>
                    ))}
                  </select>
                  {errors.intendedUse && <p className="mt-1 text-xs text-rose-300">{errors.intendedUse}</p>}
                </div>

                <div>
                  <label className={label} htmlFor="operationalChallenge">
                    What is the biggest operational challenge you want OR-E to solve?
                  </label>
                  <select
                    id="operationalChallenge"
                    name="operationalChallenge"
                    className={`${field} w-full appearance-none px-3`}
                    value={form.operationalChallenge}
                    onChange={(event) => set("operationalChallenge", event.target.value)}
                  >
                    <option value="">Select an option (optional)</option>
                    {OPERATIONAL_CHALLENGES.map((option) => (
                      <option key={option} value={option} className="bg-[#0d0b1a]">
                        {option}
                      </option>
                    ))}
                  </select>
                  {errors.operationalChallenge && (
                    <p className="mt-1 text-xs text-rose-300">{errors.operationalChallenge}</p>
                  )}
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
                    {errors.otherChallenge && <p className="mt-1 text-xs text-rose-300">{errors.otherChallenge}</p>}
                  </div>
                )}

                {failure && (
                  <p role="alert" className="rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
                    {failure}
                  </p>
                )}

                <Button
                  type="submit"
                  disabled={busy}
                  className="h-11 w-full rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 text-white shadow-[0_10px_30px_-12px_rgba(139,92,246,0.9)] hover:from-violet-400 hover:to-purple-500"
                >
                  {busy ? "Sending your request…" : "Request Access"}
                </Button>

                <p className="flex items-start gap-2 text-xs leading-relaxed text-slate-400">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-violet-300/80" />
                  This form does not create an account or a password. An OR-E platform
                  administrator reviews every request before any access is granted.
                </p>
              </form>
            </>
          )}
        </section>

        <section className="mt-6 rounded-2xl border border-violet-400/15 bg-white/[0.03] p-5 text-center">
          <h2 className="text-sm font-semibold text-white">Need faster assistance?</h2>
          <a
            href={whatsappLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/10 text-sm font-medium text-emerald-200 transition-colors hover:bg-emerald-500/20 sm:w-auto sm:px-6"
          >
            <MessageCircle className="size-4" />
            WhatsApp me for access
          </a>
          <p className="mt-3 text-sm text-slate-300">{WHATSAPP_DISPLAY_NUMBER}</p>
        </section>
      </div>
    </main>
  );
}
