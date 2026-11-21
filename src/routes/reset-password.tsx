import { createFileRoute } from "@tanstack/react-router";
import { ResetPasswordPage } from "@/components/brand/AuthPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/reset-password")({
  head: () => brandSeo("Password Recovery", "Secure account password recovery for Brand OS."),
  component: ResetPasswordPage,
});
