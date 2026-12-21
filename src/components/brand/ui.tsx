import { Link } from "@tanstack/react-router";
import { cloneElement, isValidElement, useEffect, useId, useRef, useState, type ReactElement, type ReactNode } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Download,
  Info,
  Search,
  ArrowUpDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { StatusBadge, EmptyState } from "@/components/app/ui-bits";
import { can, type Permission } from "@/lib/brand/model";
import { useBrand } from "./useBrand";
import { cn } from "@/lib/utils";
export function BrandGuard({
  permission,
  children,
}: {
  permission: Permission;
  children: ReactNode;
}) {
  const b = useBrand();
  if (!can(b.role, permission))
    return (
      <EmptyState
        title="Access restricted"
        hint={`The ${b.role} preview does not include this area. Ask a brand owner for access.`}
      />
    );
  return <>{children}</>;
}
export function Heading({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex min-w-0 flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-xs font-medium text-muted-foreground">{eyebrow}</p>}
        <h1 className="ds-page-title break-words font-semibold">{title}</h1>
        <p className="mt-1.5 max-w-2xl break-words text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-2">{actions}</div>
    </div>
  );
}
export function Metric({
  label,
  value,
  previous,
  change,
  definition,
  inverse = false,
  to,
  details,
  className,
}: {
  to?: string;
  details?: ReactNode;
  className?: string;
  label: string;
  value: string;
  previous: string;
  change: number;
  definition: string;
  inverse?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const good = inverse ? change < 0 : change >= 0;
  return (
    <div className={cn("brand-metric relative min-w-0 rounded-lg border bg-card p-5", (to || details) && "transition-colors hover:border-primary/50 hover:bg-accent/40 focus-within:ring-2 focus-within:ring-ring", className)}>
      {to && <Link to={to} aria-label={`Open ${label}`} className="absolute inset-0 z-0 rounded-lg outline-none" />}
      {!to && details && <Button variant="ghost" aria-label={`Open ${label}`} className="absolute inset-0 z-0 h-full w-full rounded-lg hover:bg-transparent" onClick={() => setOpen(true)} />}
      <div className="pointer-events-none relative flex items-center justify-between gap-2 [&_button]:pointer-events-auto">
        <span className="dashboard-metric-label text-[13px] font-medium text-muted-foreground">{label}</span>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="size-5 text-muted-foreground"
              aria-label={`${label} definition`}
            >
              <Info className="size-3" />
            </Button>
          </TooltipTrigger>
          <TooltipContent className="max-w-64">{definition}</TooltipContent>
        </Tooltip>
      </div>
      <p className="dashboard-metric-value ds-kpi-value pointer-events-none mt-2 font-semibold tabular-nums">{value}</p>
      <div className="pointer-events-none mt-3 flex items-end justify-between gap-2">
        <div>
          <span
            className={cn(
              "inline-flex items-center text-xs font-medium",
              good ? "text-success" : "text-destructive",
            )}
          >
            {change >= 0 ? (
              <ArrowUpRight className="size-3.5" />
            ) : (
              <ArrowDownRight className="size-3.5" />
            )}
            {Math.abs(change).toFixed(1)}%
          </span>
          <p className="mt-1 text-xs text-muted-foreground">
            vs {previous} · sample previous period
          </p>
        </div>
        <svg
          className={cn("h-8 w-20 shrink-0", good ? "text-success" : "text-destructive")}
          viewBox="0 0 80 30"
          aria-hidden="true"
        >
          <polyline
            points={
              good
                ? "0,26 10,20 20,24 30,16 40,20 50,9 60,13 70,5 80,2"
                : "0,5 10,10 20,7 30,16 40,12 50,20 60,17 70,25 80,28"
            }
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          />
        </svg>
      </div>
      {details && <Modal open={open} onOpenChange={setOpen} title={label} description={definition}>
        <p className="text-2xl font-semibold tabular-nums">{value}</p>
        {details}
      </Modal>}
    </div>
  );
}
export function Block({
  title,
  subtitle,
  action,
  children,
  className,
  details,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  details?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <section className={cn("min-w-0 rounded-lg border bg-card", className)}>
      <div className="flex items-center justify-between gap-3 border-b px-5 py-4">
        <div>
          <h2 className="ds-card-title font-semibold">{title}</h2>
          {subtitle && <p className="mt-1 text-[13px] text-muted-foreground">{subtitle}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {action}
          {details && <Button variant="ghost" size="sm" aria-label={`Open ${title}`} onClick={() => setOpen(true)}>Details<ChevronRight className="size-3" /></Button>}
        </div>
      </div>
      <div className="p-5">{children}</div>
      {details && <Modal open={open} onOpenChange={setOpen} title={title} description={subtitle ?? "Current workspace · sample data"}>{details}</Modal>}
    </section>
  );
}
export function FormField({ label, children, error, required }: { label: string; children: ReactNode; error?: string; required?: boolean }) {
  const generatedId = useId();
  const childProps = isValidElement(children) ? children.props as { id?: string; className?: string; "aria-describedby"?: string } : undefined;
  const controlId = childProps?.id ?? generatedId;
  const errorId = `${controlId}-error`;
  const isGroup = isValidElement(children) && children.type === "div";
  const isNativeSelect = isValidElement(children) && children.type === NativeSelect;
  const describedBy = [childProps?.["aria-describedby"], error ? errorId : undefined].filter(Boolean).join(" ") || undefined;
  const control = isValidElement(children)
    ? cloneElement(children as ReactElement<Record<string, unknown>>, {
        id: childProps?.id ?? controlId,
        ...(required ? { required: true, "aria-required": true } : {}),
        ...(isGroup ? { role: "group", "aria-labelledby": `${generatedId}-label` } : {}),
        ...(error ? (isNativeSelect ? { invalid: true, describedBy } : { "aria-invalid": true, "aria-describedby": describedBy }) : {}),
        ...(isGroup && error ? { className: cn("rounded-md border border-destructive/50 p-2 focus-within:ring-2 focus-within:ring-destructive/30", childProps?.className) } : {}),
      })
    : children;
  return (
    <div className="grid gap-2 ds-form-label text-[length:var(--ds-form-label)] font-medium">
      <label id={`${generatedId}-label`} htmlFor={isGroup ? undefined : controlId}>{label}</label>
      {control}
      {error && <p id={errorId} className="text-xs font-normal text-destructive">{error}</p>}
    </div>
  );
}
export function NativeSelect({
  value,
  onChange,
  options,
  label,
  className,
  id,
  describedBy,
  invalid,
}: {
  value: string;
  onChange: (v: string) => void;
  options: readonly string[];
  label: string;
  className?: string;
  id?: string;
  describedBy?: string;
  invalid?: boolean;
}) {
  return (
    <select
      id={id}
      aria-label={label}
      aria-describedby={describedBy}
      aria-invalid={invalid}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        "min-h-11 min-w-0 rounded-md border border-input bg-card px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 md:min-h-10 md:text-sm",
        className,
      )}
    >
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}
export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="brand-scope max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description ?? "Brand OS · demo workspace"}</DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
export function exportCsv(name: string, rows: Record<string, unknown>[]) {
  const keys = Object.keys(rows[0] ?? {});
  const quote = (v: unknown) => `"${String(v ?? "").replaceAll('"', '""')}"`;
  const csv = [
    keys.map(quote).join(","),
    ...rows.map((r) => keys.map((k) => quote(r[k])).join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name + ".csv";
  a.click();
  URL.revokeObjectURL(url);
}
export function Export({ name, rows }: { name: string; rows: Record<string, unknown>[] }) {
  return (
    <Button variant="outline" size="sm" onClick={() => exportCsv(name, rows)}>
      <Download />
      Export CSV
    </Button>
  );
}
export interface Column<T> {
  key: string;
  label: string;
  value: (row: T) => string | number;
  render?: (row: T) => ReactNode;
}
export function DataTable<T extends { id: string }>({
  rows,
  columns,
  onOpen,
  statuses,
  statusFilter,
  onStatusChange,
  empty = "No matching records",
}: {
  rows: T[];
  columns: Column<T>[];
  onOpen?: (row: T) => void;
  statuses?: string[];
  statusFilter?: string;
  onStatusChange?: (status: string) => void;
  empty?: string;
}) {
  const [q, setQ] = useState(""),
    [filter, setFilter] = useState("All statuses"),
    [sort, setSort] = useState(""),
    [direction, setDirection] = useState(1),
    [page, setPage] = useState(0);
  const [selected, setSelected] = useState<T | null>(null);
  const tableViewport = useRef<HTMLDivElement>(null);
  const [hasTableOverflow, setHasTableOverflow] = useState(false);
  const tableHintId = useId();
  useEffect(() => {
    const element = tableViewport.current;
    if (!element) return;
    const measure = () => setHasTableOverflow(element.scrollWidth > element.clientWidth + 1);
    measure();
    const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(measure);
    observer?.observe(element);
    if (element.firstElementChild) observer?.observe(element.firstElementChild);
    window.addEventListener("resize", measure);
    return () => { observer?.disconnect(); window.removeEventListener("resize", measure); };
  }, [columns.length, rows.length, q, page]);
  const openRecord = (row: T) => onOpen ? onOpen(row) : setSelected(row);
  const activeFilter = statusFilter ?? filter;
  const filtered = rows.filter(
    (r) =>
      columns.some((c) => String(c.value(r)).toLowerCase().includes(q.toLowerCase())) &&
      (activeFilter === "All statuses" || activeFilter === "Outstanding" || activeFilter === "Active" || columns.find((c) => c.key === "status")?.value(r) === activeFilter),
  );
  const sorted = [...filtered].sort((a, b) => {
    const c = columns.find((c) => c.key === sort);
    if (!c) return 0;
    const av = c.value(a),
      bv = c.value(b);
    return (
      (typeof av === "number" && typeof bv === "number"
        ? av - bv
        : String(av).localeCompare(String(bv))) * direction
    );
  });
  const total = Math.max(1, Math.ceil(sorted.length / 6)),
    current = Math.min(page, total - 1);
  return (
    <div className="min-w-0 overflow-hidden rounded-lg border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b p-3">
        <div className="relative w-full sm:w-64">
          <Search className="absolute top-2.5 left-3 size-3.5 text-muted-foreground" />
          <Input
            aria-label="Search records"
            placeholder="Search records…"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(0);
            }}
            className="pl-9"
          />
        </div>
        {statuses && (
          <NativeSelect
            label="Filter status"
            value={activeFilter}
            options={["All statuses", ...statuses]}
            onChange={(v) => {
              setFilter(v);
              onStatusChange?.(v);
              setPage(0);
            }}
          />
        )}
      </div>
      {sorted.length ? (
        <>
          {hasTableOverflow && <p id={tableHintId} className="flex items-center gap-2 border-b px-3 py-2 text-xs text-muted-foreground"><span aria-hidden="true" className="text-sm">↔</span> Scroll horizontally to see all columns.</p>}
          <div ref={tableViewport} className="max-w-full overflow-x-auto overscroll-x-contain" role="region" aria-label="Scrollable records table" aria-describedby={hasTableOverflow ? tableHintId : undefined} tabIndex={hasTableOverflow ? 0 : undefined}>
          <table className="w-full min-w-max text-left text-[13px]">
            <thead>
              <tr className="border-b bg-muted/40">
                {columns.map((c) => (
                  <th key={c.key} className="px-4 py-2.5 font-medium text-muted-foreground">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="-ml-2"
                      onClick={() => {
                        setSort(c.key);
                        setDirection(sort === c.key ? -direction : 1);
                      }}
                    >
                      {c.label}
                      <ArrowUpDown className="size-3" />
                    </Button>
                  </th>
                ))}
                {(
                  <th className="px-4 py-2">
                    <span className="sr-only">Open</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {sorted.slice(current * 6, current * 6 + 6).map((r) => (
                <tr key={r.id} className="border-b last:border-0 hover:bg-muted/40">
                  {columns.map((c, index) => (
                    <td key={c.key} className="whitespace-nowrap px-4 py-3.5">
                      {index === 0 ? <Button variant="link" className="h-auto justify-start p-0 text-left text-[13px]" onClick={() => openRecord(r)}>{c.render ? c.render(r) : c.value(r)}</Button> : c.render ? c.render(r) : c.value(r)}
                    </td>
                  ))}
                  {(
                    <td className="px-4">
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Open ${columns[0]?.value(r) ?? "record"}`}
                        onClick={() => openRecord(r)}
                      >
                        <ChevronRight />
                      </Button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </>
      ) : (
        <div className="p-6">
          <EmptyState title={empty} hint="Try changing your search or filters." />
        </div>
      )}
      <div className="flex items-center justify-between border-t px-4 py-3 text-[13px] text-muted-foreground">
        <span>
          {filtered.length} records · Page {current + 1} of {total}
        </span>
        <div className="flex gap-1">
          <Button
            variant="outline"
            size="icon"
            className="size-9"
            aria-label="Previous page"
            disabled={current === 0}
            onClick={() => setPage(current - 1)}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="size-9"
            aria-label="Next page"
            disabled={current >= total - 1}
            onClick={() => setPage(current + 1)}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
      {!onOpen && <Modal open={!!selected} onOpenChange={(open) => { if (!open) setSelected(null); }} title={selected ? String(columns[0]?.value(selected) ?? "Record details") : "Record details"}>
        {selected && <dl className="grid gap-4 sm:grid-cols-2">{columns.map((column) => <div key={column.key} className="min-w-0"><dt className="text-xs text-muted-foreground">{column.label}</dt><dd className="mt-1 break-words text-sm">{column.render ? column.render(selected) : column.value(selected)}</dd></div>)}</dl>}
      </Modal>}
    </div>
  );
}
export { StatusBadge, EmptyState };
