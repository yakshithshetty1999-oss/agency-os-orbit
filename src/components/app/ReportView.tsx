import { useDemo } from "@/lib/demo/store";
import type { Report } from "@/lib/demo/data";
import { inr, fmtRoas, metrics, num, pct, fmtDate } from "@/lib/format";
import { DemoBadge } from "./ui-bits";

export function ReportView({ report }: { report: Report }) {
  const { clients, campaigns, findings } = useDemo();
  const c = clients.find((x) => x.id === report.clientId);
  if (!c) return null;
  const m = metrics(c);
  const camps = campaigns.filter((x) => x.clientId === c.id);
  const best = [...camps].sort((a, b) => metrics(b).roas - metrics(a).roas)[0];
  const worst = [...camps].sort((a, b) => metrics(a).roas - metrics(b).roas)[0];
  const probs = findings.filter((f) => f.clientId === c.id).slice(0, 3);
  const H = ({ n, t }: { n: number; t: string }) => <h3 className="mt-6 mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{n}. {t}</h3>;
  return (
    <article className="text-sm">
      <div className="flex items-start justify-between gap-4 border-b pb-4"><div><p className="text-xs text-muted-foreground">{report.type} report</p><h2 className="text-lg font-semibold">{c.name} — {report.period}</h2><p className="text-xs text-muted-foreground">Prepared {fmtDate(report.created)} by Northwind Growth Co.</p></div><DemoBadge /></div>
      <H n={1} t="Executive summary" />
      <p className="leading-relaxed">{c.name} spent {inr(c.spend)} and generated {inr(c.revenue)} in platform-reported revenue, a blended ROAS of {fmtRoas(m.roas)} across {num(c.purchases)} purchases. {m.roas >= 2.5 ? "Performance is ahead of target, led by scaled Advantage+ campaigns." : "ROAS is below the 2.2x target, driven mainly by creative fatigue and rising CPA."}</p>
      <H n={2} t="KPI overview" />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[["Spend", inr(c.spend)], ["Revenue", inr(c.revenue)], ["ROAS", fmtRoas(m.roas)], ["Purchases", num(c.purchases)], ["CPA", inr(m.cpa)], ["CTR", pct(m.ctr)], ["CPC", inr(m.cpc)], ["AOV", inr(m.aov)]].map(([k, v]) => <div key={k} className="rounded-md border p-2"><p className="text-[11px] text-muted-foreground">{k}</p><p className="font-semibold tabular-nums">{v}</p></div>)}</div>
      <H n={3} t="Performance comparison" />
      <p>vs previous period: spend +6.8%, revenue {m.roas >= 2.5 ? "+11.2%" : "−4.1%"}, CPA {m.roas >= 2.5 ? "−3.5%" : "+8.7%"}, CTR −0.12pp. (Sample comparison values.)</p>
      <H n={4} t="Campaign analysis" />
      <ul className="list-disc space-y-1 pl-5">{camps.map((x) => <li key={x.id}><span className="font-medium">{x.name}</span> — {inr(x.spend)} spend, {fmtRoas(metrics(x).roas)} ROAS, CPA {inr(metrics(x).cpa)}</li>)}</ul>
      <H n={5} t="Key wins" />
      <ul className="list-disc space-y-1 pl-5">{best && <li>{best.name} delivered the best ROAS at {fmtRoas(metrics(best).roas)}.</li>}<li>New UGC hooks lifted thumb-stop rate on top ads.</li></ul>
      <H n={6} t="Problems identified" />
      <ul className="list-disc space-y-1 pl-5">{worst && <li>{worst.name} has the weakest ROAS ({fmtRoas(metrics(worst).roas)}).</li>}{probs.map((p) => <li key={p.id}>{p.problem} — <span className="text-muted-foreground">{p.evidence}</span></li>)}</ul>
      <H n={7} t="Recommendations" />
      <ul className="list-disc space-y-1 pl-5">{probs.length ? probs.map((p) => <li key={p.id}>{p.action} <span className="text-xs text-muted-foreground">({p.basis === "Hypothesis" ? "hypothesis" : "based on evidence"})</span></li>) : <li>Scale top campaigns by 15–20% while ROAS holds above target.</li>}</ul>
      <H n={8} t="Next month's action plan" />
      <ol className="list-decimal space-y-1 pl-5"><li>Week 1: launch refreshed creatives and pause fatigued ads.</li><li>Week 2: rebalance budget toward top ROAS campaigns.</li><li>Week 3: CRO test on product page trust signals.</li><li>Week 4: review results and prepare monthly report.</li></ol>
    </article>
  );
}
