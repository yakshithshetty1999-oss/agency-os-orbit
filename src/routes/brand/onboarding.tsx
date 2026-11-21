import { createFileRoute } from "@tanstack/react-router";
import { OnboardingPage } from "@/components/brand/AuthPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/onboarding")({
  head: () => brandSeo("Brand Onboarding", "Create a brand workspace and configure its identity."),
  component: OnboardingPage,
});
