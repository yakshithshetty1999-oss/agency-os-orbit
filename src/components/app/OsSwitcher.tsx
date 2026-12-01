import { Link, useRouterState } from "@tanstack/react-router";

export function OsSwitcher() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const brand = path === "/brand" || path.startsWith("/brand/");
  const item = (active: boolean) =>
    `flex min-h-9 items-center rounded px-2 text-sm font-medium transition-colors ${active ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`;
  return (
    <div role="group" aria-label="Switch product" className="flex shrink-0 items-center rounded-md border bg-secondary p-0.5">
      <Link to="/" className={item(!brand)} aria-current={!brand ? "page" : undefined}>Agency OS</Link>
      <Link to="/brand" className={item(brand)} aria-current={brand ? "page" : undefined}>Brand OS</Link>
    </div>
  );
}
