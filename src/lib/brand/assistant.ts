import type { Workspace } from "./model";
import { totals, brandFinance } from "./analytics";
import { inr, fmtRoas, roas } from "@/lib/format";
export const suggestedPrompts = [
  "Why did my ROAS decrease this month?",
  "Which campaign is spending the most?",
  "Which channel is generating the best return?",
  "Where are we losing potential customers?",
  "What should we improve this week?",
  "Is my marketing budget being utilised effectively?",
  "Summarise my latest agency report.",
  "What actions are pending from my agency?",
];
export function demoAnswer(
  w: Workspace,
  prompt: string,
  context: string,
  attachment: string,
  financeAllowed = true,
) {
  if (
    !financeAllowed &&
    /contribution|retainer|invoice|payment|expense|budget/.test(prompt.toLowerCase())
  )
    return "Summary\nFinance access is required for this question.\n\nSupporting data\nFinance records are not included in your role preview.\n\nIdentified problem\nThe assistant cannot use restricted information.\n\nPossible explanation\nOnly Brand Owners and Finance Managers have finance access.\n\nRecommended action\nAsk your brand owner for the appropriate access.\n\nExpected measurement\nNo finance conclusion has been calculated.\n\nNext step\nContinue with a permitted marketing question.";
  if (attachment)
    return "Summary\nYour attachment is saved as demo metadata only.\n\nSupporting data\nThe file has not been analysed.\n\nIdentified problem\nLive creative and file analysis is not connected.\n\nPossible explanation\nImage or document content is unavailable to this demo assistant.\n\nRecommended action\nAsk your agency to review the creative or connect an authorised AI service.\n\nExpected measurement\nCompare approved creative variants using CTR, CPA and ROAS.\n\nNext step\nSave a review request; no action will execute automatically.";
  const t = totals(w.campaigns),
    f = brandFinance(w);
  if (!w.campaigns.length)
    return "Summary\nNo marketing data is available for this workspace.\n\nSupporting data\nNo connected accounts or sample campaigns.\n\nIdentified problem\nThere is insufficient evidence to analyse performance.\n\nPossible explanation\nData sources have not been connected.\n\nRecommended action\nAuthorise your marketing accounts.\n\nExpected measurement\nVerify account data and reporting coverage.\n\nNext step\nOpen Integrations; no conclusions have been invented.";
  const p = prompt.toLowerCase(),
    highest = [...w.campaigns].sort((a, b) => b.spend - a.spend)[0];
  let summary = "Prioritise creative efficiency and checkout completion before scaling spend.",
    problem = "Blended ROAS is below the sample 2.20x target.",
    action = "Ask the agency to test three creative hooks and review checkout friction.",
    measurement = "Compare ROAS, CPA and checkout completion after 7–14 days.";
  if (/spending|spend.*most/.test(p)) {
    summary = `${highest?.name ?? "No campaign"} has the highest sample spend (${inr(highest?.spend ?? 0)}).`;
    problem = "A large share of spend is concentrated in prospecting.";
    action = "Review campaign efficiency alongside conversion volume before reallocating.";
  } else if (/channel|return/.test(p)) {
    summary = "Google Ads has the strongest sample return: 2.19x versus Meta Ads at 1.80x.";
    problem =
      "Better average return does not prove incremental budget will have the same efficiency.";
    action = "Request a small controlled search-budget experiment; monitor marginal CPA.";
  } else if (/losing|funnel|checkout/.test(p)) {
    summary = "The sample funnel loses 70% of shoppers between initiated checkout and purchase.";
    problem = "1,000 initiated checkouts produced 300 purchases.";
    action = "Review shipping visibility, payment friction and trust signals.";
    measurement = "Measure checkout completion versus the 30% sample baseline.";
  } else if (/budget/.test(p)) {
    summary = `${inr(t.spend)} of the ${inr(w.profile.budget)} advertising budget is used (${w.profile.budget ? Math.round((t.spend / w.profile.budget) * 100) : 0}%).`;
    problem = "Budget pacing must be judged alongside efficiency and the remaining period.";
    action = "Review channel allocations and request approval before shifting spend.";
    measurement = "Track remaining budget, daily spend and marginal ROAS.";
  } else if (/revenue|contribution|expenditure|business/.test(p)) {
    summary = `Sample marketing contribution is ${inr(f.contribution)}.`;
    problem = "Marketing contribution is not company net profit.";
    action =
      "Reconcile attribution with store revenue and company-wide costs before business decisions.";
    measurement =
      "Track attributed revenue, marketing contribution and reconciliation differences.";
  } else if (/report|summar/.test(p)) {
    summary = w.reports[0]?.description ?? "No reports are available.";
    problem = "Prospecting and checkout efficiency require attention.";
    action = "Discuss the latest shared report and record a prioritised action plan.";
  } else if (/pending|agency|action/.test(p)) {
    summary = `${w.approvals.filter((a) => a.status === "Pending").length} approvals and ${w.deliverables.filter((d) => d.status !== "Completed").length} deliverables need attention.`;
    problem = "Pending brand decisions can delay execution.";
    action = "Review the creative concepts, audience refresh, budget allocation and CRO sprint.";
    measurement = "Approval turnaround time and deliverable completion.";
  }
  return `Summary\n${summary}\n\nSupporting data\n${inr(t.spend)} advertising spend; ${inr(t.revenue)} attributed revenue; ${fmtRoas(roas(t.revenue, t.spend))} ROAS; ${t.purchases} purchases.\n\nIdentified problem\n${problem}\n\nPossible explanation\nCreative fatigue or audience quality may contribute. These are hypotheses, not proven causes.\n\nRecommended action\n${action}\n\nExpected measurement\n${measurement}\n\nNext step\nRequest agency review and brand approval. No external actions will execute.\n\nContext: ${context}\nPeriod: 23 Oct – 21 Nov 2026 · Source: sample Brand OS data · Last live sync: never · Prewritten demo analysis.`;
}
