import type { ReactNode } from "react";
import { AuthLighting } from "@/components/auth/OrEAuthVisuals";
import { PublicNavigation } from "./PublicNavigation";
import { cn } from "@/lib/utils";

export function PublicPageShell({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <main className={cn("public-site auth-scene relative min-h-dvh overflow-x-hidden bg-auth-background text-auth-foreground", className)}>
      <AuthLighting />
      <PublicNavigation />
      <div className="relative z-10 pt-16">{children}</div>
    </main>
  );
}

export function PublicEyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="inline-flex rounded-full border border-auth-border bg-auth-card px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-auth-muted">
      {children}
    </p>
  );
}

export function PublicSectionHeading({ id, title, description }: { id?: string; title: string; description?: string }) {
  return (
    <div className="max-w-2xl">
      <h2 id={id} className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h2>
      {description && <p className="mt-3 text-sm leading-relaxed text-auth-muted sm:text-base">{description}</p>}
    </div>
  );
}
