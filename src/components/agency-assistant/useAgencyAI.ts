import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useDemo } from "@/lib/demo/store";
import { TODAY } from "@/lib/demo/data";
import { agencyAiFeatures, authorisedClientIds, buildAgencyContext, canSeeFinance, evaluateAgencyAlerts, type Risk } from "@/lib/agency-assistant/engine";
import { aaid, useAgencyAssistant, type AgencyLog } from "@/lib/agency-assistant/store";

export const AGENCY_WORKSPACE = "agency-os";
export function useSessionUser() {
  const [user, setUser] = useState<User | null>(null), [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setUser(data.session?.user ?? null); setLoading(false); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    return () => subscription.unsubscribe();
  }, []);
  return { user, loading };
}
export function useAgencyAI() {
  const demo = useDemo();
  const ai = useAgencyAssistant();
  const session = useSessionUser();
  const actor = demo.employees.find((e) => e.id === ai.actingAs) ?? demo.employees[0]!;
  const allowed = authorisedClientIds(demo, actor);
  const finance = canSeeFinance(actor.role);
  const features = agencyAiFeatures(demo.plan, ai.settings.premiumAddon, ai.settings.enterprise);
  const alerts = evaluateAgencyAlerts(demo, allowed, ai.rules, ai.targets, TODAY, finance).filter((a) => ai.alertStatus[a.id] !== "Resolved");
  const log = (action: string, risk: Risk, status: AgencyLog["status"], detail: string, clientId = "") =>
    ai.set((s) => ({ log: [{ id: aaid("log"), at: new Date().toISOString(), actor: actor.name, action, risk, status, detail, clientId }, ...s.log].slice(0, 400) }));
  const context = (query: string, requested: string[], dateRange: string, campaignId: string) =>
    buildAgencyContext(demo, actor, requested, { docs: features.knowledge ? ai.docs.filter((d) => d.access === "All agency" || ["Agency Owner", "Admin", "Marketing Manager"].includes(actor.role)) : [], memory: ai.memory, goals: ai.goals.filter((g) => g.scope === "Agency" ? finance || g.unit !== "₹" : allowed.includes(g.scope)).map((g) => `${g.label}: ${g.current} / ${g.target} ${g.unit}`), targets: ai.targets, alerts, dateRange, campaignId }, query).text + `\nTODAY: ${TODAY}`;
  const month = new Date().toISOString().slice(0, 7);
  const used = ai.usage.month === month ? ai.usage.messages : 0;
  const remaining = features.monthlyMessages === null ? null : Math.max(0, features.monthlyMessages - used);
  return { demo, ai, session, actor, allowed, finance, features, alerts, log, context, used, remaining };
}
