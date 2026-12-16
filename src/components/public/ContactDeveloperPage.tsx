import { ArrowUpRight, CircleUser, Linkedin, Mail, MessageCircle, Phone, Smartphone, type LucideIcon } from "lucide-react";
import { PublicEyebrow, PublicPageShell } from "./PublicPageShell";
import { cn } from "@/lib/utils";

type ContactRow = {
  label: string;
  value: string;
  href: string;
  icon: LucideIcon;
  external?: boolean;
  accent?: "whatsapp" | "linkedin";
};

const CONTACT_ROWS: readonly ContactRow[] = [
  { label: "Phone", value: "8904450145", href: "tel:+918904450145", icon: Phone },
  { label: "Email", value: "yakshith.shetty99@gmail.com", href: "mailto:yakshith.shetty99@gmail.com", icon: Mail },
  { label: "WhatsApp", value: "Chat with Yakshith Shetty", href: "https://wa.me/918904450145", icon: MessageCircle, external: true, accent: "whatsapp" },
  { label: "LinkedIn", value: "Connect with Yakshith Shetty", href: "https://www.linkedin.com/in/yakshith-shetty-9bb531332/", icon: Linkedin, external: true, accent: "linkedin" },
];

export function ContactDeveloperPage() {
  return (
    <PublicPageShell>
      <div className="mx-auto grid w-full max-w-6xl gap-12 px-5 py-16 sm:px-8 sm:py-24 lg:min-h-[calc(100dvh-4rem)] lg:grid-cols-2 lg:items-center lg:gap-20 lg:px-12">
        <section className="min-w-0" aria-labelledby="contact-hero">
          <PublicEyebrow>Contact Developer</PublicEyebrow>
          <h1 id="contact-hero" className="mt-6 text-4xl font-semibold tracking-[-0.035em] sm:text-5xl">Let&apos;s Connect.</h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-auth-muted sm:text-lg">
            Have a question about OR-E, its development or a potential collaboration? Get in touch directly.
          </p>
        </section>

        <div className="flex min-w-0 w-full max-w-lg flex-col gap-6 lg:justify-self-end">
          <section className="min-w-0 w-full rounded-3xl border border-auth-border bg-auth-card p-5 shadow-auth-card sm:p-7" aria-label="Developer profile">
            <header className="flex items-center gap-4 px-1 pb-6">
              <span className="flex size-14 shrink-0 items-center justify-center rounded-full border border-auth-border-strong bg-auth-input">
                <CircleUser aria-hidden="true" className="size-8 text-auth-foreground" strokeWidth={1.25} />
              </span>
              <div>
                <h2 className="text-xl font-semibold">Yakshith Shetty</h2>
                <p className="mt-1 text-sm text-auth-muted">OR-E Developer</p>
              </div>
            </header>
            <address className="divide-y divide-auth-border border-y border-auth-border not-italic">
              {CONTACT_ROWS.map((row) => {
                const Icon = row.icon;
                return (
                  <a
                    key={row.label}
                    href={row.href}
                    target={row.external ? "_blank" : undefined}
                    rel={row.external ? "noopener noreferrer" : undefined}
                    className="group flex min-h-[76px] items-center gap-3 py-4 transition-colors hover:bg-auth-input/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-auth-ring sm:gap-4"
                  >
                    <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl border border-auth-border bg-auth-input text-auth-muted", row.accent === "whatsapp" && "text-public-whatsapp", row.accent === "linkedin" && "text-public-linkedin")}>
                      <Icon aria-hidden="true" className="size-5" strokeWidth={1.6} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn("block text-xs text-auth-muted", row.accent === "whatsapp" && "text-public-whatsapp", row.accent === "linkedin" && "text-public-linkedin")}>{row.label}</span>
                      <span className="mt-1 block break-words text-sm font-medium text-auth-foreground">{row.value}</span>
                    </span>
                    <ArrowUpRight aria-hidden="true" className="mr-1 size-4 shrink-0 text-auth-subtle transition-colors group-hover:text-auth-foreground" />
                  </a>
                );
              })}
            </address>
          </section>

          <aside
            aria-label="OR-E Mobile App announcement"
            className="relative w-full overflow-hidden rounded-2xl border border-auth-border bg-auth-card p-5 shadow-auth-card sm:p-6"
          >
            <span aria-hidden="true" className="pointer-events-none absolute -top-16 left-1/2 h-32 w-2/3 -translate-x-1/2 rounded-full bg-auth-foreground/10 blur-3xl" />
            <div className="relative grid grid-cols-[auto_minmax(0,1fr)] items-start gap-4 sm:items-center sm:gap-5">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-auth-border-strong bg-auth-input">
                <Smartphone aria-hidden="true" className="size-6 text-auth-foreground" strokeWidth={1.5} />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <h2 className="text-base font-semibold tracking-tight sm:text-lg">OR-E Mobile App</h2>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-public-status/30 bg-public-status/10 px-2.5 py-1 text-xs font-medium text-public-status">
                    <span aria-hidden="true" className="size-1.5 rounded-full bg-public-status" />
                    In Development
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-auth-muted">
                  A mobile app for key OR-E workflows is in progress. Stay tuned for the launch.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </PublicPageShell>
  );
}
