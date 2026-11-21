import { useMemo } from "react";
import { useBrand } from "@/components/brand/useBrand";
import { useBrandAccount } from "@/components/brand/account";
import { can } from "@/lib/brand/model";
import { aiFeatures, evaluateAlerts, buildContext, type Risk } from "@/lib/assistant/engine";
import { aid, defaultSpace, useAssistantStore, type AssistantSpace, type LogEntry } from "@/lib/assistant/store";

export const TODAY = "2026-11-21";
export function useAssistant() {
  const b = useBrand();
  const account = useBrandAccount();
  const stored = useAssistantStore((s) => s.spaces[b.activeId]);
  const space = useMemo(() => stored ?? defaultSpace(b.activeId), [stored, b.activeId]);
  const mutate = (fn: (s: AssistantSpace) => AssistantSpace) => useAssistantStore.getState().mutate(b.activeId, fn);
  const features = aiFeatures(b.workspace.plan, space.settings.premiumAddon);
  const financeAllowed = can(b.role, "finance");
  const alerts = evaluateAlerts(b.workspace, space.rules, TODAY, financeAllowed).filter((a) => space.alertStatus[a.id] !== "Resolved");
  const actor = account.profile?.display_name || b.workspace.profile.contact;
  const log = (action: string, risk: Risk, status: LogEntry["status"], detail: string) =>
    mutate((s) => ({ ...s, log: [{ id: aid("log"), at: new Date().toISOString(), actor, action, risk, status, detail }, ...s.log].slice(0, 300) }));
  const context = (query: string) =>
    `${buildContext(b.workspace, b.role, { goals: features.goals ? space.goals : [], tasks: space.tasks, memory: space.memory, docs: features.knowledge ? space.docs : [], alerts }, query)}\nTODAY: ${TODAY}`;
  const month = new Date().toISOString().slice(0, 7);
  const used = space.usage.month === month ? space.usage.messages : 0;
  const remaining = features.monthlyMessages === null ? null : Math.max(0, features.monthlyMessages - used);
  return { b, account, space, mutate, features, alerts, actor, log, context, used, remaining, financeAllowed };
}
