import { Save } from "lucide-react";
import { Modal } from "@/components/brand/ui";
import { useMemo, useState } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Edit,
  Filter,
  Plus,
  Search,
  Target,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { FormField } from "@/components/brand/ui";
import { PageHeader, StatusBadge, EmptyState } from "@/components/app/ui-bits";
import { useDemo } from "@/lib/demo/store";
import { useBrandMarketing } from "@/components/brand/useBrandMarketing";
import { type Campaign } from "@/lib/demo/data";
import {
  type MarketingCalendarEvent,
  type CalendarEventType,
  CALENDAR_EVENT_TYPES,
  getCalendarEventColor,
} from "@/lib/demo/brandMarketingData";
import { fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface MarketingCalendarSearchParams {
  query?: string;
  type?: string;
  status?: string;
  view?: "month" | "list";
}

export function BrandMarketingCalendar() {
  const { brandId, isArchived, isValid } = useBrandMarketing();
  const navigate = useNavigate({ from: "/brand/marketing/calendar" });
  const search = useSearch({ from: "/brand/marketing/calendar" });
  const { update, marketingCalendarEvents, marketingPlans, campaigns: allCampaigns, tasks: allTasks, meetings: allMeetings } = useDemo();

  // Handle invalid brand context - show safe empty state
  if (!isValid || !brandId) {
    return (
      <div className="min-w-0">
        <div className="rounded-xl border bg-card p-8 text-center">
          <div className="mx-auto mb-4 size-12 rounded-full bg-muted flex items-center justify-center">
            <AlertCircle className="size-6 text-muted-foreground" />
          </div>
          <h2 className="text-lg font-semibold">No Valid Brand Context</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            This workspace is not linked to a valid brand. Please contact your administrator
            or select a workspace that has a brand association configured.
          </p>
        </div>
      </div>
    );
  }

  const query = search.query || "";
  const type = search.type || "all";
  const status = search.status || "all";
  const view = (search.view as "month" | "list") || "list";

  const events = useMemo(
    () => marketingCalendarEvents.filter((e) => e.brandId === brandId),
    [brandId, marketingCalendarEvents]
  );
  const plans = useMemo(
    () => marketingPlans.filter((p) => p.brandId === brandId),
    [brandId, marketingPlans]
  );
  const campaigns = useMemo(
    () => allCampaigns.filter((c) => c.brandId === brandId),
    [brandId, allCampaigns]
  );
  const tasks = useMemo(
    () => allTasks.filter((t) => t.clientId === brandId || !t.clientId),
    [brandId, allTasks]
  );
  const meetings = useMemo(
    () => allMeetings.filter((m) => m.clientId === brandId || !m.clientId),
    [brandId, allMeetings]
  );

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      const matchesQuery = query.trim().length === 0 ||
        event.title.toLowerCase().includes(query.toLowerCase()) ||
        event.description.toLowerCase().includes(query.toLowerCase());
      const matchesType = type === "all" || event.type === type;
      const matchesStatus = status === "all" || event.status === status;
      return matchesQuery && matchesType && matchesStatus;
    });
  }, [events, query, type, status]);

  const sortedEvents = useMemo(() =>
    [...filteredEvents].sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()),
    [filteredEvents]
  );

  const planMap = new Map(plans.map((p) => [p.id, p.name]));
  const campaignMap = new Map(campaigns.map((c) => [c.id, c.name]));

  const upcomingCount = events.filter((e) => new Date(e.startDate) >= new Date() && e.status !== "Cancelled").length;
  const overdueCount = events.filter((e) => new Date(e.endDate) < new Date() && e.status !== "Completed" && e.status !== "Cancelled").length;

  const updateSearch = (patch: Partial<MarketingCalendarSearchParams>) => {
    void navigate({
      to: `/brand/marketing/calendar`,
      search: (prev) => {
        const next = { ...prev, ...patch };
        Object.keys(next).forEach((key) => {
          if (!next[key as keyof MarketingCalendarSearchParams]) {
            delete next[key as keyof MarketingCalendarSearchParams];
          }
        });
        return next;
      },
      replace: true,
    });
  };

  const clearSearch = () => {
    void navigate({
      to: `/brand/marketing/calendar`,
      search: (prev) => ({ view: prev.view }),
      replace: true,
    });
  };

  const hasActiveFilters = query.trim().length > 0 || type !== "all" || status !== "all";

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<MarketingCalendarEvent | null>(null);
  const [deleteEventId, setDeleteEventId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    type: "Content Publish" as CalendarEventType,
    planId: "",
    campaignId: "",
    taskId: "",
    meetingId: "",
    startDate: new Date().toISOString().split("T")[0]!,
    endDate: new Date().toISOString().split("T")[0]!,
    allDay: true,
    channel: "",
    status: "Scheduled" as MarketingCalendarEvent["status"],
    assignee: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (editingEvent) {
      update("marketingCalendarEvents", (current: MarketingCalendarEvent[]) =>
        current.map((e) =>
          e.id === editingEvent.id
            ? { ...e, ...formData, updatedAt: new Date().toISOString() }
            : e,
        ),
      );
      toast.success("Calendar event updated");
    } else {
      const newEvent: MarketingCalendarEvent = {
        id: `mce${Date.now()}`,
        brandId,
        color: getCalendarEventColor(formData.type),
        ...formData,
        createdBy: "demo-user-1",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      update("marketingCalendarEvents", (current: MarketingCalendarEvent[]) => [...current, newEvent]);
      toast.success("Calendar event created");
    }
    setEditDialogOpen(false);
    setEditingEvent(null);
    setFormData({
      title: "",
      description: "",
      type: "Content Publish",
      taskId: "",
      meetingId: "",
      planId: "",
      campaignId: "",
      startDate: new Date().toISOString().split("T")[0]!,
      endDate: new Date().toISOString().split("T")[0]!,
      allDay: true,
      channel: "",
      status: "Scheduled",
      assignee: "",
    });
  };

  const handleDelete = () => {
    if (!deleteEventId) return;

    update("marketingCalendarEvents", (current: MarketingCalendarEvent[]) =>
      current.filter((e) => e.id !== deleteEventId),
    );
    toast.success("Calendar event deleted");
    setDeleteEventId(null);
  };

  const handleOpenEdit = (event: MarketingCalendarEvent) => {
    setEditingEvent(event);
    setFormData({
      title: event.title,
      description: event.description,
      type: event.type,
      planId: event.planId || "",
      campaignId: event.campaignId || "",
      taskId: event.taskId || "",
      meetingId: event.meetingId || "",
      startDate: event.startDate,
      endDate: event.endDate,
      allDay: event.allDay,
      channel: event.channel || "",
      status: event.status,
      assignee: event.assignee || "",
    });
    setEditDialogOpen(true);
  };

  const handleNewEvent = () => {
    setEditingEvent(null);
    setFormData({
      title: "",
      description: "",
      type: "Content Publish",
      planId: "",
      campaignId: "",
      taskId: "",
      meetingId: "",
      startDate: new Date().toISOString().split("T")[0]!,
      endDate: new Date().toISOString().split("T")[0]!,
      allDay: true,
      channel: "",
      status: "Scheduled",
      assignee: "",
    });
    setEditDialogOpen(true);
  };

  const getPlanName = (id: string) => id ? planMap.get(id) || "Unknown Plan" : "";
  const getCampaignName = (id: string) => id ? campaignMap.get(id) || "Unknown Campaign" : "";

  return (
    <div className="min-w-0">
      <PageHeader
        title="Marketing Calendar"
        description="Schedule and manage marketing activities, campaign launches, content publishing, and milestones."
        actions={
          !isArchived && (
            <Button size="sm" onClick={handleNewEvent}>
              <Plus className="size-3.5 mr-1" />
              Add Event
            </Button>
          )
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-4">
        <Kpi
          label="Total Events"
          value={String(events.length)}
          icon={Calendar}
          iconClassName="text-blue-500"
        />
        <Kpi
          label="Upcoming"
          value={String(upcomingCount)}
          icon={CalendarDays}
          iconClassName="text-green-500"
          hint="Scheduled"
        />
        <Kpi
          label="Overdue"
          value={String(overdueCount)}
          icon={Calendar}
          iconClassName="text-red-500"
          tag={overdueCount > 0 ? "Attention" : "Clear"}
        />
        <Kpi
          label="This Month"
          value={String(
            events.filter((e) => {
              const eventDate = new Date(e.startDate);
              const now = new Date();
              return eventDate.getMonth() === now.getMonth() && eventDate.getFullYear() === now.getFullYear();
            }).length
          )}
          icon={CalendarDays}
          iconClassName="text-purple-500"
        />
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="ds-section-title font-semibold">Events ({sortedEvents.length})</h2>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearSearch}>
              <Filter className="size-3.5 mr-1" />
              Clear filters
            </Button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={query}
            onChange={(e) => updateSearch({ query: e.target.value })}
            placeholder="Search events..."
            className="w-64"
          />
          <select
            value={type}
            onChange={(e) => updateSearch({ type: e.target.value })}
            className="h-9 rounded-md border bg-card px-2 text-sm w-40"
          >
            <option value="all">All Types</option>
            {CALENDAR_EVENT_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <select
            value={status}
            onChange={(e) => updateSearch({ status: e.target.value })}
            className="h-9 rounded-md border bg-card px-2 text-sm"
          >
            <option value="all">All Statuses</option>
            <option value="Scheduled">Scheduled</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
          <div className="inline-flex rounded-md border bg-muted/50 p-0.5">
            <Button
              type="button"
              size="sm"
              variant={view === "list" ? "secondary" : "ghost"}
              onClick={() => { updateSearch({ view: "list" }); }}
              className="min-h-9 gap-1.5 px-2.5"
            >
              <Calendar className="size-3.5" />
              List
            </Button>
            <Button
              type="button"
              size="sm"
              variant={view === "month" ? "secondary" : "ghost"}
              onClick={() => { updateSearch({ view: "month" }); }}
              className="min-h-9 gap-1.5 px-2.5"
            >
              <CalendarDays className="size-3.5" />
              Month
            </Button>
          </div>
        </div>
      </div>

      {sortedEvents.length === 0 ? (
        <Card>
          <CardContent className="pt-0">
            <EmptyState
              title={marketingCalendarEvents.filter((e) => e.brandId === brandId).length === 0 ? "No calendar events yet" : "No events match filters"}
              hint={marketingCalendarEvents.filter((e) => e.brandId === brandId).length === 0 ? "Schedule campaign launches, content publishing, milestones, and reviews." : "Try adjusting your search or filters."}
              action={
                marketingCalendarEvents.filter((e) => e.brandId === brandId).length === 0 ? (
                  <Button size="sm" onClick={handleNewEvent}>
                    <Plus className="size-3.5 mr-1" />
                    Add Event
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" onClick={clearSearch}>
                    Clear filters
                  </Button>
                )
              }
            />
          </CardContent>
        </Card>
      ) : view === "list" ? (
        <Card>
          <CardContent className="pt-0">
            <div className="space-y-3">
              {sortedEvents.map((event) => {
                const planName = event.planId ? planMap.get(event.planId) : null;
                const campaignName = event.campaignId ? campaignMap.get(event.campaignId) : null;

                return (
                  <Link
                    key={event.id}
                    to="/brand/marketing/calendar" search={{ record: event.id }}
                    className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/30 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={cn("flex size-10 items-center justify-center rounded-lg", getCalendarEventColor(event.type))}>
                        <Calendar className="size-5 text-primary" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium truncate">{event.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {fmtDate(event.startDate)}{event.startDate !== event.endDate ? ` – ${fmtDate(event.endDate)}` : ""} · {event.type}{event.channel ? ` · ${event.channel}` : ""}
                          {planName && ` · Plan: ${planName}`}
                          {campaignName && ` · Campaign: ${campaignName}`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <Badge variant="secondary" className="text-xs">{event.status}</Badge>
                      <ArrowRight className="size-4 text-muted-foreground" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Monthly View</CardTitle>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" className="size-8" onClick={() => {}}>
                  <ChevronLeft className="size-4" />
                </Button>
                <span className="font-medium">January 2026</span>
                <Button variant="ghost" size="icon" className="size-8" onClick={() => {}}>
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid grid-cols-7 gap-1 mb-2">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                <div key={day} className="text-center text-xs font-medium text-muted-foreground py-2">{day}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {/* Month view would be implemented here */}
              <div className="col-span-7 flex items-center justify-center h-96 text-muted-foreground">
                Monthly calendar view - implementation pending
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingEvent ? "Edit Calendar Event" : "Add Calendar Event"}</DialogTitle>
            <DialogDescription>
              Schedule campaign launches, content publishing, milestones, reviews, and meetings.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-5 pt-4">
            <FormField label="Event Title">
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g., Q1 Campaign Launch"
                required
                disabled={isArchived}
              />
            </FormField>

            <FormField label="Description">
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Launch Q1 sustainable fashion campaign across all channels"
                className="min-h-[80px]"
                disabled={isArchived}
              />
            </FormField>

            <div className="grid gap-4 md:grid-cols-2">
              <FormField label="Event Type">
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as CalendarEventType })}
                  className="h-9 rounded-md border bg-card px-2 text-sm w-full"
                  required
                  disabled={isArchived}
                >
                  {CALENDAR_EVENT_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </FormField>
              <FormField label="Status">
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  className="h-9 rounded-md border bg-card px-2 text-sm w-full"
                  required
                  disabled={isArchived}
                >
                  <option value="Scheduled">Scheduled</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </FormField>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <FormField label="Start Date">
                <Input
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  required
                  disabled={isArchived}
                />
              </FormField>
              <FormField label="End Date">
                <Input
                  type="date"
                  value={formData.endDate}
                  onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  required
                  disabled={isArchived}
                />
              </FormField>
            </div>

            <FormField label="All Day">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.allDay}
                  onChange={(e) => setFormData({ ...formData, allDay: e.target.checked })}
                  className="size-4 shrink-0"
                  disabled={isArchived}
                />
                <Label className="cursor-pointer">All day event</Label>
              </div>
            </FormField>

            <div className="grid gap-4 md:grid-cols-2">
              <FormField label="Marketing Plan (optional)">
                <select
                  value={formData.planId}
                  onChange={(e) => setFormData({ ...formData, planId: e.target.value })}
                  className="h-9 rounded-md border bg-card px-2 text-sm w-full"
                  disabled={isArchived}
                >
                  <option value="">No Plan</option>
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </FormField>
              <FormField label="Campaign (optional)">
                <select
                  value={formData.campaignId}
                  onChange={(e) => setFormData({ ...formData, campaignId: e.target.value })}
                  className="h-9 rounded-md border bg-card px-2 text-sm w-full"
                  disabled={isArchived}
                >
                  <option value="">No Campaign</option>
                  {campaigns.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </FormField>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <FormField label="Linked Task (optional)">
                <select
                  value={formData.taskId}
                  onChange={(e) => setFormData({ ...formData, taskId: e.target.value })}
                  className="h-9 rounded-md border bg-card px-2 text-sm w-full"
                  disabled={isArchived}
                >
                  <option value="">No Task</option>
                  {tasks.map((t) => (
                    <option key={t.id} value={t.id}>{t.title}</option>
                  ))}
                </select>
              </FormField>
              <FormField label="Linked Meeting (optional)">
                <select
                  value={formData.meetingId}
                  onChange={(e) => setFormData({ ...formData, meetingId: e.target.value })}
                  className="h-9 rounded-md border bg-card px-2 text-sm w-full"
                  disabled={isArchived}
                >
                  <option value="">No Meeting</option>
                  {meetings.map((m) => (
                    <option key={m.id} value={m.id}>{m.title}</option>
                  ))}
                </select>
              </FormField>
            </div>

            <FormField label="Channel (optional)">
              <Input
                value={formData.channel}
                onChange={(e) => setFormData({ ...formData, channel: e.target.value })}
                placeholder="e.g., Content, Social Media, Paid Ads"
                disabled={isArchived}
              />
            </FormField>

            <FormField label="Assignee (optional)">
              <Input
                value={formData.assignee}
                onChange={(e) => setFormData({ ...formData, assignee: e.target.value })}
                placeholder="e.g., demo-user-1"
                disabled={isArchived}
              />
            </FormField>

            <div className="flex justify-end gap-3 border-t pt-4">
              <Button type="button" variant="outline" onClick={() => { setEditDialogOpen(false); setEditingEvent(null); }}>
                Cancel
              </Button>
              <Button type="submit" disabled={isArchived}>
                <Save className="size-3.5 mr-1" />
                {editingEvent ? "Update Event" : "Add Event"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Modal open={!!deleteEventId} onOpenChange={() => setDeleteEventId(null)} title="Delete Calendar Event?" description="This action cannot be undone.">
        <Button variant="destructive" onClick={handleDelete} disabled={isArchived}>
          Delete Permanently
        </Button>
      </Modal>
    </div>
  );
}

function Kpi({ label, value, hint, icon: Icon, iconClassName, tag }: {
  label: string;
  value: string;
  hint?: string;
  icon?: React.ComponentType<{ className?: string }>;
  iconClassName?: string;
  tag?: string;
}) {
  return (
    <div className="min-w-0 rounded-lg border bg-card p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {Icon && <Icon className={cn("size-4 shrink-0", iconClassName)} />}
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
        </div>
        {tag && <Badge variant="secondary" className="text-[10px]">{tag}</Badge>}
      </div>
      <p className="mt-2 text-xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}