import { ArrowUpDown } from "lucide-react";
import { TableHead } from "@/components/ui/table";
import { cn } from "@/lib/utils";
export function SortHead<T>({ k, label, s, className }: { k: keyof T; label: string; s: { key: keyof T | null; dir: string; toggle: (k: keyof T) => void }; className?: string }) {
  return (
    <TableHead className={cn("whitespace-nowrap", className)}>
      <button type="button" onClick={() => s.toggle(k)} className={cn("inline-flex items-center gap-1 hover:text-foreground", s.key === k && "text-foreground")}>
        {label}<ArrowUpDown className="size-3 opacity-60" />
      </button>
    </TableHead>
  );
}
