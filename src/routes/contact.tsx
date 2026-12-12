import { createFileRoute } from "@tanstack/react-router";
import { ContactDeveloperPage } from "@/components/public/ContactDeveloperPage";
import { publicSeo } from "@/lib/seo";

export const Route = createFileRoute("/contact")({
  head: () => publicSeo("Contact Developer", "Contact OR-E developer Yakshith Shetty directly by phone, email, WhatsApp or LinkedIn."),
  component: ContactDeveloperPage,
});
