import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { useSearch } from "@tanstack/react-router";
import { TeamMembersPage } from "@/components/team/TeamMembersPage";

function TeamMembersRouteComponent() {
  const search = useSearch({ from: "/team-members" });
  return <TeamMembersPage search={{
    ...(search.department !== undefined && { department: search.department }),
    ...(search.member !== undefined && { member: search.member }),
    ...(search.invite !== undefined && { invite: search.invite }),
  }} />;
}

export const Route = createFileRoute("/team-members")({
  validateSearch: z.object({ department: z.string().optional(), member: z.string().optional(), invite: z.string().optional() }),
  head: () => ({ meta: [{ title: "Members & Roles · Agency OS" }, { name: "description", content: "Invite teammates and manage roles, custom permissions and client access." }, { property: "og:title", content: "Members & Roles · Agency OS" }, { property: "og:description", content: "Invite teammates and manage roles, custom permissions and client access." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: TeamMembersRouteComponent,
});