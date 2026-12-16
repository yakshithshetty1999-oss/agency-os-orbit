// Approval queue — unified presentation layer for all approval sources.

import { useMemo } from "react";
import {
  Search,
  Filter,
  X,
  FileText,
  ClipboardList,
  BarChart2,
  AlertTriangle,
  CheckCircle,
  Users,
  XCircle,
  RotateCcw,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { fmtDate } from "@/lib/format";
import { EmptyState } from "@/components/app/ui-bits";
import { StatusBadge } from "@/components/app/ui-bits";
import {
  isOverdue,
  isPendingApproval,
  type NormalizedApproval,
  type ApprovalSourceType,
} from "@/lib/approvals/model";

interface ApprovalQueueProps {
  approvals: NormalizedApproval[];
  searchQuery: string;
  onSearchChange: (query: string) => void;
  filterStatus: string | undefined;
  onFilterStatus: (status: string | undefined) => void;
  filterSource: ApprovalSourceType | undefined;
  onFilterSource: (source: ApprovalSourceType | undefined) => void;
  filterClient: string | undefined;
  onFilterClient: (client: string | undefined) => void;
  clientName?: (clientId: string) => string;
  onApprovalClick: (approval: NormalizedApproval) => void;
}

const SOURCE_OPTIONS: { value: ApprovalSourceType; label: string; icon: React.ReactNode }[] = [
  { value: "task", label: "Tasks", icon: <ClipboardList className="size-3.5" /> },
  { value: "marketing_insight", label: "Insights", icon: <BarChart2 className="size-3.5" /> },
  { value: "marketing_report", label: "Reports", icon: <FileText className="size-3.5" /> },
  { value: "client_demo", label: "Demo", icon: <Users className="size-3.5" /> },
];

const STATUS_OPTIONS = [
  "Pending",
  "Submitted",
  "Approved",
  "Rejected",
  "Changes requested",
  "Revision Required",
  "Draft",
] as const;

export function ApprovalQueue({
  approvals,
  searchQuery,
  onSearchChange,
  filterStatus,
  onFilterStatus,
  filterSource,
  onFilterSource,
  filterClient,
  onFilterClient,
  clientName = (clientId) => clientId,
  onApprovalClick,
}: ApprovalQueueProps) {
  const clients = useMemo(() => {
    const set = new Set<string>();
    approvals.forEach((a) => {
      if (a.clientId) set.add(a.clientId);
    });
    return Array.from(set);
  }, [approvals]);

  const filteredApprovals = useMemo(() => {
    return approvals.filter((a) => {
      const matchesSearch =
        a.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.type.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (a.clientId && a.clientId.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesStatus =
        !filterStatus ||
        (filterStatus === "Pending" ? isPendingApproval(a.status) : a.status === filterStatus);
      const matchesSource = !filterSource || a.sourceType === filterSource;
      const matchesClient = !filterClient || a.clientId === filterClient;
      return matchesSearch && matchesStatus && matchesSource && matchesClient;
    });
  }, [approvals, searchQuery, filterStatus, filterSource, filterClient]);

  const hasActiveFilters = searchQuery || filterStatus || filterSource || filterClient;

  return (
    <div className="flex flex-col h-full">
      {/* Search and filters */}
      <div className="border-b p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Search approvals…"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-8"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Select
            value={filterSource ?? "all"}
            onValueChange={(v) =>
              onFilterSource(v === "all" ? undefined : (v as ApprovalSourceType))
            }
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="All sources" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All sources</SelectItem>
              {SOURCE_OPTIONS.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  <span className="flex items-center gap-2">
                    {s.icon} {s.label}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={filterStatus ?? "all"}
            onValueChange={(v) => onFilterStatus(v === "all" ? undefined : v)}
          >
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {STATUS_OPTIONS.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {clients.length > 0 && (
            <Select
              value={filterClient ?? "all"}
              onValueChange={(v) => onFilterClient(v === "all" ? undefined : v)}
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="All clients" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All clients</SelectItem>
                {clients.map((c) => (
                  <SelectItem key={c} value={c}>
                  {clientName(c)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                onSearchChange("");
                onFilterStatus(undefined);
                onFilterSource(undefined);
                onFilterClient(undefined);
              }}
              className="gap-1"
            >
              <X className="size-3.5" />
              Clear
            </Button>
          )}
        </div>
      </div>

      {/* Queue list */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {filteredApprovals.length === 0 ? (
          <EmptyState
            title={hasActiveFilters ? "No approvals match" : "No approvals found"}
            hint={
              hasActiveFilters
                ? "Try adjusting your search or filters"
                : "Approval requests will appear here"
            }
          />
        ) : (
          filteredApprovals.map((approval) => (
            <ApprovalQueueItem
              key={approval.id}
              approval={approval}
              clientName={clientName}
              onClick={() => onApprovalClick(approval)}
            />
          ))
        )}
      </div>
    </div>
  );
}

function ApprovalQueueItem({
  approval,
  clientName,
  onClick,
}: {
  approval: NormalizedApproval;
  clientName: (clientId: string) => string;
  onClick: () => void;
}) {
  const sourceConfig = getSourceConfig(approval.sourceType);
  const isPending = isPendingApproval(approval.status);
  const isOverdueCheck = isOverdue(approval.deadline, approval.status);

  return (
    <button
      onClick={onClick}
      className={cn(
        "flex w-full items-start gap-3 p-4 text-left rounded-lg border bg-card hover:bg-secondary/50 transition-colors",
        approval.isDemo && "border-dashed border-warning/50",
      )}
    >
      <div
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-lg",
          sourceConfig.bg,
        )}
      >
        {sourceConfig.icon}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start gap-2">
          <span className="font-medium truncate">{approval.title}</span>
          <Badge variant="outline" className="font-normal gap-1">
            {sourceConfig.icon} {sourceConfig.label}
          </Badge>
          <StatusBadge status={approval.status} />
          {approval.isDemo && (
            <Badge variant="secondary" className="text-[10px]">
              DEMO
            </Badge>
          )}
        </div>

        <p className="mt-1.5 text-sm text-muted-foreground line-clamp-2">{approval.description}</p>

        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          {approval.clientId && (
            <span className="flex items-center gap-1">
              <AlertTriangle className="size-3" />
              Client: {clientName(approval.clientId)}
            </span>
          )}
          {approval.projectId && (
            <span className="flex items-center gap-1">
              <FileText className="size-3" />
              Project: {approval.projectId.slice(0, 8)}
            </span>
          )}
          {approval.requestedBy && (
            <span className="flex items-center gap-1">
              <CheckCircle className="size-3" />
              By: {approval.requestedBy}
            </span>
          )}
          {approval.deadline && (
            <span
              className={cn(
                "flex items-center gap-1",
                isOverdueCheck && "text-destructive font-medium",
              )}
            >
              <Clock className="size-3" />
              Deadline: {fmtDate(approval.deadline)}
              {isOverdueCheck && " (OVERDUE)"}
            </span>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center">
        <XCircle className={cn("size-5", isPending ? "text-muted-foreground" : "text-success")} />
      </div>
    </button>
  );
}

function getSourceConfig(type: ApprovalSourceType) {
  switch (type) {
    case "task":
      return {
        label: "Task",
        icon: <ClipboardList className="size-4" />,
        bg: "bg-primary/10 text-primary",
      };
    case "marketing_insight":
      return {
        label: "Insight",
        icon: <BarChart2 className="size-4" />,
        bg: "bg-info/10 text-info",
      };
    case "marketing_report":
      return {
        label: "Report",
        icon: <FileText className="size-4" />,
        bg: "bg-purple/10 text-purple",
      };
    case "client_demo":
      return {
        label: "Client (Demo)",
        icon: <AlertTriangle className="size-4" />,
        bg: "bg-warning/10 text-warning",
      };
    default:
      return {
        label: type,
        icon: <FileText className="size-4" />,
        bg: "bg-muted text-muted-foreground",
      };
  }
}
