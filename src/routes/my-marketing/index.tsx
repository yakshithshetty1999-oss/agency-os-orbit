import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { MarketingWorkspacePage } from "@/components/marketing/MarketingWorkspacePage";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/my-marketing/")({
  validateSearch: z.object({ client: z.string().optional() }),
  head: () => seo("My Marketing Workspace", "Your tasks, deadlines, assigned clients and marketing performance in one role-aware workspace."),
  component: MarketingWorkspacePage,
});
