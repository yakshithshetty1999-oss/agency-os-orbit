import { useEffect, useRef, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowRight, ChevronDown } from "lucide-react";
import { PUBLIC_MODULES } from "./content";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { AuthBackButton } from "@/components/auth/AuthBackButton";

const navItem =
  "inline-flex min-h-10 items-center justify-center whitespace-nowrap rounded-full px-3 text-xs font-medium text-auth-muted transition-colors hover:bg-auth-input hover:text-auth-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-auth-ring sm:px-4 sm:text-sm";

const SIGN_IN_PAGES = ["/login", "/agency-login"];

export function PublicNavigation({ showBack = false }: { showBack?: boolean }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const path = useRouterState({ select: (state) => state.location.pathname });

  const showSignIn = !SIGN_IN_PAGES.includes(path);

  useEffect(() => {
    if (!open) return;

    const closeOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };

    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <header className={cn("absolute inset-x-0 top-0 z-40 px-4 pt-4 sm:px-6 lg:px-8", showBack ? "flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-3" : "flex items-center justify-between gap-2")}>
      {showBack && <AuthBackButton />}
      <div ref={root} className={cn("relative w-fit", showBack && "max-lg:hidden")}>
        <nav aria-label="Public website" className="flex w-fit items-center gap-0.5 sm:gap-1">
          <Button
            ref={button}
            variant="ghost"
            type="button"
            aria-expanded={open}
            aria-controls="product-navigation"
            className={cn(navItem, "gap-1.5", (open || path === "/product") && "bg-auth-input text-auth-foreground")}
            onClick={() => setOpen((value) => !value)}
          >
            Product
            <ChevronDown aria-hidden="true" className={cn("size-3.5 transition-transform", open && "rotate-180")} />
          </Button>
          <Link
            to="/about"
            className={navItem}
            activeProps={{ className: cn(navItem, "bg-auth-input text-auth-foreground") }}
            activeOptions={{ exact: true }}
            onClick={() => setOpen(false)}
          >
            About
          </Link>
          <Link
            to="/contact"
            className={navItem}
            activeProps={{ className: cn(navItem, "bg-auth-input text-auth-foreground") }}
            activeOptions={{ exact: true }}
            onClick={() => setOpen(false)}
          >
            Contact<span className="max-[419px]:sr-only">&nbsp;Developer</span>
          </Link>
        </nav>

        {open && (
          <div
            id="product-navigation"
            aria-label="Product modules"
            className="absolute left-0 top-[calc(100%+0.75rem)] max-h-[calc(100dvh-6rem)] w-[min(23rem,calc(100vw-2rem))] overflow-y-auto rounded-lg border border-auth-border bg-auth-card/95 shadow-auth-card backdrop-blur-xl"
          >
            <div className="divide-y divide-auth-border/60">
              {PUBLIC_MODULES.map((module) => {
                const Icon = module.icon;
                return (
                  <Link
                    key={module.id}
                    to="/product"
                    hash={module.id}
                    onClick={() => setOpen(false)}
                    className="group flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-auth-input focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-auth-ring sm:px-5"
                  >
                    <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border border-auth-border bg-auth-input text-auth-foreground">
                      <Icon aria-hidden="true" className="size-4" strokeWidth={1.6} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-auth-foreground">{module.name}</span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-auth-muted">{module.menuDescription}</span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>
      {showSignIn && (
        <Link
          to="/agency-login"
          className="group inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-auth-primary px-4 text-xs font-semibold text-auth-primary-foreground transition-colors hover:bg-auth-primary-hover focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-auth-ring focus-visible:ring-offset-2 focus-visible:ring-offset-auth-background sm:px-5 sm:text-sm"
        >
          Sign in
          <ArrowRight aria-hidden="true" className="hidden size-3.5 transition-transform group-hover:translate-x-0.5 sm:block" />
        </Link>
      )}
    </header>
  );
}
