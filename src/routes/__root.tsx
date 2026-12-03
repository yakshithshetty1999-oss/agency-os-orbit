import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  useRouterState,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Hexagon } from "lucide-react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { AppShell } from "@/components/app/AppShell";
import { BrandShell } from "@/components/brand/BrandShell";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { DemoAccessProvider } from "@/components/demo-access/DemoAccess";
import { CrmAuthProvider, useCrmAuth } from "@/components/auth/CrmAuth";
import { CrmLoginPage } from "@/components/auth/CrmLoginPage";
import { BrandAccountProvider, useBrandAccount } from "@/components/brand/account";
import { authorisedHome, canOpenProduct, isBrandPath, isPublicAuthPath } from "@/lib/auth/access";
import { Button } from "@/components/ui/button";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "Agency OS — The operating system for marketing agencies" },
      { name: "description", content: "Agency OS demo: CRM, performance dashboards, audits, approvals, profitability and AI for marketing agencies." },
      { property: "og:title", content: "Agency OS" },
      { property: "og:description", content: "AI-powered marketing agency operating system — interactive demo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
        {/* Apply the saved or system theme before first paint. React is told not
            to mind the class this script adds to <html>. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{var t=localStorage.getItem("agency-os-theme");if(t==="dark"||(!t&&window.matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark");}catch(e){}',
          }}
        />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function AccessNotice({ title, description }: { title: string; description: string }) {
  const auth = useCrmAuth();
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-8">
      <section className="w-full max-w-md rounded-xl border bg-card p-6 text-center">
        <Hexagon className="mx-auto mb-4 size-7 text-primary" />
        <h1 className="text-xl font-semibold">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Button asChild><Link to={authorisedHome(auth)}>{auth.brands.length && !auth.agencies.length ? "Open Brand OS" : auth.agencies.length ? "Open Agency OS" : "Set up Brand OS"}</Link></Button>
          <Button variant="outline" onClick={() => void auth.signOut()}>Sign out</Button>
        </div>
      </section>
    </main>
  );
}

function CrmGate() {
  const auth = useCrmAuth();
  const account = useBrandAccount();
  const path = useRouterState({ select: (r) => r.location.pathname });
  if (isPublicAuthPath(path)) return <Outlet />;
  if (auth.loading || account.loading) return <div className="flex min-h-dvh items-center justify-center bg-background text-sm text-muted-foreground">Validating your CRM OS session…</div>;
  if (!auth.user) return <CrmLoginPage />;
  if (auth.error) return <AccessNotice title="We couldn’t verify your workspace" description="Your account is signed in, but workspace access could not be loaded. Please try again or sign out." />;
  if (!canOpenProduct(path, auth)) {
    const brand = isBrandPath(path);
    return <AccessNotice title={brand ? "Brand OS isn’t available for this account" : "Agency OS isn’t available for this account"} description={brand ? "Your account has no Brand workspace membership. Agency and Brand access are granted separately." : "Your account has no Agency membership. Open an authorised Brand workspace or ask your agency administrator for access."} />;
  }
  const brand = isBrandPath(path);
  return <DemoAccessProvider>{brand ? <BrandShell><Outlet /></BrandShell> : <AppShell><Outlet /></AppShell>}</DemoAccessProvider>;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <CrmAuthProvider>
          <BrandAccountProvider><CrmGate /></BrandAccountProvider>
        </CrmAuthProvider>
        <Toaster position="bottom-right" />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
