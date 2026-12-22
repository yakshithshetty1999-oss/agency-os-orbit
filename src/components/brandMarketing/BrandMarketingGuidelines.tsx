import { Heart } from "lucide-react";
import { Modal } from "@/components/brand/ui";
import { useMemo, useState } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Calendar,
  CalendarDays,
  CheckCircle2,
  Edit,
  Filter,
  Globe,
  Lightbulb,
  Plus,
  Save,
  Search,
  Target,
  Trash2,
  Type,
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
import {
  type BrandGuideline,
} from "@/lib/demo/brandMarketingData";
import { fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export function BrandMarketingGuidelines() {
  const { brandId, isArchived, isValid } = useBrandMarketing();
  const navigate = useNavigate({ from: "/brand/marketing/guidelines" });
  const search = useSearch({ from: "/brand/marketing/guidelines" });
  const { update, brandGuidelines } = useDemo();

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

  const guidelines = useMemo(
    () => brandGuidelines.filter((g) => g.brandId === brandId),
    [brandId, brandGuidelines]
  );

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingGuideline, setEditingGuideline] = useState<BrandGuideline | null>(null);
  const [deleteGuidelineId, setDeleteGuidelineId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    title: "",
    category: "Visual" as BrandGuideline["category"],
    content: "",
    isRequired: true,
    order: 0,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (editingGuideline) {
      update("brandGuidelines", (current) =>
        current.map((g) =>
          g.id === editingGuideline.id
            ? { ...g, ...formData, updatedAt: new Date().toISOString() }
            : g,
        ),
      );
      toast.success("Brand guideline updated");
    } else {
      const newGuideline = {
        id: `bg${Date.now()}`,
        brandId,
        ...formData,
        createdBy: "demo-user-1",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      update("brandGuidelines", (current) => [...current, newGuideline]);
      toast.success("Brand guideline added");
    }
    setEditDialogOpen(false);
    setEditingGuideline(null);
    setFormData({
      title: "",
      category: "Visual",
      content: "",
      isRequired: true,
      order: 0,
    });
  };

  const handleDelete = () => {
    if (!deleteGuidelineId) return;

    update("brandGuidelines", (current) =>
      current.filter((g) => g.id !== deleteGuidelineId),
    );
    toast.success("Brand guideline deleted");
    setDeleteGuidelineId(null);
  };

  const handleOpenEdit = (guideline: BrandGuideline) => {
    setEditingGuideline(guideline);
    setFormData({
      title: guideline.title,
      category: guideline.category,
      content: guideline.content,
      isRequired: guideline.isRequired,
      order: guideline.order,
    });
    setEditDialogOpen(true);
  };

  const handleNewGuideline = () => {
    setEditingGuideline(null);
    const sortedGuidelines = [...guidelines].sort((a, b) => a.order - b.order);
    const nextOrder = sortedGuidelines.length > 0 ? sortedGuidelines[sortedGuidelines.length - 1]!.order + 1 : 1;
    setFormData({
      title: "",
      category: "Visual",
      content: "",
      isRequired: true,
      order: nextOrder,
    });
    setEditDialogOpen(true);
  };

  const sortedGuidelines = useMemo(() =>
    [...guidelines].sort((a, b) => a.order - b.order),
    [guidelines]
  );

  const categoryColors = {
    Visual: "bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400",
    Messaging: "bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400",
    Content: "bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400",
    Channel: "bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400",
    Other: "bg-gray-100 dark:bg-gray-900/30 text-gray-600 dark:text-gray-400",
  } as const;

  const categoryIcons = {
    Visual: <Globe className="size-5" />,
    Messaging: <Heart className="size-5" />,
    Content: <Lightbulb className="size-5" />,
    Channel: <Calendar className="size-5" />,
    Other: <BookOpen className="size-5" />,
  } as const;

  return (
    <div className="min-w-0">
      <PageHeader
        title="Brand Guidelines"
        description="Manage brand guidelines for visual identity, messaging, content, and channel usage."
        actions={
          <Button size="sm" onClick={handleNewGuideline}>
            <Plus className="size-3.5 mr-1" />
            Add Guideline
          </Button>
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-4">
        <Kpi
          label="Total Guidelines"
          value={String(guidelines.length)}
          icon={BookOpen}
          iconClassName="text-blue-500"
        />
        <Kpi
          label="Required"
          value={String(guidelines.filter((g) => g.isRequired).length)}
          icon={BookOpen}
          iconClassName="text-red-500"
          hint="Mandatory"
        />
        <Kpi
          label="Categories"
          value={String(new Set(guidelines.map((g) => g.category)).size)}
          icon={BookOpen}
          iconClassName="text-purple-500"
          hint={`${["Visual", "Messaging", "Content", "Channel", "Other"].length} categories`}
        />
      </div>

      {guidelines.length === 0 ? (
        <Card>
          <CardContent className="pt-0">
            <EmptyState
              title="No brand guidelines yet"
              hint="Add guidelines for visual identity, messaging, content, and channel usage to maintain brand consistency."
              action={
                <Button size="sm" onClick={handleNewGuideline}>
                  <Plus className="size-3.5 mr-1" />
                  Add First Guideline
                </Button>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {guidelines
            .sort((a, b) => a.order - b.order)
            .map((guideline) => (
              <Card key={guideline.id} className="hover:border-primary/40 transition-colors">
                <CardContent className="pt-0 p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1">
                      <div className={cn(
                        "flex size-10 items-center justify-center rounded-lg",
                        categoryColors[guideline.category],
                      )}>
                        {categoryIcons[guideline.category]}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold truncate">{guideline.title}</h3>
                          <Badge
                            variant="secondary"
                            className={cn("text-xs", categoryColors[guideline.category])}
                          >
                            {guideline.category}
                          </Badge>
                          {guideline.isRequired && <Badge variant="destructive" className="text-[10px]">Required</Badge>}
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground line-clamp-3">{guideline.content}</p>
                        <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                          <span>Order: {guideline.order}</span>
                          <span>Updated: {fmtDate(guideline.updatedAt)}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button variant="ghost" size="icon" className="size-8" onClick={() => handleOpenEdit(guideline)}>
                        <Edit className="size-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="size-8" onClick={() => setDeleteGuidelineId(guideline.id)}>
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
        </div>
      )}

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingGuideline ? "Edit Brand Guideline" : "Add Brand Guideline"}</DialogTitle>
            <DialogDescription>
              Define guidelines for visual identity, messaging, content, and channel usage to maintain brand consistency.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-5 pt-4">
            <FormField label="Title">
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g., Logo Usage, Color Palette, Social Media Voice"
                required
              />
            </FormField>

            <FormField label="Category">
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                className="h-9 rounded-md border bg-card px-2 text-sm w-full"
                required
              >
                <option value="Visual">Visual</option>
                <option value="Messaging">Messaging</option>
                <option value="Content">Content</option>
                <option value="Channel">Channel</option>
                <option value="Other">Other</option>
              </select>
            </FormField>

            <FormField label="Content">
              <Textarea
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                placeholder="Primary logo requires 24px clear space. Never stretch, rotate, or recolor..."
                className="min-h-[100px]"
                required
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-3">
              <FormField label="Order">
                <Input
                  type="number"
                  value={formData.order}
                  onChange={(e) => setFormData({ ...formData, order: parseInt(e.target.value) || 0 })}
                  className="w-full"
                />
              </FormField>
              <FormField label="Required">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.isRequired}
                    onChange={(e) => setFormData({ ...formData, isRequired: e.target.checked })}
                    className="size-4 shrink-0"
                  />
                  <Label className="cursor-pointer">Required guideline</Label>
                </div>
              </FormField>
            </div>

            <div className="flex justify-end gap-3 border-t pt-4">
              <Button type="button" variant="outline" onClick={() => { setEditDialogOpen(false); setEditingGuideline(null); }}>
                Cancel
              </Button>
              <Button type="submit">
                <Save className="size-3.5 mr-1" />
                {editingGuideline ? "Update Guideline" : "Add Guideline"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Modal open={!!deleteGuidelineId} onOpenChange={() => setDeleteGuidelineId(null)} title="Delete Brand Guideline?" description="This action cannot be undone.">
        <Button variant="destructive" onClick={handleDelete}>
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