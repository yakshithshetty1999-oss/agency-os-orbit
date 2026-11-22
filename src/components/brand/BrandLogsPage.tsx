import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Input } from "@/components/ui/input";
import { useBrand } from "./useBrand";
import { makeBrandMessageLogs, useBrandLogs, type BrandLog } from "@/lib/brand/logs";
import { Heading, Block, NativeSelect, Export } from "./ui";

const ACTIONS = ["All actions", "message", "viewed", "clicked", "changed", "created", "deleted"];

export function BrandLogsPage() {
  const b = useBrand();
  const all = useBrandLogs((s) => s.logs);
  const [person, setPerson] = useState("Everyone"), [action, setAction] = useState("All actions"), [q, setQ] = useState("");
  const messageLogs = useMemo(
    () => makeBrandMessageLogs(b.activeId, b.workspace.messages, b.workspace.agencies),
    [b.activeId, b.workspace.messages, b.workspace.agencies],
  );
  const logs = useMemo(
    () => [...all.filter((l) => l.workspaceId === b.activeId), ...messageLogs].sort((x, y) => Date.parse(y.at) - Date.parse(x.at)),
    [all, b.activeId, messageLogs],
  );
  const people = ["Everyone", ...Array.from(new Set(logs.map((l) => l.actor)))];
  const rows = logs.filter((l: BrandLog) =>
    (person === "Everyone" || l.actor === person) && (action === "All actions" || l.action === action) &&
    (!q || `${l.actor} ${l.detail} ${l.path}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <div>
      <Heading eyebrow="Brand Settings" title="All Logs" description="Every view, click, change and agency message in this workspace — including you. Entries marked Demo are sample or locally saved data."
        actions={<Export name="brand-os-logs" rows={rows.map(({ at, actor, role, action, detail, path }) => ({ at, actor, role, action, detail, path }))} />} />
      <Block title={`${rows.length} entries`} subtitle="Newest first · activity and conversations stored in this browser for the demo">
        <div className="mb-4 flex flex-wrap gap-2">
          <NativeSelect value={person} label="Person" options={people} onChange={setPerson} className="max-w-56" />
          <NativeSelect value={action} label="Action" options={ACTIONS} onChange={setAction} className="max-w-44" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search activity or messages" className="h-9 max-w-64" />
        </div>
        <ul className="divide-y">
          {rows.slice(0, 300).map((l) => (
            <li key={l.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-sm">
              <span className="w-36 shrink-0 text-xs text-muted-foreground">{new Date(l.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span>
              <span className="rounded border px-1.5 py-0.5 text-[11px] uppercase text-muted-foreground">{l.action}</span>
              <span className="font-medium">{l.actor}</span>
              <span className="text-xs text-muted-foreground">{l.role}</span>
              <span className="min-w-0 flex-1">{l.detail}{l.demo && <span className="ml-2 text-[11px] text-muted-foreground">Demo</span>}</span>
              <Link to={l.path} className="text-xs text-primary underline">Open</Link>
            </li>
          ))}
          {!rows.length && <li className="py-8 text-center text-sm text-muted-foreground">No matching logs</li>}
        </ul>
      </Block>
    </div>
  );
}
