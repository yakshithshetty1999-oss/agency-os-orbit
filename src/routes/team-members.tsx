import { createFileRoute } from "@tanstack/react-router";
import { TeamMembersPage } from "@/components/team/TeamMembersPage";
export const Route = createFileRoute("/team-members")({
  head: () => ({ meta: [{ title: "Members & Roles · Agency OS" }, { name: "description", content: "Invite teammates and manage roles, custom permissions and client access." }, { property: "og:title", content: "Members & Roles · Agency OS" }, { property: "og:description", content: "Invite teammates and manage roles, custom permissions and client access." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: TeamMembersPage,
});
