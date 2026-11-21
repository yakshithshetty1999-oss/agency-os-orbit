import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Clock } from "lucide-react";
import { PageHeader, Panel, EmptyState } from "@/components/app/ui-bits";
import { MeetingDialog } from "@/components/app/MeetingDialog";
import { useBrand } from "@/components/app/brand";
import { Button } from "@/components/ui/button";
import { TODAY } from "@/lib/demo/data";
import { fmtDate } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/brand/meetings")({
  head: () => seo("Meetings", "Upcoming and past meetings with your agency, with shared notes."),
  component: BrandMeetings,
});

function BrandMeetings() {
  const b = useBrand();
  const [open, setOpen] = useState(false);
  const list = [...b.meetings].sort((a, c) => c.date.localeCompare(a.date));
  return (
    <>
      <PageHeader title="Meetings" description="Your meetings with the agency team." actions={<Button size="sm" onClick={() => setOpen(true)}><Plus className="size-3.5" />Request meeting</Button>} />
      <div className="space-y-3">{list.map((m) => (
        <Panel key={m.id} title={m.title} description={m.date >= TODAY ? "Upcoming" : "Past"} action={<span className="flex items-center gap-1 text-xs text-muted-foreground"><Clock className="size-3" />{fmtDate(m.date)} · {m.time}</span>}>
          <p className="text-xs text-muted-foreground">With {m.participants.join(", ") || "your agency"}</p>
          {m.notes && <p className="mt-2 rounded bg-secondary px-3 py-2 text-sm">{m.notes}</p>}
        </Panel>
      ))}{!list.length && <EmptyState title="No meetings yet" hint="Request a meeting and your agency will confirm a time." />}</div>
      <MeetingDialog open={open} onOpenChange={setOpen} clientId={b.client.id} />
    </>
  );
}
