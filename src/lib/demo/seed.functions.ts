import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Sample Agency OS records, delivered only to signed-in users. */
export const getAgencySeed = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const S = await import("./seed.server");
    return { clients: S.clients, employees: S.employees, tasks: S.tasks, campaigns: S.campaigns, approvals: S.approvals, invoices: S.invoices, alerts: S.alerts, meetings: S.meetings, reports: S.reports, messages: S.messages, automations: S.automations, integrations: S.integrations, documents: S.documents, findings: S.findings, revenueTrend: S.revenueTrend };
  });

/** Sample Brand OS workspace, delivered only to signed-in users. */
export const getBrandSeed = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().min(1).max(100), name: z.string().min(1).max(200) }))
  .handler(async ({ data }) => {
    const { seedWorkspace } = await import("@/lib/brand/seed.server");
    return seedWorkspace(data.id, data.name);
  });
