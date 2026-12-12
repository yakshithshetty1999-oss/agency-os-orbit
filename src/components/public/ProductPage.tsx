import { Link } from "@tanstack/react-router";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { OPERATING_FLOW, PRODUCT_AUDIENCES, PUBLIC_MODULES } from "./content";
import { PublicEyebrow, PublicPageShell, PublicSectionHeading } from "./PublicPageShell";

const primaryButton =
  "h-11 rounded-full bg-auth-primary px-6 text-sm font-semibold text-auth-primary-foreground shadow-none hover:bg-auth-primary-hover focus-visible:ring-auth-ring focus-visible:ring-offset-auth-background";
const secondaryButton =
  "h-11 rounded-full border-auth-border-strong bg-auth-card px-6 text-sm font-semibold text-auth-foreground shadow-none hover:bg-auth-input hover:text-auth-foreground focus-visible:ring-auth-ring focus-visible:ring-offset-auth-background";

function ProductPreview() {
  return (
    <div className="relative mx-auto w-full max-w-[540px]" aria-hidden="true">
      <div className="absolute -inset-10 rounded-full bg-auth-foreground/[0.035] blur-3xl" />
      <div className="relative overflow-hidden rounded-2xl border border-auth-border bg-auth-card shadow-auth-card">
        <div className="flex items-center justify-between border-b border-auth-border px-4 py-3 sm:px-5">
          <div className="flex gap-1.5">
            <span className="size-2 rounded-full bg-auth-border-strong" />
            <span className="size-2 rounded-full bg-auth-border-strong" />
            <span className="size-2 rounded-full bg-auth-border-strong" />
          </div>
          <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-auth-muted">OR-E workspace</span>
        </div>
        <div className="grid min-h-[310px] sm:grid-cols-[150px_minmax(0,1fr)]">
          <div className="hidden border-r border-auth-border p-4 sm:block">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-auth-subtle">Modules</p>
            <div className="mt-4 space-y-2">
              {PUBLIC_MODULES.map((module) => {
                const Icon = module.icon;
                return (
                  <div key={module.id} className="flex items-center gap-2 rounded-md px-2 py-2 text-[11px] text-auth-muted">
                    <Icon className="size-3.5 shrink-0" strokeWidth={1.5} />
                    <span className="truncate">{module.name}</span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="p-5 sm:p-6">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-auth-subtle">Connected operations</p>
            <h2 className="mt-2 text-lg font-semibold">One operating flow</h2>
            <div className="mt-5 space-y-2.5">
              {OPERATING_FLOW.map((step, index) => (
                <div key={step.name} className="flex items-center gap-3 rounded-xl border border-auth-border bg-auth-input/70 px-3.5 py-3">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-auth-border-strong text-[10px] font-semibold">
                    {index + 1}
                  </span>
                  <span className="text-sm font-medium">{step.name}</span>
                  <Check className="ml-auto size-4 text-auth-muted" strokeWidth={1.5} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProductPage() {
  return (
    <PublicPageShell>
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-12">
        <section className="grid gap-12 py-14 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16 lg:py-24" aria-labelledby="product-hero">
          <div>
            <PublicEyebrow>Product</PublicEyebrow>
            <h1 id="product-hero" className="mt-6 max-w-2xl text-4xl font-semibold leading-[1.08] tracking-[-0.035em] sm:text-5xl xl:text-6xl">
              Run Your Marketing Operations in One Place.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-auth-muted sm:text-lg">
              One connected workspace to manage agencies, brands, teams and marketing operations.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild className={primaryButton}>
                <a href="#capabilities">Explore Product <ArrowRight aria-hidden="true" className="size-4" /></a>
              </Button>
              <Button asChild variant="outline" className={secondaryButton}>
                <Link to="/account-setup">Request Access</Link>
              </Button>
            </div>
          </div>
          <ProductPreview />
        </section>

        <section id="capabilities" className="scroll-mt-24 border-t border-auth-border/70 py-14 sm:py-20" aria-labelledby="capabilities-title">
          <PublicSectionHeading id="capabilities-title" title="Product Capabilities" description="Six connected modules for the work already available across OR-E." />
          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {PUBLIC_MODULES.map((module) => {
              const Icon = module.icon;
              return (
                <article key={module.id} id={module.id} className="scroll-mt-24 rounded-2xl border border-auth-border bg-auth-card p-5 transition-colors hover:border-auth-border-strong sm:p-6">
                  <span className="flex size-10 items-center justify-center rounded-xl border border-auth-border bg-auth-input">
                    <Icon aria-hidden="true" className="size-5" strokeWidth={1.5} />
                  </span>
                  <h3 className="mt-5 text-lg font-semibold">{module.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-auth-muted">{module.description}</p>
                </article>
              );
            })}
          </div>
        </section>

        <section className="border-t border-auth-border/70 py-14 sm:py-20" aria-labelledby="flow-title">
          <PublicSectionHeading id="flow-title" title="How OR-E Works" description="A shared operating flow keeps marketing work connected from planning through optimisation." />
          <ol className="mt-8 grid gap-3 md:grid-cols-5">
            {OPERATING_FLOW.map((step, index) => (
              <li key={step.name} className="relative rounded-2xl border border-auth-border bg-auth-card p-5">
                <span className="text-xs font-semibold text-auth-subtle">0{index + 1}</span>
                <h3 className="mt-4 text-lg font-semibold">{step.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-auth-muted">{step.description}</p>
                {index < OPERATING_FLOW.length - 1 && <ArrowRight aria-hidden="true" className="absolute -right-3 top-1/2 z-10 hidden size-5 -translate-y-1/2 rounded-full border border-auth-border bg-auth-background p-1 text-auth-muted md:block" />}
              </li>
            ))}
          </ol>
        </section>

        <section className="border-t border-auth-border/70 py-14 sm:py-20" aria-labelledby="audience-title">
          <PublicSectionHeading id="audience-title" title="Who OR-E Is For" />
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {PRODUCT_AUDIENCES.map((audience) => {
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

        <section className="pb-14 sm:pb-20" aria-labelledby="product-cta">
          <div className="rounded-3xl border border-auth-border bg-auth-card px-6 py-10 text-center sm:px-10 sm:py-14">
            <h2 id="product-cta" className="text-3xl font-semibold tracking-tight sm:text-4xl">Bring Your Marketing Operations Together.</h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-auth-muted sm:text-base">Request access to OR-E and join the waitlist.</p>
            <Button asChild className={`${primaryButton} mt-7`}>
              <Link to="/account-setup">Request Access <ArrowRight aria-hidden="true" className="size-4" /></Link>
            </Button>
          </div>
        </section>
      </div>
    </PublicPageShell>
  );
}
