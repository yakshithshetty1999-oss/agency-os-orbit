import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Pencil, Save, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MultiChart } from "@/components/app/charts";
import { Bar } from "@/components/app/ui-bits";
import { Heading, Metric, Block, BrandGuard, Modal, FormField, Export, DataTable } from "./ui";
import { useBrand } from "./useBrand";
import { brandFinance, totals, dailySeries } from "@/lib/brand/analytics";
import { inr, pct, fmtRoas, roas } from "@/lib/format";
export function BudgetPage() {
  const b = useBrand(),
    w = b.workspace,
    f = brandFinance(w);
  const [editing, setEditing] = useState(false);
  return (
    <BrandGuard permission="finance">
      <Heading
        eyebrow="Business / Marketing"
        title="Marketing budget"
        description="Allocation, actual expenditure and contribution — not company net profit."
        actions={
          <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
            <Pencil />
            Edit budget
          </Button>
        }
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Total marketing spend", inr(f.spend + f.retainers + f.other), "₹4,95,000", 11.1],
          ["Attributed revenue", inr(f.revenue), "₹6,90,000", 8.7],
          ["Marketing budget", inr(w.profile.budget), "₹4,50,000", 11.1],
          [
            "Budget utilisation",
            pct(w.profile.budget ? (f.spend / w.profile.budget) * 100 : 0, 0),
            "78%",
            2.6,
          ],
          ["Agency retainers", inr(f.retainers), "₹1,20,000", 0],
          ["Outstanding invoices", inr(f.outstanding), "₹23,600", 0],
          [
            "Paid invoices",
            inr(w.invoices.filter((i) => i.status === "Paid").reduce((n, i) => n + i.amount, 0)),
            "₹2,36,000",
            0,
          ],
          ["Marketing contribution", inr(f.contribution), "₹1,95,000", 2.6],
        ].map(([l, v, p, c]) => (
          <Metric
            key={l}
            label={String(l)}
            value={String(v)}
            previous={String(p)}
            change={Number(c)}
            definition="Sample brand-side marketing finance; agency internal costs are not included."
          />
        ))}
      </div>
      <div className="mb-5 grid gap-5 lg:grid-cols-2">
        <Block title="Channel-wise allocation" subtitle="Advertising budget · monthly">
          <div className="space-y-5">
            {w.profile.allocations.map((a) => {
              const actual = w.campaigns
                .filter((c) => c.platform === a.channel)
                .reduce((n, c) => n + c.spend, 0);
              return (
                <div key={a.channel}>
                  <div className="mb-2 flex justify-between text-xs">
                    <strong>{a.channel}</strong>
                    <span>
                      {inr(actual)} / {inr(a.amount)}
                    </span>
                  </div>
                  <Bar value={a.amount ? (actual / a.amount) * 100 : 0} />
                  <p className="mt-1 text-[10px] text-muted-foreground">
                    {inr(a.amount - actual)} remaining
                  </p>
                </div>
              );
            })}
          </div>
        </Block>
        <Block title="Budget utilisation" subtitle="Allocated versus actual advertising spend">
          <MultiChart
            data={w.profile.allocations.map((a) => ({
              channel: a.channel,
              allocated: a.amount,
              actual: w.campaigns
                .filter((c) => c.platform === a.channel)
                .reduce((n, c) => n + c.spend, 0),
            }))}
            x="channel"
            money
            series={[
              { key: "allocated", label: "Allocated", type: "bar", color: "var(--chart-2)" },
              { key: "actual", label: "Actual spend", type: "bar" },
            ]}
          />
        </Block>
      </div>
      <section className="border-y bg-card px-5 py-6">
        <h2 className="text-sm font-semibold">Marketing contribution breakdown</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {[
            ["Attributed revenue", f.revenue],
            ["− Advertising spend", f.spend],
            ["− Agency retainers", f.retainers],
            ["− Other marketing costs", f.other],
            ["= Marketing contribution", f.contribution],
          ].map(([l, v]) => (
            <div key={l}>
              <p className="text-xs text-muted-foreground">{l}</p>
              <p className="mt-2 text-xl font-semibold">{inr(Number(v))}</p>
            </div>
          ))}
        </div>
        <p className="mt-5 text-xs text-muted-foreground">
          Excludes company-wide costs and tax. Attributed revenue is not necessarily incremental
          revenue; this is not net profit.
        </p>
      </section>
      <Modal open={editing} onOpenChange={setEditing} title="Monthly advertising allocation">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const allocations = w.profile.allocations.map((a) => ({
                ...a,
                amount: Number(f.get(a.channel)),
              })),
              budget = Number(f.get("budget"));
            if (allocations.reduce((n, a) => n + a.amount, 0) !== budget) {
              toast.error("Channel allocations must equal the monthly budget");
              return;
            }
            b.update(
              (w) => ({ ...w, profile: { ...w.profile, budget, allocations } }),
              "Monthly budget allocation updated",
            );
            setEditing(false);
            toast.success("Demo budget saved");
          }}
        >
          <FormField label="Monthly budget (INR)">
            <Input name="budget" type="number" min="0" required defaultValue={w.profile.budget} />
          </FormField>
          {w.profile.allocations.map((a) => (
            <FormField key={a.channel} label={a.channel}>
              <Input name={a.channel} type="number" min="0" required defaultValue={a.amount} />
            </FormField>
          ))}
          <Button type="submit">
            <Save />
            Save allocation
          </Button>
        </form>
      </Modal>
    </BrandGuard>
  );
}
export function RevenuePage() {
  const b = useBrand(),
    w = b.workspace,
    t = totals(w.campaigns);
  return (
    <BrandGuard permission="finance">
      <Heading
        title="Revenue"
        description="Marketing-attributed revenue across channels and campaigns."
        actions={
          <Export
            name="brand-revenue"
            rows={w.campaigns.map((c) => ({
              campaign: c.name,
              platform: c.platform,
              revenue: c.revenue,
              purchases: c.purchases,
            }))}
          />
        }
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <Metric
          label="Attributed revenue"
          value={inr(t.revenue)}
          previous="₹6,90,000"
          change={8.7}
          definition="Sample campaign-attributed revenue, not incremental sales."
        />
        <Metric
          label="Average order value"
          value={inr(t.purchases ? t.revenue / t.purchases : 0)}
          previous="₹2,450"
          change={2.0}
          definition="Revenue divided by purchases."
        />
        <Metric
          label="Marketing contribution"
          value={inr(brandFinance(w).contribution)}
          previous="₹1,95,000"
          change={2.6}
          definition="Revenue − ad spend − agency retainers − other marketing costs."
        />
      </div>
      <div className="mb-5 grid gap-5 lg:grid-cols-2">
        <Block title="Revenue trend" subtitle="Daily sample attribution">
          <MultiChart
            data={dailySeries(w.campaigns)}
            x="label"
            money
            series={[{ key: "revenue", label: "Revenue", type: "area" }]}
          />
        </Block>
        <Block title="Channel revenue" subtitle="Meta Ads and Google Ads">
          <MultiChart
            data={["Meta Ads", "Google Ads"].map((platform) => ({
              channel: platform,
              revenue: totals(w.campaigns.filter((c) => c.platform === platform)).revenue,
            }))}
            x="channel"
            money
            series={[{ key: "revenue", label: "Revenue", type: "bar" }]}
          />
        </Block>
      </div>
      <DataTable
        rows={w.campaigns}
        columns={[
          { key: "name", label: "Campaign", value: (c) => c.name },
          { key: "platform", label: "Channel", value: (c) => c.platform },
          {
            key: "revenue",
            label: "Revenue",
            value: (c) => c.revenue,
            render: (c) => inr(c.revenue),
          },
          { key: "purchases", label: "Purchases", value: (c) => c.purchases },
          {
            key: "roas",
            label: "ROAS",
            value: (c) => roas(c.revenue, c.spend),
            render: (c) => fmtRoas(roas(c.revenue, c.spend)),
          },
        ]}
      />
      <p className="mt-4 text-xs text-muted-foreground">
        Previous-period sample: ₹6,90,000. Current: ₹7,50,000 (+8.7%). No store integration is
        connected.
      </p>
    </BrandGuard>
  );
}
