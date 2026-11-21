import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app/ui-bits";
import { AIChat, type Reply } from "@/components/app/AIChat";
import { useBrand } from "@/components/app/brand";
import { inr, fmtRoas, metrics, num } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/brand/assistant")({
  head: () => seo("AI Brand Assistant", "Ask about your marketing performance, reports, recommendations and approvals."),
  component: BrandAI,
});
const PROMPTS = ["Summarise my marketing performance", "Explain my latest report", "Why is the agency recommending these changes?", "What's waiting for my approval?", "What should I ask my agency?"];

function BrandAI() {
  const b = useBrand();
  const c = b.client;
  const m = metrics(c);
  const respond = (q: string): Reply => {
    const t = q.toLowerCase();
    if (t.includes("summar") || t.includes("performance")) return { text: `${c.name} this month (sample data):\n• Spend ${inr(c.spend)} → revenue ${inr(c.revenue)}\n• ROAS ${fmtRoas(m.roas)} — every ₹1 spent returned about ₹${m.roas.toFixed(2)} in tracked sales\n• ${num(c.purchases)} purchases at ${inr(m.cpa)} each\n\nBest campaign: ${[...b.campaigns].sort((a, x) => metrics(x).roas - metrics(a).roas)[0]?.name ?? "—"}.` };
    if (t.includes("report")) { const r = b.reports[0]; return { text: r ? `Your latest report is the ${r.type} report for ${r.period}. In plain words: it compares this period's results with the last one, shows which campaigns worked, lists problems the agency found and what they'll do next. Open it in Performance Reports to leave a comment.` : "Your agency hasn't shared a report yet." }; }
    if (t.includes("recommend") || t.includes("why")) return { text: b.findings.length ? b.findings.slice(0, 3).map((f) => `• ${f.action}\n  Because: ${f.evidence}${f.basis === "Hypothesis" ? " (this is a hypothesis to test)" : ""}`).join("\n\n") : "There are no open recommendations right now." };
    if (t.includes("approv") || t.includes("waiting")) { const p = b.approvals.filter((a) => a.status === "Pending"); return { text: p.length ? `${p.length} item(s) need your decision:\n${p.map((a) => `• ${a.title} — due ${a.deadline}`).join("\n")}` : "Nothing is waiting on you. 🎉" }; }
    if (t.includes("ask")) return { text: `Good questions for ${c.manager}:\n1. What's our target ROAS and how close are we?\n2. Which creatives are fatigued and what's replacing them?\n3. How much of the reported revenue matches our store orders?\n4. What would you test with an extra 20% budget?` };
    return { text: `I can explain your performance, reports, recommendations and approvals for ${c.name}. I can't see other brands or the agency's internal data.` };
  };
  return (
    <>
      <PageHeader title="AI Brand Assistant" description="Plain-language answers about your brand's marketing. Only uses data shared with you." />
      <AIChat key={c.id} prompts={PROMPTS} respond={respond} intro={`Hi ${b.user.split(" ")[0]} — I can summarise ${c.name}'s performance, explain reports and recommendations, and show what's waiting for you.`} placeholder="Ask about your brand…" />
    </>
  );
}
