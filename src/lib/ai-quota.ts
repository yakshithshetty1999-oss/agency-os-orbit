import { AGENCY_AI_PLANS } from "./agency-assistant/engine";
import { AI_PLAN_FEATURES } from "./assistant/engine";

export type QuotaFeature = "agency-assistant" | "brand-assistant" | "knowledge-index";

/**
 * Plans are not yet recorded server-side, so the server enforces the largest finite plan allowance
 * as a hard ceiling. Replace with the account's real plan once billing is stored on the backend.
 */
export const AI_MONTHLY_CAPS: Record<QuotaFeature, number> = {
  "agency-assistant": AGENCY_AI_PLANS["premium"]!.monthlyMessages ?? 5000,
  "brand-assistant": AI_PLAN_FEATURES["growth"]!.monthlyMessages ?? 1000,
  "knowledge-index": 100,
};
