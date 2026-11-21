import { toast } from "sonner";
import { Download, Share2 } from "lucide-react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ReportView } from "./ReportView";
import { useDemo } from "@/lib/demo/store";
import type { Report } from "@/lib/demo/data";

export function ReportDialog({ report, onClose, canShare = true }: { report: Report | null; onClose: () => void; canShare?: boolean }) {
  const update = useDemo((s) => s.update);
  return (
    <Dialog open={!!report} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="print-area max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader className="sr-only"><DialogTitle>Report preview</DialogTitle><DialogDescription>Full report</DialogDescription></DialogHeader>
        {report && <ReportView report={report} />}
        <DialogFooter className="print:hidden">
          <Button variant="outline" onClick={() => { toast("Opening print dialog — choose “Save as PDF”"); setTimeout(() => window.print(), 300); }}><Download className="size-3.5" />Download PDF</Button>
          {canShare && report && <Button disabled={report.status === "Shared"} onClick={() => { update("reports", (l) => l.map((r) => (r.id === report.id ? { ...r, status: "Shared" } : r))); toast.success("Shared to the brand's portal"); onClose(); }}><Share2 className="size-3.5" />{report.status === "Shared" ? "Already shared" : "Share with client"}</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
