import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/brand/AuthPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/register")({
  head: () => brandSeo("Create Account", "Register your brand account and personal profile."),
  component: () => <AuthPage mode="register" />,
});
