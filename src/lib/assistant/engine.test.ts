import { describe, expect, it } from "vitest";
import { seedWorkspace } from "@/lib/brand/data";
import { aiFeatures, ACTION_RISK, goalProgress, evaluateAlerts, retrieve, buildContext, currentMetric, type KnowledgeDoc } from "./engine";

const w = seedWorkspace();
const extras = { goals: [], tasks: [], memory: [], docs: [], alerts: [] };

describe("assistant engine", () => {
  it("approving items is high risk and drafting is low risk", () => {
    expect(ACTION_RISK.approve_item).toBe("High");
    expect(ACTION_RISK.draft_message).toBe("Low");
  });
  it("free plan has limited chat and no knowledge base; premium add-on unlocks everything", () => {
    expect(aiFeatures("free", false).monthlyMessages).toBe(20);
    expect(aiFeatures("free", false).knowledge).toBe(false);
    expect(aiFeatures("free", true).knowledge).toBe(true);
    expect(aiFeatures("free", true).monthlyMessages).toBeNull();
  });
  it("₹8.2L of a ₹10L revenue goal is 82% and at risk", () => {
    expect(goalProgress("revenue", 820000, 1000000)).toMatchObject({ pct: 82, status: "At risk", gap: 180000 });
  });
  it("CAC goal treats lower as better", () => {
    expect(goalProgress("cac", 1200, 1500).status).toBe("Achieved");
  });
  it("sample ROAS is 1.88x and triggers a 2.0x ROAS alert", () => {
    expect(currentMetric(w, "roas")).toBeCloseTo(1.875, 3);
    const alerts = evaluateAlerts(w, [{ id: "r", kind: "roas_below", threshold: 2, enabled: true }], "2026-11-21", true);
    expect(alerts).toHaveLength(1);
  });
  it("no alerts are invented when a workspace has no campaigns", () => {
    const empty = { ...w, campaigns: [] };
    expect(evaluateAlerts(empty, [{ id: "r", kind: "roas_below", threshold: 2, enabled: true }], "2026-11-21", true)).toHaveLength(0);
  });
  it("retrieval returns matching knowledge with its source name", () => {
    const docs: KnowledgeDoc[] = [{ id: "1", name: "Guidelines.md", category: "Brand guidelines", size: 1, text: "Our tone is bold and science-backed.", status: "Ready", uploadedAt: "" }];
    expect(retrieve(docs, "what tone should ads use")[0]?.source).toBe("Guidelines.md");
  });
  it("finance details are excluded from a Marketing Manager's assistant context", () => {
    expect(buildContext(w, "Marketing Manager", extras, "budget")).toContain("FINANCE: RESTRICTED");
    expect(buildContext(w, "Brand Owner", extras, "budget")).toContain("marketing contribution");
  });
});
