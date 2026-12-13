import { useRouter } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

/** History navigation with a useful destination for direct-entry visitors. */
export function AuthBackButton() {
  const router = useRouter();
  return (
    <Button
      type="button"
      variant="ghost"
      className="min-h-11 w-fit shrink-0 rounded-full px-3 text-sm text-auth-muted hover:bg-auth-input hover:text-auth-foreground focus-visible:ring-auth-ring"
      onClick={() => {
        if (router.history.canGoBack()) router.history.back();
        else void router.navigate({ to: "/product" });
      }}
    >
      <ArrowLeft aria-hidden="true" className="size-4" /> Back
    </Button>
  );
}