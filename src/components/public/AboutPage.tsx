import { Layers, Target, Zap } from "lucide-react";
import { ABOUT_AUDIENCES, OPERATING_FLOW } from "./content";
import { PublicEyebrow, PublicPageShell, PublicSectionHeading } from "./PublicPageShell";

const principles = [
  {
    title: "Why OR-E Exists",
    description: "Marketing teams often rely on disconnected tools to manage clients, brands, projects, campaigns, teams and performance. OR-E aims to bring these activities together in one organised operating system.",
    icon: Target,
  },
  {
    title: "Our Mission",
    description: "Make marketing operations more connected, organised and measurable.",
    icon: Zap,
  },
  {
    title: "Our Philosophy",
    description: "Plan → Manage → Execute → Measure → Optimise. A clear operating rhythm for connected marketing work.",
    icon: Layers,
  },
] as const;

export function AboutPage() {
  return (
    <PublicPageShell>
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-12">
        <section className="max-w-4xl py-16 sm:py-24" aria-labelledby="about-hero">
          <PublicEyebrow>About OR-E</PublicEyebrow>
          <h1 id="about-hero" className="mt-6 text-4xl font-semibold leading-[1.08] tracking-[-0.035em] sm:text-5xl lg:text-6xl">
            Marketing Operations Deserve One Connected System.
          </h1>
          <p className="mt-6 max-w-3xl text-base leading-relaxed text-auth-muted sm:text-lg">
            OR-E brings agency operations, brand management, team collaboration and marketing intelligence into one connected workspace.
          </p>
        </section>

        <section className="grid gap-4 border-t border-auth-border/70 py-14 sm:py-20 lg:grid-cols-3" aria-label="OR-E principles">
          {principles.map((principle) => {
            const Icon = principle.icon;
            return (
              <article key={principle.title} className="rounded-2xl border border-auth-border bg-auth-card p-6 sm:p-7">
                <span className="flex size-10 items-center justify-center rounded-xl border border-auth-border bg-auth-input">
                  <Icon aria-hidden="true" className="size-5" strokeWidth={1.5} />
                </span>
                <h2 className="mt-5 text-xl font-semibold">{principle.title}</h2>
                <p className="mt-3 text-sm leading-relaxed text-auth-muted">{principle.description}</p>
              </article>
            );
          })}
        </section>

        <section className="border-t border-auth-border/70 py-14 sm:py-20" aria-labelledby="philosophy-title">
          <PublicSectionHeading id="philosophy-title" title="One Connected Operating Philosophy" description="Each stage has a clear purpose, with the next stage building on the work before it." />
          <ol className="mt-8 grid gap-3 md:grid-cols-5">
            {OPERATING_FLOW.map((step, index) => (
              <li key={step.name} className="rounded-2xl border border-auth-border bg-auth-card p-5">
                <span className="text-xs font-semibold text-auth-subtle">0{index + 1}</span>
                <h3 className="mt-4 text-lg font-semibold">{step.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-auth-muted">{step.description}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="border-t border-auth-border/70 py-14 sm:py-20" aria-labelledby="build-for-title">
          <PublicSectionHeading id="build-for-title" title="Who We Build For" />
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {ABOUT_AUDIENCES.map((audience) => {
              const Icon = audience.icon;
              return (
                <div key={audience.name} className="rounded-2xl border border-auth-border bg-auth-card p-5">
                  <Icon aria-hidden="true" className="size-5 text-auth-muted" strokeWidth={1.5} />
                  <p className="mt-4 text-sm font-medium leading-relaxed">{audience.name}</p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </PublicPageShell>
  );
}
