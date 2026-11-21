import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/brand/AuthPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/login")({
  head: () => brandSeo("Sign In", "Secure Brand OS account sign-in and demo workspace access."),
  component: AuthPage,
});
