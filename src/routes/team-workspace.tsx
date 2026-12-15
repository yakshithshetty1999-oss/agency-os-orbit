import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { TeamWorkspacePage } from "@/components/team/TeamWorkspacePage";

export const Route = createFileRoute("/team-workspace")({
  validateSearch: z.object({
    department: z.string().optional(),
    role: z.string().optional(),
    tab: z.string().optional(),
    member: z.string().optional(),
  }),
  head: () => ({
    meta: [
      { title: "Team Workspace · Agency OS" },
      {
        name: "description",
        content: "Manage your agency team members, roles, invitations, departments and collaboration.",
      },
      { property: "og:title", content: "Team Workspace · Agency OS" },
      {
        property: "og:description",
        content: "Manage your agency team members, roles, invitations, departments and collaboration.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TeamWorkspacePage,
});
