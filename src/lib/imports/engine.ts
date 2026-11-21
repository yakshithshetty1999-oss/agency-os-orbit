// Pure import logic: field catalogue, mapping suggestions, validation and duplicate detection.
export const ENTITIES = ["client", "contact", "lead", "activity", "task"] as const;
export type Entity = (typeof ENTITIES)[number];
export const ENTITY_LABEL: Record<Entity, string> = { client: "Clients & Brands", contact: "Contacts", lead: "Leads", activity: "Activities & Notes", task: "Projects & Tasks" };

export const FIELDS: Record<Entity, { key: string; label: string; required?: boolean; syn: string[] }[]> = {
  client: [
    { key: "name", label: "Brand name", required: true, syn: ["brand", "brand name", "client", "client name", "company", "company name", "account", "business"] },
    { key: "website", label: "Website", syn: ["website", "url", "site", "web", "domain", "website url"] },
    { key: "industry", label: "Industry", syn: ["industry", "category", "sector", "vertical"] },
    { key: "status", label: "CRM status", syn: ["status", "crm status", "client status", "stage"] },
    { key: "manager", label: "Account manager", syn: ["manager", "account manager", "owner", "am"] },
    { key: "city", label: "City", syn: ["city", "location"] },
    { key: "notes", label: "Summary of brand", syn: ["notes", "description", "summary", "company notes", "about"] },
    { key: "contactName", label: "Contact person", syn: ["contact", "contact person", "contact name", "poc"] },
    { key: "email", label: "Email ID", syn: ["email", "email id", "e-mail", "mail"] },
    { key: "phone", label: "Phone number", syn: ["phone", "mobile", "phone number", "contact number", "whatsapp"] },
  ],
  contact: [
    { key: "name", label: "Contact name", required: true, syn: ["name", "contact", "contact name", "contact person", "full name", "person"] },
    { key: "email", label: "Email ID", syn: ["email", "email id", "e-mail", "mail"] },
    { key: "phone", label: "Phone number", syn: ["phone", "mobile", "phone number", "contact number", "whatsapp"] },
    { key: "role", label: "Role", syn: ["role", "title", "designation", "position", "job title"] },
    { key: "company", label: "Company", syn: ["company", "brand", "client", "organisation", "organization", "account"] },
    { key: "notes", label: "Notes", syn: ["notes", "comments", "remarks"] },
  ],
  lead: [
    { key: "name", label: "Lead name", required: true, syn: ["lead", "lead name", "name", "contact", "contact person"] },
    { key: "company", label: "Company", syn: ["company", "brand", "business", "organisation", "organization"] },
    { key: "email", label: "Email ID", syn: ["email", "email id", "e-mail", "mail"] },
    { key: "phone", label: "Phone number", syn: ["phone", "mobile", "phone number", "contact number"] },
    { key: "website", label: "Website", syn: ["website", "url", "site", "instagram", "instagram url"] },
    { key: "source", label: "Lead source", syn: ["source", "lead source", "channel", "origin"] },
    { key: "status", label: "Status", syn: ["status", "stage", "lead status", "crm status"] },
    { key: "followUp", label: "Follow-up date", syn: ["follow-up", "follow up", "followup", "follow-up date", "next follow up", "next action date"] },
    { key: "notes", label: "Notes", syn: ["notes", "comments", "remarks", "summary"] },
  ],
  activity: [
    { key: "summary", label: "Activity / note", required: true, syn: ["note", "notes", "activity", "summary", "description", "interaction", "details"] },
    { key: "kind", label: "Type", syn: ["type", "kind", "channel", "activity type"] },
    { key: "date", label: "Event date", syn: ["date", "event date", "meeting date", "occurred", "on"] },
    { key: "company", label: "Client / company", syn: ["client", "company", "brand", "account"] },
  ],
  task: [
    { key: "title", label: "Task name", required: true, syn: ["task", "task name", "title", "action", "to do", "todo"] },
    { key: "client", label: "Client", syn: ["client", "brand", "company", "account"] },
    { key: "assignee", label: "Assigned member", syn: ["assignee", "assigned to", "owner", "member", "responsible"] },
    { key: "due", label: "Deadline", syn: ["due", "due date", "deadline", "date"] },
    { key: "status", label: "Status", syn: ["status", "stage"] },
    { key: "priority", label: "Priority", syn: ["priority", "urgency"] },
  ],
};

const norm = (s: string) => s.toLowerCase().replace(/[_\-.]+/g, " ").replace(/\s+/g, " ").trim();
export type Suggestion = { field: string | null; confidence: "high" | "low" | "none" };
/** Exact synonym match = high (auto-mapped); partial match = low (shown, NOT auto-applied). */
export function suggestField(entity: Entity, header: string, samples: string[] = []): Suggestion {
  const h = norm(header);
  for (const f of FIELDS[entity]) if (f.syn.includes(h) || norm(f.label) === h || f.key.toLowerCase() === h) return { field: f.key, confidence: "high" };
  for (const f of FIELDS[entity]) if (f.syn.some((s) => s.length > 3 && (h.includes(s) || s.includes(h)) && h.length > 2)) return { field: f.key, confidence: "low" };
  const vals = samples.filter(Boolean);
  if (vals.length && vals.every((v) => EMAIL.test(v)) && FIELDS[entity].some((f) => f.key === "email")) return { field: "email", confidence: "low" };
  return { field: null, confidence: "none" };
}
export function suggestMapping(entity: Entity, headers: string[], rows: Record<string, string>[] = []) {
  const used = new Set<string>();
  return Object.fromEntries(headers.map((h) => {
    const s = suggestField(entity, h, rows.slice(0, 5).map((r) => r[h] ?? ""));
    if (s.field && used.has(s.field)) return [h, { field: null, confidence: "none" as const, hint: s.field }];
    if (s.field) used.add(s.field);
    return [h, s.confidence === "high" ? { field: s.field, confidence: s.confidence } : { field: null, confidence: s.confidence, hint: s.field }];
  })) as Record<string, { field: string | null; confidence: Suggestion["confidence"]; hint?: string | null }>;
}
/** Picks the entity whose required + high-confidence fields best match the headers. */
export function suggestEntity(headers: string[]): Entity {
  let best: Entity = "contact", score = -1;
  for (const e of ENTITIES) {
    const sc = headers.reduce((a, h) => { const s = suggestField(e, h); return a + (s.confidence === "high" ? 2 : s.confidence === "low" ? 1 : 0); }, 0) + (headers.some((h) => suggestField(e, h).field === FIELDS[e].find((f) => f.required)?.key) ? 1 : 0);
    if (sc > score) { score = sc; best = e; }
  }
  return best;
}

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const normPhone = (p?: string | null) => { const d = (p ?? "").replace(/\D/g, ""); return d.length > 10 ? d.slice(-10) : d; };
export const domainOf = (u?: string | null) => { const s = (u ?? "").trim().toLowerCase(); if (!s) return ""; try { return new URL(s.includes("://") ? s : `https://${s}`).hostname.replace(/^www\./, ""); } catch { return ""; } };
export const normName = (n?: string | null) => (n ?? "").toLowerCase().replace(/\b(pvt|private|ltd|limited|llp|inc|co)\b\.?/g, "").replace(/[^a-z0-9]/g, "");

export function applyMapping(row: Record<string, string>, mapping: Record<string, { field: string | null }>) {
  const out: Record<string, string> = {};
  for (const [col, m] of Object.entries(mapping)) if (m.field) { const v = String(row[col] ?? "").trim(); if (v) out[m.field] = out[m.field] ? `${out[m.field]}; ${v}` : v; }
  return out;
}
export function validate(entity: Entity, r: Record<string, string>) {
  const errors: string[] = [], warnings: string[] = [];
  for (const f of FIELDS[entity]) if (f.required && !r[f.key]) errors.push(`Missing ${f.label}`);
  if (r["email"] && !EMAIL.test(r["email"])) errors.push(`Invalid email "${r["email"]}"`);
  if (r["phone"] && normPhone(r["phone"]).length < 7) warnings.push("Phone number looks incomplete");
  for (const k of ["followUp", "date", "due"]) if (r[k] && !toISODate(r[k])) warnings.push(`Unrecognised date "${r[k]}"`);
  if ((entity === "contact" || entity === "lead") && !r["email"] && !r["phone"]) warnings.push("No email or phone");
  return { errors, warnings };
}
export function toISODate(v: string): string | null {
  const s = v.trim(); if (!s) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/); // Indian DD/MM/YYYY
  if (m) { const y = m[3]!.length === 2 ? `20${m[3]}` : m[3]!; const d = m[1]!.padStart(2, "0"), mo = m[2]!.padStart(2, "0"); if (+mo <= 12 && +d <= 31) return `${y}-${mo}-${d}`; }
  if (/^\d{5}$/.test(s)) { const d = new Date(Date.UTC(1899, 11, 30) + +s * 86400000); return d.toISOString().slice(0, 10); } // Excel serial
  const t = Date.parse(s); return Number.isNaN(t) ? null : new Date(t).toISOString().slice(0, 10);
}

export type Existing = { id: string; name?: string | null; email?: string | null; phone?: string | null; website?: string | null; extra?: string | null };
export type DupStatus = "new" | "existing" | "potential" | "conflict";
/** Exact email / phone / domain / record id → existing (conflict when other key fields differ); similar name only → potential duplicate. */
export function detectDuplicate(r: Record<string, string>, pool: Existing[], idField = "id"): { status: DupStatus; matchId?: string; reason?: string; conflicts?: string[] } {
  const email = r["email"]?.toLowerCase(), phone = normPhone(r["phone"]), dom = domainOf(r["website"]), name = normName(r["name"] ?? r["title"] ?? r["summary"]);
  for (const e of pool) {
    let reason = "";
    if (r[idField] && r[idField] === e.id) reason = "Same CRM record ID";
    else if (email && e.email?.toLowerCase() === email) reason = "Exact email match";
    else if (phone.length >= 7 && normPhone(e.phone) === phone) reason = "Same phone number";
    else if (dom && domainOf(e.website) === dom) reason = "Same website domain";
    else if (name && normName(e.name) === name && (!r["extra"] || r["extra"] === e.extra)) reason = "Same name";
    if (!reason) continue;
    const conflicts: string[] = [];
    if (email && e.email && e.email.toLowerCase() !== email) conflicts.push("email");
    if (phone && e.phone && normPhone(e.phone) !== phone) conflicts.push("phone");
    if (dom && e.website && domainOf(e.website) !== dom) conflicts.push("website");
    return conflicts.length ? { status: "conflict", matchId: e.id, reason, conflicts } : { status: "existing", matchId: e.id, reason };
  }
  if (name.length >= 4) { const p = pool.find((e) => { const n = normName(e.name); return n.length >= 4 && (n.includes(name) || name.includes(n)); }); if (p) return { status: "potential", matchId: p.id, reason: "Similar name" }; }
  return { status: "new" };
}
export const defaultAction = (s: DupStatus): "create" | "update" | "skip" | "review" => (s === "new" ? "create" : s === "existing" ? "skip" : "review");
/** Fill-only merge: update never overwrites an existing non-empty value unless policy is "overwrite". */
export function mergeFields(prev: Record<string, unknown>, next: Record<string, string>, policy: "fill" | "overwrite" = "fill") {
  const out: Record<string, unknown> = { ...prev };
  for (const [k, v] of Object.entries(next)) if (v && (policy === "overwrite" || prev[k] === undefined || prev[k] === null || prev[k] === "")) out[k] = v;
  return out;
}

export const FORMATS = ["doc", "docx", "pdf", "xls", "xlsx", "csv"] as const;
export const MAX_FILE_MB = 20;
export function checkFile(name: string, size: number): string | null {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (!(FORMATS as readonly string[]).includes(ext)) return `${name}: only DOC, DOCX, PDF, XLS, XLSX and CSV are supported.`;
  if (!size) return `${name} is empty.`;
  if (size > MAX_FILE_MB * 1024 * 1024) return `${name} is larger than ${MAX_FILE_MB} MB.`;
  return null;
}
export const CLASSIFICATIONS = ["Structured CRM data", "Client document", "Historical report", "Marketing report", "Business record", "General reference", "Unknown"] as const;
