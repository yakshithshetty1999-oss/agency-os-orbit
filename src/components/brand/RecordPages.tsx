import { useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Check,
  Download,
  FileText,
  MessageCircle,
  Plus,
  Save,
  Share2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Heading,
  DataTable,
  Modal,
  FormField,
  NativeSelect,
  BrandGuard,
  StatusBadge,
  EmptyState,
  Export,
  Block,
} from "./ui";
import { useBrand } from "./useBrand";
import { can, type Collection, type RecordItem, type Permission } from "@/lib/brand/model";
import { brandId, updateRecord } from "@/lib/brand/store";
import { downloadPdf } from "@/lib/brand/download";
import { inr, fmtDate, fmtRoas, roas } from "@/lib/format";
import { recordInvoicePayment } from "@/lib/brand/transactions";
import { totals } from "@/lib/brand/analytics";
import { readBrandDrilldownSearch, recordsForDrilldown } from "@/lib/brand/drilldown";
const collectionConfig: Record<
  Collection,
  {
    title: string;
    description: string;
    permission: Permission;
    categories: string[];
    statuses: string[];
  }
> = {
  reports: {
    title: "Marketing reports",
    description: "Evidence, observations and next actions from your marketing partners.",
    permission: "marketing",
    categories: [
      "All reports",
      "Weekly Marketing",
      "Monthly Marketing",
      "Campaign Performance",
      "Channel Performance",
      "Revenue",
      "Agency Performance",
      "Marketing Budget",
      "Custom",
    ],
    statuses: ["Draft", "Shared", "Saved"],
  },
  deliverables: {
    title: "Deliverables",
    description: "Track the work your agencies have committed to.",
    permission: "collaboration",
    categories: ["All deliverables", "Creative", "Campaign", "CRO", "Reporting", "Strategy"],
    statuses: [
      "Not Started",
      "In Progress",
      "Under Review",
      "Approved",
      "Rejected",
      "Completed",
      "Overdue",
    ],
  },
  approvals: {
    title: "Approvals",
    description: "Every marketing decision starts with your review.",
    permission: "collaboration",
    categories: ["All approvals", "Creative", "Campaign", "Budget", "Strategy"],
    statuses: ["Pending", "Approved", "Rejected", "Changes requested"],
  },
  meetings: {
    title: "Meetings",
    description: "Agendas, notes and action items in one calendar.",
    permission: "collaboration",
    categories: ["Upcoming", "Past"],
    statuses: ["Pending", "Completed", "Cancelled"],
  },
  documents: {
    title: "Documents",
    description: "Shared brand files, agreements and creative briefs.",
    permission: "collaboration",
    categories: ["All documents", "Brand", "Contract", "Creative", "Strategy"],
    statuses: ["Shared", "Private to brand"],
  },
  invoices: {
    title: "Invoices",
    description: "Agency invoices, due dates and payment status.",
    permission: "finance",
    categories: ["All invoices", "Invoice"],
    statuses: ["Paid", "Pending", "Overdue"],
  },
  expenses: {
    title: "Expenses",
    description: "Advertising, agency retainers and other marketing costs.",
    permission: "finance",
    categories: ["All expenses", "Advertising", "Retainer", "Software", "Production", "Other"],
    statuses: ["Recorded"],
  },
  payments: {
    title: "Payments",
    description: "Recorded marketing payments and transaction references.",
    permission: "finance",
    categories: ["All payments", "Bank transfer", "Card", "UPI"],
    statuses: ["Paid", "Pending", "Failed"],
  },
};
export function RecordPage({ collection }: { collection: Collection }) {
  const b = useBrand(),
    w = b.workspace,
    config = collectionConfig[collection];
  const navigate = useNavigate();
  const search = readBrandDrilldownSearch(useRouterState({ select: (s) => s.location.search }));
  const category = search.category || config.categories[0] || "";
  const updateSearch = (patch: Partial<typeof search>) => void navigate({ to: ".", search: (previous) => ({ ...previous, ...patch }) });
  const [creating, setCreating] = useState(false),
    [comment, setComment] = useState(""),
    [share, setShare] = useState(false),
    [recipient, setRecipient] = useState(""),
    [attachment, setAttachment] = useState(""),
    [comparison, setComparison] = useState(false),
    [decisionStatus, setDecisionStatus] = useState<
      "Approved" | "Rejected" | "Changes requested" | null
    >(null);
  const selected = w[collection].find((r) => r.id === search.record && (!search.agency || r.agencyId === search.agency));
  const rows = recordsForDrilldown(w[collection], category, search.status, search.agency);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const admin = can(b.role, "admin"),
    canApprove = can(b.role, "approve"),
    canEdit =
      collection === "expenses" || collection === "payments" || collection === "invoices"
        ? can(b.role, "finance")
        : collection === "approvals"
          ? canApprove
          : can(b.role, "admin") || b.role === "Marketing Manager";
  const finance = ["invoices", "expenses", "payments"].includes(collection);
  const t = totals(w.campaigns);
  const change = (patch: Partial<RecordItem>, event: string) => {
    if (!selected) return;
    b.update((w) => updateRecord(w, collection, selected.id, patch), event);
  };
  const agency = (id: string) => w.agencies.find((a) => a.id === id)?.name ?? "Brand workspace";
  const pdf = (r: RecordItem) =>
    downloadPdf(r.title, [
      w.profile.name,
      `${r.category} · ${r.date} · ${r.status}`,
      agency(r.agencyId),
      r.description,
      ...(collection === "reports"
        ? [
            `Reporting period: 23 Oct - 21 Nov 2026`,
            `Spend: ${inr(t.spend)} | Attributed revenue: ${inr(t.revenue)} | ROAS: ${fmtRoas(roas(t.revenue, t.spend))}`,
            `Observation: Search ROAS 2.50x; blended ROAS 1.88x.`,
            `Recommendation: Test new creative hooks; measure checkout completion.`,
            `Next action: Review pending creative and strategy approvals.`,
          ]
        : []),
      ...(finance
        ? [
            `Amount: ${inr(r.amount)}`,
            `Due date: ${r.due}`,
            `Sample invoice totals include GST where specified.`,
          ]
        : []),
      ...r.comments.map((c) => `${c.by}: ${c.text}`),
    ]);
  return (
    <BrandGuard permission={config.permission}>
      <Heading
        eyebrow={
          finance ? "Business" : collection === "reports" ? "Marketing" : "Agency collaboration"
        }
        title={config.title}
        description={config.description}
        actions={
          <>
            <Export
              name={`${collection}-demo`}
              rows={w[collection].map((r) => ({
                ...r,
                agency: agency(r.agencyId),
                comments: r.comments.length,
              }))}
            />
            {collection !== "approvals" && (
              <Button size="sm" disabled={!canEdit} onClick={() => setCreating(true)}>
                {collection === "documents" ? <Upload /> : <Plus />}
                {collection === "documents"
                  ? "Upload file"
                  : collection === "reports"
                    ? "Create report"
                    : collection === "meetings"
                      ? "Schedule meeting"
                      : finance
                        ? "Add record"
                        : "Add deliverable"}
              </Button>
            )}
          </>
        }
      />
      {finance && (
        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          <Button variant="ghost" className="h-auto flex-col items-start rounded-lg border bg-card p-4 text-left" onClick={() => updateSearch({ status: "", category: "", record: "" })}>
            <p className="text-xs text-muted-foreground">Total recorded</p>
            <p className="mt-2 text-2xl font-semibold">
              {inr(w[collection].reduce((n, r) => n + r.amount, 0))}
            </p>
          </Button>
          <Button variant="ghost" className="h-auto flex-col items-start rounded-lg border bg-card p-4 text-left" onClick={() => updateSearch({ status: "", category: "", record: "" })}>
            <p className="text-xs text-muted-foreground">Records</p>
            <p className="mt-2 text-2xl font-semibold">{w[collection].length}</p>
          </Button>
          <Button variant="ghost" className="h-auto flex-col items-start rounded-lg border bg-card p-4 text-left" onClick={() => updateSearch({ status: "Outstanding", category: "", record: "" })}>
            <p className="text-xs text-muted-foreground">Outstanding</p>
            <p className="mt-2 text-2xl font-semibold">
              {inr(
                w[collection]
                  .filter((r) => r.status === "Pending" || r.status === "Overdue")
                  .reduce((n, r) => n + r.amount, 0),
              )}
            </p>
          </Button>
        </div>
      )}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Tabs value={category} onValueChange={(category) => updateSearch({ category, record: "" })}>
          <TabsList className="h-auto flex-wrap">
            {config.categories.map((c) => (
              <TabsTrigger key={c} value={c}>
                {c}
                {collection === "approvals" ? " approvals" : ""}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        {collection === "approvals" && (
          <Button size="sm" variant="outline" asChild>
            <Link to="/brand/decisions">Marketing decision log</Link>
          </Button>
        )}
      </div>
      <DataTable
        rows={rows}
        statuses={[...config.statuses, ...(search.status && !config.statuses.includes(search.status) ? [search.status] : [])]}
        statusFilter={search.status || "All statuses"}
        onStatusChange={(status) => updateSearch({ status, record: "" })}
        columns={[
          {
            key: "title",
            label: collection === "invoices" ? "Invoice number" : "Name",
            value: (r) => r.title,
          },
          { key: "agency", label: "Agency", value: (r) => agency(r.agencyId) },
          { key: "category", label: "Category", value: (r) => r.category },
          {
            key: "assignee",
            label: collection === "meetings" ? "Organiser" : "Assigned person",
            value: (r) => r.assignee,
          },
          { key: "date", label: "Date", value: (r) => r.date, render: (r) => fmtDate(r.date) },
          { key: "due", label: "Due", value: (r) => r.due, render: (r) => fmtDate(r.due) },
          ...(finance
            ? [
                {
                  key: "amount",
                  label: "Amount",
                  value: (r: RecordItem) => r.amount,
                  render: (r: RecordItem) => inr(r.amount),
                },
              ]
            : [
                {
                  key: "priority",
                  label: "Priority",
                  value: (r: RecordItem) => r.priority,
                  render: (r: RecordItem) => <StatusBadge status={r.priority} />,
                },
              ]),
          {
            key: "status",
            label: "Status",
            value: (r) => r.status,
            render: (r) => <StatusBadge status={r.status} />,
          },
        ]}
        onOpen={(r) => {
          updateSearch({ record: r.id });
          setComment("");
          setShare(false);
          setComparison(false);
          setDecisionStatus(null);
        }}
      />
      {search.agency && <Button variant="outline" className="mt-3" onClick={() => updateSearch({ agency: "", record: "" })}>Show all agencies</Button>}
      {search.record && !selected && <EmptyState title="Record unavailable" hint="This record is not available in the selected workspace." />}
      <Modal
        open={!!selected}
        onOpenChange={(open) => { if (!open) updateSearch({ record: "" }); }}
        title={selected?.title ?? "Record"}
        description={
          selected
            ? `${agency(selected.agencyId)} · ${selected.category} · ${fmtDate(selected.date)}`
            : ""
        }
      >
        {selected && (
          <>
            <div className="flex items-center gap-2">
              <StatusBadge status={selected.status} />
              <StatusBadge status={selected.priority} />
              {selected.saved && <span className="text-xs text-primary">Saved</span>}
            </div>
            <p className="text-sm leading-relaxed">{selected.description}</p>
            {selected.attachment && (
              <div className="flex items-center gap-2 rounded-md border bg-muted/40 p-3">
                <FileText className="size-5 text-primary" />
                <span className="min-w-0 flex-1 break-all text-xs">{selected.attachment}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Download sample attachment"
                  onClick={() => void pdf(selected)}
                >
                  <Download />
                </Button>
              </div>
            )}
            {collection === "reports" && (
              <div className="rounded-md border bg-muted/30 p-4">
                <p className="text-sm font-semibold">AI report summary · demo analysis</p>
                <dl className="mt-3 space-y-2 text-xs leading-relaxed">
                  <p>
                    <strong>What happened:</strong> {inr(t.spend)} spend generated {inr(t.revenue)}{" "}
                    attributed revenue ({fmtRoas(roas(t.revenue, t.spend))}).
                  </p>
                  <p>
                    <strong>Improved:</strong> Illustrative revenue +8.7% versus the sample previous
                    period.
                  </p>
                  <p>
                    <strong>Declined:</strong> ROAS trails the 2.20x target.
                  </p>
                  <p>
                    <strong>Possible cause:</strong> Prospecting creative efficiency; causal
                    evidence is not available.
                  </p>
                  <p>
                    <strong>Attention:</strong> Checkout completion is 30% in the sample funnel.
                  </p>
                  <p>
                    <strong>Next:</strong> Test three hooks and review shipping visibility.
                  </p>
                </dl>
                <p className="mt-3 text-[10px] text-muted-foreground">
                  Source: sample data · 23 Oct – 21 Nov 2026 · last live sync: never
                </p>
              </div>
            )}
            {collection === "meetings" && (
              <div className="space-y-3 rounded-md border p-3 text-xs">
                <p>Agenda: Performance, pending decisions, next-week priorities.</p>
                <p>Meeting link: Not connected — calendar authorisation required.</p>
                <Button variant="outline" size="sm" asChild>
                  <Link to="/brand/settings/integrations">Connect calendar</Link>
                </Button>
                <FormField label="Meeting notes & action items">
                  <Textarea
                    defaultValue={selected.description}
                    disabled={!canEdit}
                    onBlur={(e) => {
                      if (canEdit && e.target.value !== selected.description)
                        change({ description: e.target.value }, "Meeting notes updated");
                    }}
                  />
                </FormField>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    b.update(
                      (w) => ({
                        ...w,
                        notifications: [
                          {
                            id: brandId("notification"),
                            title: `Reminder: ${selected.title}`,
                            category: "Meetings",
                            severity: "Medium",
                            description: selected.date,
                            date: selected.date,
                            read: false,
                            resolved: false,
                            destination: "/brand/meetings",
                          },
                          ...w.notifications,
                        ],
                      }),
                      "In-app meeting reminder added",
                    )
                  }
                >
                  Add in-app reminder
                </Button>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => void pdf(selected)}>
                <Download />
                Download PDF
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  change(
                    { saved: !selected.saved },
                    `${selected.title}: ${selected.saved ? "unsaved" : "saved"}`,
                  )
                }
              >
                <Save />
                {selected.saved ? "Unsave" : "Save"}
              </Button>
              {collection === "reports" && (
                <>
                  <Button variant="outline" size="sm" onClick={() => setShare(!share)}>
                    <Share2 />
                    Share
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setComparison(!comparison)}>
                    Compare periods
                  </Button>
                </>
              )}
              {collection === "invoices" && selected.status !== "Paid" && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!canEdit}
                  onClick={() => setPaymentOpen(true)}
                >
                  Record demo payment
                </Button>
              )}
              {collection === "deliverables" && (
                <NativeSelect
                  label="Deliverable status"
                  value={selected.status}
                  options={config.statuses}
                  onChange={(status) => {
                    if (canEdit) change({ status }, `${selected.title}: ${status}`);
                  }}
                />
              )}
            </div>
            {comparison && (
              <div className="rounded-md border p-3 text-xs">
                Sample previous period: ₹6,90,000 revenue / ₹3,50,000 spend = 1.97x. Current 30-day
                sample: ₹7,50,000 / ₹4,00,000 = 1.88x. Attributed revenue improved 8.7%; spend rose
                14.3%; ROAS declined 4.9%.
              </div>
            )}
            {share && (
              <div className="flex gap-2">
                <NativeSelect
                  label="Share with team member"
                  value={recipient}
                  onChange={setRecipient}
                  options={[
                    "Choose member",
                    ...w.team
                      .filter((t) => t.status === "Active" && can(t.role, "marketing"))
                      .map((t) => t.email),
                  ]}
                />
                <Button
                  size="sm"
                  disabled={!recipient || recipient === "Choose member"}
                  onClick={() => {
                    change(
                      {
                        comments: [
                          ...selected.comments,
                          {
                            by: w.profile.contact,
                            text: `Shared with authorised team member ${recipient} (demo; no email sent)`,
                            at: new Date().toISOString(),
                          },
                        ],
                      },
                      "Report shared with authorised team member (demo)",
                    );
                    setShare(false);
                    toast.success("Sharing recorded in demo history");
                  }}
                >
                  Share in workspace
                </Button>
              </div>
            )}
            {collection === "approvals" && selected.status === "Pending" && (
              <div className="space-y-3 border-t pt-4">
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    disabled={!canApprove}
                    onClick={() => setDecisionStatus("Approved")}
                  >
                    <Check />
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!canApprove}
                    onClick={() => setDecisionStatus("Changes requested")}
                  >
                    Request changes
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={!canApprove}
                    onClick={() => setDecisionStatus("Rejected")}
                  >
                    <X />
                    Reject
                  </Button>
                </div>
                {decisionStatus && (
                  <div className="rounded-md border bg-muted/30 p-3">
                    <p className="text-xs">
                      Record “{decisionStatus}” in the permanent decision log?
                    </p>
                    <Button
                      size="sm"
                      className="mt-2"
                      disabled={decisionStatus !== "Approved" && !comment.trim()}
                      onClick={() => {
                        if (!canApprove) return;
                        b.decide(selected.id, decisionStatus, comment);
                        setDecisionStatus(null);
                        setComment("");
                        toast.success("Decision recorded in demo approval history");
                      }}
                    >
                      Confirm decision
                    </Button>
                    {decisionStatus !== "Approved" && !comment.trim() && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        Add a reason below before confirming.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
            <div className="border-t pt-3">
              <h3 className="text-sm font-semibold">Comments & history</h3>
              <div className="my-3 space-y-2">
                {selected.comments.map((c, i) => (
                  <div key={i} className="rounded-md bg-muted/50 p-3 text-xs">
                    <strong>{c.by}</strong>
                    <span className="ml-2 text-muted-foreground">{fmtDate(c.at)}</span>
                    <p className="mt-1">{c.text}</p>
                  </div>
                ))}
                {!selected.comments.length && (
                  <p className="text-xs text-muted-foreground">No comments yet.</p>
                )}
              </div>
              <Textarea
                aria-label="Comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Add a comment or decision reason…"
              />
              <Button
                variant="outline"
                size="sm"
                className="mt-2"
                disabled={!comment.trim()}
                onClick={() => {
                  change(
                    {
                      comments: [
                        ...selected.comments,
                        {
                          text: comment.trim(),
                          by: w.profile.contact,
                          at: new Date().toISOString(),
                        },
                      ],
                    },
                    `Comment added to ${selected.title}`,
                  );
                  setComment("");
                  toast.success("Comment saved");
                }}
              >
                <MessageCircle />
                Add comment
              </Button>
            </div>
          </>
        )}
      </Modal>
      <Modal
        open={paymentOpen}
        onOpenChange={setPaymentOpen}
        title="Record demo payment"
        description="Records a payment in this browser only. No money moves."
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!selected || !canEdit) return;
            const f = new FormData(e.currentTarget);
            b.update(
              (w) =>
                recordInvoicePayment(
                  w,
                  selected.id,
                  String(f.get("method")),
                  String(f.get("reference")),
                  new Date().toISOString(),
                ),
              "Demo invoice payment recorded",
            );
            setPaymentOpen(false);
            toast.success("Payment recorded locally — no money moved");
          }}
        >
          <FormField label="Payment method">
            <select name="method" className="h-9 rounded-md border bg-card px-2 text-sm">
              <option>Bank transfer</option>
              <option>UPI</option>
              <option>Card</option>
            </select>
          </FormField>
          <FormField label="Transaction reference (demo)">
            <Input name="reference" required />
          </FormField>
          <Button type="submit">Confirm demo payment</Button>
        </form>
      </Modal>
      <Modal
        open={creating}
        onOpenChange={setCreating}
        title={collection === "documents" ? "Upload a document" : `New ${collection.slice(0, -1)}`}
        description="Saved in this demo workspace; no external emails, meetings or payments are sent."
      >
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!canEdit) return;
            const f = new FormData(e.currentTarget),
              category = String(f.get("category")),
              date = String(f.get("date"));
            const r: RecordItem = {
              id: brandId(collection),
              title: String(f.get("title")),
              category,
              agencyId: String(f.get("agency")),
              status:
                collection === "reports"
                  ? "Draft"
                  : collection === "documents"
                    ? "Private to brand"
                    : finance
                      ? collection === "expenses"
                        ? "Recorded"
                        : "Pending"
                      : collection === "meetings"
                        ? "Pending"
                        : "Not Started",
              date,
              due: String(f.get("due") || date),
              description: String(f.get("description")),
              priority: String(f.get("priority") || "Medium"),
              assignee: String(f.get("assignee") || w.profile.contact),
              amount: Number(f.get("amount") || 0),
              attachment,
              comments: [],
              saved: false,
            };
            b.update(
              (w) => ({ ...w, [collection]: [r, ...w[collection]] }),
              `${r.title} created (demo)`,
            );
            setCreating(false);
            setAttachment("");
            toast.success("Demo record saved");
          }}
        >
          <FormField label="Title">
            <Input name="title" required maxLength={120} />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Category">
              <select name="category" className="h-9 rounded-md border bg-card px-2 text-xs">
                {config.categories
                  .filter((c) => !c.startsWith("All"))
                  .map((c) => (
                    <option key={c}>{c}</option>
                  ))}
              </select>
            </FormField>
            <FormField label="Agency">
              <select name="agency" className="h-9 rounded-md border bg-card px-2 text-xs">
                <option value="">Brand workspace</option>
                {w.agencies
                  .filter((a) => a.status === "Connected")
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
              </select>
            </FormField>
            <FormField label={collection === "meetings" ? "Meeting date" : "Record date"}>
              <Input type="date" name="date" required defaultValue="2026-11-21" />
            </FormField>
            <FormField label="Due date">
              <Input type="date" name="due" required defaultValue="2026-11-25" />
            </FormField>
            {finance ? (
              <FormField label="Amount (INR)">
                <Input type="number" name="amount" min="0" required step="1" />
              </FormField>
            ) : (
              <>
                <FormField label="Assigned person / participants">
                  <Input name="assignee" required defaultValue={w.profile.contact} />
                </FormField>
                <FormField label="Priority">
                  <select name="priority" className="h-9 rounded-md border bg-card px-2 text-xs">
                    {["Low", "Medium", "High", "Urgent"].map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </FormField>
              </>
            )}
          </div>
          <FormField
            label={
              collection === "meetings" ? "Time (IST), agenda and participants" : "Description"
            }
          >
            <Textarea name="description" required />
          </FormField>
          <FormField label="Attachment (demo file metadata only)">
            <Input
              type="file"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f && f.size > 10 * 1024 * 1024) {
                  toast.error("Maximum attachment size is 10 MB");
                  e.target.value = "";
                  return;
                }
                setAttachment(f?.name ?? "");
              }}
            />
          </FormField>
          <Button type="submit">Save demo record</Button>
        </form>
      </Modal>
    </BrandGuard>
  );
}
export function DecisionsPage() {
  const b = useBrand(),
    w = b.workspace;
  const [selected, setSelected] = useState("");
  const d = w.decisions.find((d) => d.id === selected);
  return (
    <BrandGuard permission="collaboration">
      <Heading
        title="Marketing decision log"
        description="Observation → recommendation → decision → execution → outcome."
        actions={<Export name="brand-decisions" rows={w.decisions.map((d) => ({ ...d }))} />}
      />
      <DataTable
        rows={w.decisions}
        columns={[
          { key: "date", label: "Date", value: (d) => d.date, render: (d) => fmtDate(d.date) },
          { key: "observation", label: "Observation", value: (d) => d.observation },
          {
            key: "agency",
            label: "Agency",
            value: (d) => w.agencies.find((a) => a.id === d.agencyId)?.name ?? "",
          },
          { key: "actor", label: "Decision maker", value: (d) => d.actor },
          {
            key: "decision",
            label: "Decision",
            value: (d) => d.decision,
            render: (d) => <StatusBadge status={d.decision} />,
          },
        ]}
        onOpen={(d) => setSelected(d.id)}
      />
      <Modal open={!!d} onOpenChange={() => setSelected("")} title="Decision evidence & outcome">
        {d && (
          <div className="space-y-4">
            {[
              ["Observation", d.observation],
              ["Agency recommendation", d.recommendation],
              ["Brand decision", `${d.decision} by ${d.actor}`],
              ["Supporting evidence", d.evidence],
              ["Execution", d.executionDate || "Not yet executed"],
              ["Outcome", d.outcome],
            ].map(([l, v]) => (
              <div key={l} className="border-l-2 border-primary pl-3">
                <p className="text-xs font-semibold">{l}</p>
                <p className="mt-1 text-sm text-muted-foreground">{v}</p>
              </div>
            ))}
            <p className="text-xs">
              Linked approval:{" "}
              {w.approvals.find((a) => a.id === d.approvalId)?.title ?? d.approvalId}
            </p>
            <p className="text-xs">
              Linked task: {w.deliverables.find((t) => t.id === d.taskId)?.title ?? "Not assigned"}
            </p>
            <p className="text-xs">
              Linked campaign:{" "}
              {w.campaigns.find((c) => c.id === d.campaignId)?.name ?? "Not assigned"}
            </p>
            {can(b.role, "approve") && (
              <form
                className="grid gap-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  b.update(
                    (w) => ({
                      ...w,
                      decisions: w.decisions.map((x) =>
                        x.id === d.id
                          ? {
                              ...x,
                              executionDate: String(f.get("execution")),
                              outcome: String(f.get("outcome")),
                            }
                          : x,
                      ),
                    }),
                    "Decision execution/outcome recorded",
                  );
                  toast.success("Outcome saved in demo history");
                }}
              >
                <FormField label="Execution date">
                  <Input type="date" name="execution" defaultValue={d.executionDate} />
                </FormField>
                <FormField label="Measured outcome">
                  <Textarea name="outcome" required defaultValue={d.outcome} />
                </FormField>
                <Button size="sm" type="submit">
                  Record outcome
                </Button>
              </form>
            )}
          </div>
        )}
      </Modal>
    </BrandGuard>
  );
}
