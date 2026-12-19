import { cloneElement, isValidElement, useId, useState, type ReactElement, type ReactNode } from "react";
import { useSessionState } from "@/hooks/useSessionState";
import { toast } from "sonner";
import { useDemo, uid } from "@/lib/demo/store";
import { TASK_STATUSES, type Client, type Task, type Priority, type ClientStatus } from "@/lib/demo/data";

type Contact = Client["contacts"][number];
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { TODAY } from "@/lib/demo/data";
import { cn } from "@/lib/utils";
import { Plus, Trash2 } from "lucide-react";

export function Field({ label, error, children, htmlFor }: { label: string; error?: string | undefined; children: ReactNode; htmlFor?: string | undefined }) {
  const generatedId = useId();
  const labelId = `${generatedId}-label`;
  const childProps = isValidElement(children) ? children.props as { id?: string; className?: string; "aria-describedby"?: string } : undefined;
  const controlId = htmlFor ?? childProps?.id ?? generatedId;
  const errorId = `${controlId}-error`;
  const isGroup = isValidElement(children) && children.type === "div";
  const describedBy = [childProps?.["aria-describedby"], error ? errorId : undefined].filter(Boolean).join(" ") || undefined;
  const control = isValidElement(children)
    ? cloneElement(children as ReactElement<Record<string, unknown>>, {
        id: childProps?.id ?? controlId,
        ...(isGroup ? { role: "group", "aria-labelledby": labelId } : {}),
        ...(error ? { "aria-invalid": true, "aria-describedby": describedBy } : {}),
        ...(isGroup && error ? { className: cn(childProps?.className, "rounded-md border border-destructive/50 p-2 focus-within:ring-2 focus-within:ring-destructive/30") } : {}),
      })
    : children;
  return (
    <div className="space-y-2">
      <Label id={labelId} htmlFor={isGroup ? undefined : controlId} className="ds-form-label text-[length:var(--ds-form-label)]">{label}</Label>
      {control}
      {error && <p id={errorId} className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

export function Pick({ value, onChange, options, placeholder, id, "aria-describedby": describedBy, "aria-invalid": invalid }: { value: string; onChange: (v: string) => void; options: (string | { value: string; label: string })[]; placeholder?: string; id?: string; "aria-describedby"?: string; "aria-invalid"?: boolean }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id} aria-describedby={describedBy} aria-invalid={invalid} className="w-full"><SelectValue placeholder={placeholder ?? "Select"} /></SelectTrigger>
      <SelectContent>{options.map((o) => { const v = typeof o === "string" ? o : o.value; return <SelectItem key={v} value={v}>{typeof o === "string" ? o : o.label}</SelectItem>; })}</SelectContent>
    </Select>
  );
}

const SERVICES = ["Meta Ads", "Google Ads", "Creative", "CRO", "Email", "Reporting", "Audit"];

export function ClientDialog({ open, onOpenChange, client }: { open: boolean; onOpenChange: (o: boolean) => void; client?: Client }) {
  const { update, employees } = useDemo();
  const blank = {
    name: "",
    industry: "",
    status: "Onboarding" as ClientStatus,
    manager: "Arjun Rao",
    services: ["Meta Ads"],
    retainer: "50000",
    adBudget: "150000",
    website: "",
    city: "",
    contractEnd: "2027-11-30",
    contacts: [{ name: "", role: "Primary contact", email: "", phone: "" }] as Contact[]
  };

  const init = client
    ? {
        ...client,
        retainer: String(client.retainer),
        adBudget: String(client.adBudget),
        contacts: client.contacts?.length ? client.contacts.map(c => ({ ...c })) : [{ name: "", role: "Primary contact", email: "", phone: "" }]
      }
    : blank;

  const [f, setF] = useSessionState("client-form", init);
  const [err, setErr] = useState<Record<string, string>>({});
  // Remembered with the form, so a reload keeps the half-filled form instead of resetting it.
  const [last, setLast] = useSessionState<string | undefined>("client-form-for", undefined);
  const key = `${open}-${client?.id}`;
  if (key !== last) { setLast(key); setF(init); setErr({}); }

  const submit = () => {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 2) e["name"] = "Enter the brand name";
    if (!f.industry.trim()) e["industry"] = "Enter an industry";
    if (!(+f.retainer > 0)) e["retainer"] = "Retainer must be greater than ₹0";
    if (!(+f.adBudget >= 0) || f.adBudget === "") e["adBudget"] = "Enter a valid ad budget";
    if (!f.services.length) e["services"] = "Pick at least one service";

    // Validate contacts
    f.contacts.forEach((contact, idx) => {
      if (contact.email && !/^\S+@\S+\.\S+$/.test(contact.email)) {
        e[`contact_email_${idx}`] = "Enter a valid email";
      }
    });

    setErr(e);
    if (Object.keys(e).length) return;

    const cleanedContacts = f.contacts.filter(c => c.name.trim() || c.email.trim() || c.phone.trim());

    if (client) {
      update("clients", (l) => l.map((c) => c.id === client.id ? {
        ...c,
        name: f.name,
        industry: f.industry,
        status: f.status,
        manager: f.manager,
        services: f.services,
        retainer: +f.retainer,
        adBudget: +f.adBudget,
        website: f.website,
        city: f.city,
        contractEnd: f.contractEnd,
        contacts: cleanedContacts.length ? cleanedContacts : c.contacts
      } : c));
      toast.success(`${f.name} updated`);
    } else {
      const c: Client = {
        id: f.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + uid(""),
        name: f.name,
        industry: f.industry,
        status: f.status,
        manager: f.manager,
        services: f.services,
        retainer: +f.retainer,
        adBudget: +f.adBudget,
        spend: 0,
        revenue: 0,
        purchases: 0,
        impressions: 0,
        clicks: 0,
        contractStart: TODAY,
        contractEnd: f.contractEnd,
        website: f.website,
        city: f.city,
        color: `oklch(0.55 0.11 ${Math.floor(Math.random() * 360)})`,
        contacts: cleanedContacts,
        costs: { employee: Math.round(+f.retainer * 0.45), software: 4000, other: 2000 },
        notes: []
      };
      update("clients", (l) => [c, ...l]);
      toast.success(`${f.name} added to your clients`);
    }
    onOpenChange(false);
  };

  const s = (k: keyof typeof f) => (ev: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: ev.target.value });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{client ? "Edit client" : "Add new client"}</DialogTitle>
          <DialogDescription>Brand details, commercial terms, account ownership and contacts.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Brand name" error={err["name"]} htmlFor="cn"><Input id="cn" value={f.name} onChange={s("name")} placeholder="e.g. Kaveri Naturals" /></Field>
          <Field label="Industry" error={err["industry"]} htmlFor="ci"><Input id="ci" value={f.industry} onChange={s("industry")} placeholder="Skincare" /></Field>
          <Field label="Status"><Pick value={f.status} onChange={(v) => setF({ ...f, status: v as ClientStatus })} options={["Active", "Onboarding", "Paused", "Churn risk"]} /></Field>
          <Field label="Account manager"><Pick value={f.manager} onChange={(v) => setF({ ...f, manager: v })} options={employees.map((e) => e.name)} /></Field>
          <Field label="Monthly retainer (₹)" error={err["retainer"]} htmlFor="cr"><Input id="cr" type="number" value={f.retainer} onChange={s("retainer")} /></Field>
          <Field label="Monthly ad budget (₹)" error={err["adBudget"]} htmlFor="cb"><Input id="cb" type="number" value={f.adBudget} onChange={s("adBudget")} /></Field>
          <Field label="Website" htmlFor="cw"><Input id="cw" value={f.website} onChange={s("website")} placeholder="brand.in" /></Field>
          <Field label="City" htmlFor="cc"><Input id="cc" value={f.city} onChange={s("city")} placeholder="Mumbai" /></Field>
          <Field label="Contract end" htmlFor="cd"><Input id="cd" type="date" value={f.contractEnd} onChange={s("contractEnd")} /></Field>

          <div className="sm:col-span-2 space-y-3 pt-2 border-t">
            <div className="flex items-center justify-between">
              <Label className="font-medium">Client Contacts</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setF({ ...f, contacts: [...f.contacts, { name: "", role: "Contact", email: "", phone: "" }] })}
              >
                <Plus className="size-3.5 mr-1" /> Add contact
              </Button>
            </div>

            <div className="space-y-3">
              {f.contacts.map((contact, idx) => (
                <div key={idx} className="grid gap-3 p-3 rounded-lg border bg-card sm:grid-cols-12 items-start relative">
                  <div className="sm:col-span-4 space-y-1">
                    <Label className="text-[11px] text-muted-foreground">Name</Label>
                    <Input
                      value={contact.name}
                      onChange={(e) => {
                        const contacts = [...f.contacts];
                        contacts[idx] = { ...contacts[idx]!, name: e.target.value };
                        setF({ ...f, contacts });
                      }}
                      placeholder="Contact name"
                    />
                  </div>
                  <div className="sm:col-span-3 space-y-1">
                    <Label className="text-[11px] text-muted-foreground">Role</Label>
                    <Input
                      value={contact.role}
                      onChange={(e) => {
                        const contacts = [...f.contacts];
                        contacts[idx] = { ...contacts[idx]!, role: e.target.value };
                        setF({ ...f, contacts });
                      }}
                      placeholder="Primary contact"
                    />
                  </div>
                  <div className="sm:col-span-4 space-y-1">
                    <Label className="text-[11px] text-muted-foreground">Email</Label>
                    <Input
                      value={contact.email}
                      onChange={(e) => {
                        const contacts = [...f.contacts];
                        contacts[idx] = { ...contacts[idx]!, email: e.target.value };
                        setF({ ...f, contacts });
                      }}
                      placeholder="name@brand.in"
                    />
                    {err[`contact_email_${idx}`] && <p className="text-[10px] text-destructive">{err[`contact_email_${idx}`]}</p>}
                  </div>
                  <div className="sm:col-span-1 flex items-end justify-center pt-5">
                    {f.contacts.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-8 text-muted-foreground hover:text-destructive"
                        onClick={() => {
                          const contacts = f.contacts.filter((_, i) => i !== idx);
                          setF({ ...f, contacts });
                        }}
                        aria-label="Remove contact"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="sm:col-span-2 pt-2"><Field label="Services" error={err["services"]}>
            <div className="flex flex-wrap gap-3">{SERVICES.map((sv) => (
              <label key={sv} className="flex items-center gap-1.5 text-sm cursor-pointer"><Checkbox checked={f.services.includes(sv)} onCheckedChange={(c) => setF({ ...f, services: c ? [...f.services, sv] : f.services.filter((x) => x !== sv) })} />{sv}</label>
            ))}</div>
          </Field></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit}>{client ? "Save changes" : "Add client"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function TaskDialog({ open, onOpenChange, task, defaults }: { open: boolean; onOpenChange: (o: boolean) => void; task?: Task; defaults?: Partial<Task> }) {
  const { update, employees, clients } = useDemo();
  const blank: Task = { id: "", title: "", clientId: clients[0]?.id ?? "", assignee: employees[1]?.name ?? "", status: "Not Started", priority: "Medium", due: "2026-11-28", project: "General", ...defaults };
  const [f, setF] = useSessionState<Task>("task-form", task ?? blank);
  const [err, setErr] = useState<Record<string, string>>({});
  const [last, setLast] = useSessionState<string | undefined>("task-form-for", undefined);
  const key = `${open}-${task?.id}`;
  if (key !== last) { setLast(key); setF(task ?? blank); setErr({}); }
  const submit = () => {
    const e: Record<string, string> = {};
    if (f.title.trim().length < 3) e["title"] = "Task title needs at least 3 characters";
    if (!f.due) e["due"] = "Pick a due date";
    if (!f.project.trim()) e["project"] = "Enter a project";
    setErr(e); if (Object.keys(e).length) return;
    if (task) { update("tasks", (l) => l.map((t) => (t.id === task.id ? f : t))); toast.success("Task updated"); }
    else { update("tasks", (l) => [{ ...f, id: uid("t") }, ...l]); toast.success(`Task created and assigned to ${f.assignee}`); }
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader><DialogTitle>{task ? "Edit task" : "Create task"}</DialogTitle><DialogDescription>Assign work to a teammate and link it to a client.</DialogDescription></DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><Field label="Title" error={err["title"]} htmlFor="tt"><Input id="tt" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Weekly performance report" /></Field></div>
          <Field label="Client"><Pick value={f.clientId} onChange={(v) => setF({ ...f, clientId: v })} options={clients.map((c) => ({ value: c.id, label: c.name }))} /></Field>
          <Field label="Project" error={err["project"]} htmlFor="tp"><Input id="tp" value={f.project} onChange={(e) => setF({ ...f, project: e.target.value })} /></Field>
          <Field label="Assignee"><Pick value={f.assignee} onChange={(v) => setF({ ...f, assignee: v })} options={employees.map((e) => e.name)} /></Field>
          <Field label="Due date" error={err["due"]} htmlFor="td"><Input id="td" type="date" value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} /></Field>
          <Field label="Priority"><Pick value={f.priority} onChange={(v) => setF({ ...f, priority: v as Priority })} options={["Low", "Medium", "High", "Urgent"]} /></Field>
          <Field label="Status"><Pick value={f.status} onChange={(v) => setF({ ...f, status: v as Task["status"] })} options={TASK_STATUSES} /></Field>
          <Field label="Repeats"><Pick value={f.recurring ?? "none"} onChange={(v) => { const { recurring: _r, ...rest } = f; setF(v === "none" ? rest : { ...rest, recurring: v as "Weekly" | "Monthly" }); }} options={[{ value: "none", label: "Does not repeat" }, "Weekly", "Monthly"]} /></Field>
        </div>
        <DialogFooter>
          {task && <Button variant="ghost" className="mr-auto text-destructive" onClick={() => { update("tasks", (l) => l.filter((t) => t.id !== task.id)); toast("Task deleted"); onOpenChange(false); }}>Delete</Button>}
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button><Button onClick={submit}>{task ? "Save" : "Create task"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
