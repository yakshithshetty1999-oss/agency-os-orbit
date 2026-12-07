import { Link, useRouterState } from "@tanstack/react-router";
import { Check, ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { useCrmAuth } from "@/components/auth/CrmAuth";
import { canSwitchTo } from "@/lib/auth/access";
import { useDemoAccess } from "@/components/demo-access/DemoAccess";
import { demoHome, demoPageAllowed } from "@/lib/demo-access/model";

export function OsSwitcher() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const access = useCrmAuth();
  const brand = path === "/brand" || path.startsWith("/brand/");
  const { slug } = useDemoAccess();
  const agencyAllowed = canSwitchTo("agency", access);
  const brandAllowed = canSwitchTo("brand", access) && (!slug || demoPageAllowed("/brand", slug));
  const agencyHome = slug ? demoHome(slug) : "/";
  const item = (active: boolean) =>
    `flex min-h-9 items-center rounded px-2 text-sm font-medium transition-colors ${active ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`;
  return (
    <>
      <div role="group" aria-label="Switch product" className="hidden shrink-0 items-center rounded-md border bg-secondary p-0.5 md:flex">
        {agencyAllowed && <Link to={agencyHome} className={item(!brand)} aria-current={!brand ? "page" : undefined}>Agency OS</Link>}
        {brandAllowed && <Link to="/brand" className={item(brand)} aria-current={brand ? "page" : undefined}>Brand OS</Link>}
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            className="h-11 shrink-0 gap-1 px-2 text-xs md:hidden"
            aria-label={`Current workspace: ${brand ? "Brand OS" : "Agency OS"}. Switch product`}
          >
            <span>{brand ? "Brand" : "Agency"}</span>
            <ChevronDown className="size-3.5" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="min-w-44">
          <DropdownMenuItem asChild className="min-h-11">
            <Link to={agencyHome} aria-current={!brand ? "page" : undefined}>
              {brand ? <span className="size-4" /> : <Check aria-hidden="true" />}
              Agency OS
            </Link>
          </DropdownMenuItem>
          {brandAllowed && (
            <DropdownMenuItem asChild className="min-h-11">
              <Link to="/brand" aria-current={brand ? "page" : undefined}>
                {brand ? <Check aria-hidden="true" /> : <span className="size-4" />}
                Brand OS
              </Link>
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}