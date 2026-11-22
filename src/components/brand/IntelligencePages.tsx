import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowUp,
  Bookmark,
  Check,
  FilePlus,
  Lightbulb,
  Plus,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { MultiChart } from "@/components/app/charts";
import {
  Heading,
  Block,
  NativeSelect,
  BrandGuard,
  StatusBadge,
  EmptyState,
  Modal,
  Metric,
  DataTable,
} from "./ui";
import { useBrand } from "./useBrand";
import { can, type Insight } from "@/lib/brand/model";
import { brandId } from "@/lib/brand/store";
import { demoAnswer, suggestedPrompts } from "@/lib/brand/assistant";
import { forecast, totals } from "@/lib/brand/analytics";
import { inr, fmtRoas } from "@/lib/format";
import { cn } from "@/lib/utils";
function propose(
  b: ReturnType<typeof useBrand>,
  title: string,
  description: string,
  agencyId: string,
) {
  if (!can(b.role, "approve")) return;
  b.update(
    (w) => ({
      ...w,
      approvals: [
        {
          id: brandId("ai-approval"),
          title,
          agencyId,
          status: "Pending",
          date: new Date().toISOString().slice(0, 10),
          description,
          category: "Strategy",
          priority: "High",
          assignee: w.profile.contact,
          amount: 0,
          due: "2026-11-28",
          attachment: "",
          comments: [],
          saved: false,
        },
        ...w.approvals,
      ],
    }),
    "AI recommendation submitted for brand review",
  );
  toast.success("Proposal saved — review it in Strategy approvals");
}
export function AssistantPage() {
  const b = useBrand(),
    w = b.workspace;
  const [active, setActive] = useState(""),
    [text, setText] = useState(""),
    [context, setContext] = useState("Marketing Analyst"),
    [attachment, setAttachment] = useState(""),
    [savedView, setSavedView] = useState(false),
    [confirm, setConfirm] = useState(false),
    [busy, setBusy] = useState(false);
  const chat = w.chats.find((c) => c.id === active);
  function send(prompt: string) {
    if (!prompt.trim()) return;
    setBusy(true);
    const id = chat?.id ?? brandId("chat"),
      answer = demoAnswer(w, prompt, context, attachment, can(b.role, "finance"));
    b.update((w) => {
      const existing = w.chats.find((c) => c.id === id);
      const messages = [
        ...(existing?.messages ?? []),
        { id: brandId("prompt"), role: "user" as const, text: prompt, saved: false },
        { id: brandId("reply"), role: "assistant" as const, text: answer, saved: false },
      ];
      return {
        ...w,
        chats: existing
          ? w.chats.map((c) => (c.id === id ? { ...c, messages } : c))
          : [{ id, title: prompt.slice(0, 50), messages }, ...w.chats],
      };
    });
    setActive(id);
    setText("");
    setAttachment("");
    setSavedView(false);
    setTimeout(() => setBusy(false), 250);
  }
  const saved = w.chats.flatMap((c) => c.messages.filter((m) => m.role === "assistant" && m.saved));
  return (
    <BrandGuard permission="ai">
      <Heading
        title="AI Brand Assistant"
        description="Marketing intelligence grounded in your brand’s evidence."
        actions={
          <span className="rounded border border-dashed border-warning px-2 py-1 text-[10px] text-muted-foreground">
            PREWRITTEN DEMO ANALYSIS
          </span>
        }
      />
      <div className="grid min-h-[650px] overflow-hidden rounded-lg border bg-card xl:grid-cols-[230px_minmax(0,1fr)]">
        <aside className="border-b p-4 xl:border-r xl:border-b-0">
          <Button
            variant="outline"
            className="w-full"
            onClick={() => {
              setActive("");
              setSavedView(false);
              setText("");
            }}
          >
            <Plus />
            New conversation
          </Button>
          <Button
            variant="ghost"
            className="mt-2 w-full justify-start"
            onClick={() => setSavedView(!savedView)}
          >
            <Bookmark />
            Saved insights ({saved.length})
          </Button>
          <p className="mt-6 mb-2 text-[10px] font-medium uppercase text-muted-foreground">
            Conversations
          </p>
          <div className="max-h-52 space-y-1 overflow-y-auto xl:max-h-96">
            {w.chats.map((c) => (
              <Button
                key={c.id}
                variant="ghost"
                onClick={() => {
                  setActive(c.id);
                  setSavedView(false);
                }}
                className={cn(
                  "h-auto w-full justify-start whitespace-normal py-2 text-left text-xs",
                  active === c.id && "bg-accent",
                )}
              >
                {c.title}
              </Button>
            ))}
            {!w.chats.length && (
              <p className="text-xs text-muted-foreground">No conversations yet</p>
            )}
          </div>
          <p className="mt-6 text-[10px] text-muted-foreground">
            Suggest → Request approval → Authorised execution
          </p>
          <p className="mt-2 text-[10px] text-muted-foreground">
            External execution is unavailable until services are connected.
          </p>
        </aside>
        <div className="flex min-w-0 flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3">
            <NativeSelect
              value={context}
              label="Assistant context"
              onChange={setContext}
              options={[
                "Marketing Analyst",
                "Business Assistant",
                "Marketing Strategist",
                "Creative Analyst",
                "Meeting & Report Assistant",
              ]}
            />
            <span className="text-[10px] text-muted-foreground">
              23 Oct – 21 Nov · sample data · no live sync
            </span>
          </div>
          <div className="max-h-[650px] min-h-96 flex-1 overflow-y-auto p-5 sm:p-7">
            {savedView ? (
              <div className="space-y-4">
                {saved.map((m) => (
                  <div
                    key={m.id}
                    className="whitespace-pre-wrap rounded-md border p-4 text-xs leading-relaxed"
                  >
                    {m.text}
                  </div>
                ))}
                {!saved.length && (
                  <EmptyState
                    title="No saved insights"
                    hint="Save an assistant response to keep it here."
                  />
                )}
              </div>
            ) : chat ? (
              <div className="space-y-7">
                {chat.messages.map((m) => (
                  <div
                    key={m.id}
                    className={cn(
                      "max-w-3xl",
                      m.role === "user" ? "ml-auto rounded-md bg-accent p-4" : "",
                    )}
                  >
                    <p className="mb-2 flex items-center gap-2 text-xs font-semibold">
                      {m.role === "assistant" && <Sparkles className="size-4 text-primary" />}
                      {m.role === "user" ? w.profile.contact : "Brand intelligence · demo"}
                    </p>
                    <p className="whitespace-pre-wrap text-sm leading-relaxed">{m.text}</p>
                    {m.role === "assistant" && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            b.update((w) => ({
                              ...w,
                              chats: w.chats.map((c) =>
                                c.id === chat.id
                                  ? {
                                      ...c,
                                      messages: c.messages.map((x) =>
                                        x.id === m.id ? { ...x, saved: !x.saved } : x,
                                      ),
                                    }
                                  : c,
                              ),
                            }))
                          }
                        >
                          <Bookmark />
                          {m.saved ? "Unsave" : "Save insight"}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={!can(b.role, "approve")}
                          onClick={() => setConfirm(true)}
                        >
                          Request approval
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled
                          title="An approved action and authorised integration are required"
                        >
                          Execute · not connected
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="mx-auto max-w-2xl pt-4">
                <div className="mb-5 flex size-12 items-center justify-center rounded-lg bg-accent">
                  <Sparkles className="size-6 text-primary" />
                </div>
                <h2 className="text-xl font-semibold">What’s happening with your marketing?</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  {w.profile.name} · Last 30 days · Sample reporting period
                </p>
                <div className="mt-7 grid gap-2 sm:grid-cols-2">
                  {suggestedPrompts.map((p) => (
                    <Button
                      key={p}
                      variant="outline"
                      onClick={() => send(p)}
                      className="h-auto min-h-14 justify-start whitespace-normal text-left text-xs leading-relaxed"
                    >
                      {p}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <form
            className="border-t p-4"
            onSubmit={(e) => {
              e.preventDefault();
              send(text);
            }}
          >
            <Textarea
              aria-label="Ask Brand OS"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Ask about performance, agencies or your next decision…"
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                <FilePlus className="size-4" />
                {attachment || "Attach file (demo metadata)"}
                <input
                  className="sr-only"
                  type="file"
                  aria-label="Assistant attachment"
                  onChange={(e) => setAttachment(e.target.files?.[0]?.name ?? "")}
                />
              </label>
              <Button
                type="submit"
                size="icon"
                aria-label="Send question"
                disabled={!text.trim() || busy}
              >
                {busy ? <span className="text-xs">…</span> : <ArrowUp />}
              </Button>
            </div>
          </form>
        </div>
      </div>
      <Modal
        open={confirm}
        onOpenChange={setConfirm}
        title="Request agency review?"
        description="This creates a pending strategy approval. Nothing will be executed."
      >
        <Button
          onClick={() => {
            propose(
              b,
              "AI: creative & checkout review",
              "Review three creative hooks and checkout friction. Evidence: sample ROAS 1.88x and 30% checkout completion. Measure CPA and checkout completion after 7 days.",
              "northwind",
            );
            setConfirm(false);
          }}
        >
          Create approval request
        </Button>
      </Modal>
    </BrandGuard>
  );
}
export function RecommendationsPage() {
  const b = useBrand();
  const [filter, setFilter] = useState("All priorities"),
    [selected, setSelected] = useState<Insight | null>(null);
  const list = b.workspace.insights.filter(
    (i) => filter === "All priorities" || i.priority === filter,
  );
  return (
    <BrandGuard permission="ai">
      <Heading
        title="Recommendations"
        description="Evidence-based opportunities, ready for agency review."
      />
      <div className="mb-5">
        <NativeSelect
          value={filter}
          label="Recommendation priority"
          onChange={setFilter}
          options={["All priorities", "High", "Medium", "Low"]}
        />
      </div>
      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {list.map((i) => (
          <article key={i.id} className="rounded-lg border bg-card p-5">
            <div className="flex justify-between">
              <Lightbulb className="size-5 text-primary" />
              <StatusBadge status={i.priority} />
            </div>
            <h2 className="mt-4 text-base font-semibold">{i.title}</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {i.channel} · {b.workspace.agencies.find((a) => a.id === i.agencyId)?.name}
            </p>
            <div className="mt-5 space-y-4 text-xs leading-relaxed">
              <div>
                <p className="font-semibold">Evidence / problem</p>
                <p className="mt-1 text-muted-foreground">{i.evidence}</p>
              </div>
              <div>
                <p className="font-semibold">Suggested action</p>
                <p className="mt-1">{i.action}</p>
              </div>
              <div>
                <p className="font-semibold">Expected measurement</p>
                <p className="mt-1 text-muted-foreground">{i.measurement}</p>
              </div>
            </div>
            <p className="mt-4 text-[10px] text-muted-foreground">
              23 Oct – 21 Nov · sample data · no live sync
            </p>
            <div className="mt-4 flex items-center justify-between gap-2 border-t pt-4">
              <StatusBadge status={i.status} />
              <Button
                size="sm"
                variant="outline"
                disabled={i.status !== "Suggested" || !can(b.role, "approve")}
                onClick={() => setSelected(i)}
              >
                Request approval
              </Button>
            </div>
          </article>
        ))}
      </div>
      {!list.length && (
        <EmptyState
          title="No recommendations"
          hint="There is insufficient data to generate recommendations."
        />
      )}
      <Modal
        open={!!selected}
        onOpenChange={() => setSelected(null)}
        title={selected?.title ?? "Recommendation"}
        description="A brand decision is required before this proposal can become an action."
      >
        <Button
          onClick={() => {
            if (!selected) return;
            propose(
              b,
              selected.title,
              `${selected.action} Evidence: ${selected.evidence} Measurement: ${selected.measurement}`,
              selected.agencyId,
            );
            b.update((w) => ({
              ...w,
              insights: w.insights.map((i) =>
                i.id === selected.id ? { ...i, status: "Awaiting approval" } : i,
              ),
            }));
            setSelected(null);
          }}
        >
          Submit proposal for approval
        </Button>
      </Modal>
    </BrandGuard>
  );
}
export function ForecastsPage() {
  const b = useBrand(),
    t = totals(b.workspace.campaigns);
  const [scenario, setScenario] = useState("Expected"),
    [spend, setSpend] = useState(400000);
  const f = forecast(spend, scenario);
  const scenarioDetails = <DataTable rows={["Conservative", "Expected", "Optimistic"].map((s) => ({ id: s, scenario: s, ...forecast(spend, s) }))} columns={[{ key: "scenario", label: "Scenario", value: (r) => r.scenario }, { key: "spend", label: "Spend forecast", value: (r) => r.spend, render: (r) => inr(r.spend) }, { key: "revenue", label: "Revenue estimate", value: (r) => r.revenue, render: (r) => inr(r.revenue) }, { key: "roas", label: "Assumed ROAS", value: (r) => r.roas, render: (r) => fmtRoas(r.roas) }]} />;
  return (
    <BrandGuard permission="ai">
      <Heading
        title="Marketing forecasts"
        description="Estimated scenarios, not guaranteed outcomes."
        actions={<span className="rounded border border-warning px-2 py-1 text-xs">ESTIMATES</span>}
      />
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <NativeSelect
          value={scenario}
          label="Forecast scenario"
          onChange={setScenario}
          options={["Conservative", "Expected", "Optimistic"]}
        />
        <label className="flex items-center gap-2 text-xs">
          Projected spend (INR)
          <Input
            type="number"
            min="0"
            max="10000000"
            step="10000"
            value={spend}
            onChange={(e) => setSpend(Math.max(0, Math.min(10000000, Number(e.target.value))))}
            className="w-40"
          />
        </label>
      </div>
      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric
          label="Spend forecast"
          value={inr(f.spend)}
          previous={inr(t.spend)}
          change={t.spend ? (f.spend / t.spend - 1) * 100 : 0}
          definition="User-entered scenario spend, not an approved budget."
          details={scenarioDetails}
        />
        <Metric
          label="Revenue forecast"
          value={inr(f.revenue)}
          previous={inr(t.revenue)}
          change={t.revenue ? (f.revenue / t.revenue - 1) * 100 : 0}
          definition="Estimated attributed revenue at the scenario ROAS."
          details={scenarioDetails}
        />
        <Metric
          label="ROAS forecast"
          value={fmtRoas(f.roas)}
          previous="1.88x sample baseline"
          change={(f.roas / 1.875 - 1) * 100}
          definition="Scenario assumption: 1.50x conservative, 1.875x expected, 2.25x optimistic."
          details={scenarioDetails}
        />
        <Metric
          label="Budget projection"
          value={inr(b.workspace.profile.budget - f.spend)}
          previous="₹1,00,000 remaining"
          change={0}
          definition="Monthly advertising budget less scenario spend."
          details={<><p className="text-sm">Monthly budget: {inr(b.workspace.profile.budget)} · Scenario spend: {inr(f.spend)}</p>{scenarioDetails}</>}
        />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Block title="Scenario comparison" subtitle="Next 30 days · illustrative assumptions" details={scenarioDetails}>
          <MultiChart
            data={["Conservative", "Expected", "Optimistic"].map((s) => ({
              scenario: s,
              ...forecast(spend, s),
            }))}
            x="scenario"
            money
            series={[
              { key: "spend", label: "Spend", type: "bar", color: "var(--chart-2)" },
              { key: "revenue", label: "Estimated revenue", type: "bar" },
            ]}
          />
        </Block>
        <Block title="Forecast assumptions">
          <div className="space-y-4 text-sm leading-relaxed">
            <p>Conservative: 1.50x ROAS (20% below sample baseline).</p>
            <p>Expected: 1.875x ROAS (same as current sample period).</p>
            <p>Optimistic: 2.25x ROAS (20% above sample baseline).</p>
            <p className="text-muted-foreground">
              Assumes comparable products, inventory, conversion behaviour and attribution. No
              statistical model or live integrations are connected. Revenue does not represent
              incremental sales or net profit.
            </p>
            <p className="text-xs text-muted-foreground">
              Source: ₹4,00,000 spend / ₹7,50,000 revenue sample baseline · 23 Oct – 21 Nov 2026.
            </p>
          </div>
        </Block>
      </div>
    </BrandGuard>
  );
}
