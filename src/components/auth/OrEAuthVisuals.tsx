import orELogo from "@/assets/or-e-logo-clean.png.asset.json";
import { cn } from "@/lib/utils";

export function OrELogo({ className }: { className?: string }) {
  return (
    <img
      src={orELogo.url}
      alt="OR-E — The Marketing Operating System"
      className={cn("auth-logo h-auto select-none", className)}
      draggable={false}
    />
  );
}

export function AuthLighting() {
  return (
    <div aria-hidden="true" className="auth-lighting">
      <span className="auth-arc auth-arc-top" />
      <span className="auth-arc auth-arc-bottom" />
    </div>
  );
}
