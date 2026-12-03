import { Link, useRouterState } from "@tanstack/react-router";
import { useCrmAuth } from "@/components/auth/CrmAuth";
import { canSwitchTo } from "@/lib/auth/access";

export function OsSwitcher() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const access = useCrmAuth();
  const brand = path === "/brand" || path.startsWith("/brand/");
  const agencyAllowed = canSwitchTo("agency", access);
  const brandAllowed = canSwitchTo("brand", access);
  const item = (active: boolean) =>
    `rounded px-2.5 py-1 text-xs font-medium transition-colors ${active ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`;
  return (
    <div role="group" aria-label="Switch product" className="flex shrink-0 items-center rounded-md border bg-secondary p-0.5">
      {agencyAllowed && <Link to="/" className={item(!brand)} aria-current={!brand ? "page" : undefined}>Agency OS</Link>}
      {brandAllowed && <Link to="/brand" className={item(brand)} aria-current={brand ? "page" : undefined}>Brand OS</Link>}
    </div>
  );
}
