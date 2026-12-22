import { Modal } from "@/components/brand/ui";
import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Edit,
  ExternalLink,
  Globe,
  Heart,
  Lightbulb,
  Save,
  Target,
  Trash2,
  Users,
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { FormField } from "@/components/brand/ui";
import { PageHeader, StatusBadge, EmptyState } from "@/components/app/ui-bits";
import { useDemo } from "@/lib/demo/store";
import { useBrandMarketing } from "@/components/brand/useBrandMarketing";
import {
  type MarketingStrategy,
  type BrandGuideline,
} from "@/lib/demo/brandMarketingData";
import { inr, fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export function BrandMarketingStrategy() {
  const { brandId, isArchived, isValid } = useBrandMarketing();
  const navigate = useNavigate({ from: "/brand/marketing/strategy" });
  const search = useSearch({ from: "/brand/marketing/strategy" });
  const { update, marketingStrategies, brandGuidelines } = useDemo();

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

  const strategies = useMemo(
    () => marketingStrategies.filter((s) => s.brandId === brandId),
    [brandId, marketingStrategies]
  );
  const guidelines = useMemo(
    () => brandGuidelines.filter((g) => g.brandId === brandId),
    [brandId, brandGuidelines]
  );

  const strategy = strategies[0];
  const hasStrategy = !!strategy;

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editGuidelineId, setEditGuidelineId] = useState<string | null>(null);
  const [deleteGuidelineId, setDeleteGuidelineId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    positioning: strategy?.positioning || "",
    targetAudience: strategy?.targetAudience || "",
    customerPersonas: strategy?.customerPersonas || "",
    valueProposition: strategy?.valueProposition || "",
    objectives: strategy?.objectives || [],
    messaging: strategy?.messaging || "",
    toneOfVoice: strategy?.toneOfVoice || "",
    competitorPositioning: strategy?.competitorPositioning || "",
    documents: strategy?.documents || [],
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!strategy) return;

    update("marketingStrategies", (current: MarketingStrategy[]) =>
      current.map((s) =>
        s.id === strategy.id
          ? { ...s, ...formData, updatedAt: new Date().toISOString() }
          : s,
      ),
    );
    toast.success("Marketing strategy updated");
    setEditDialogOpen(false);
  };

  const [guidelineForm, setGuidelineForm] = useState({ title: "", category: "Visual" as BrandGuideline["category"], content: "", isRequired: true, order: 0 });
  const handleGuidelineSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editGuidelineId) return;

    update("brandGuidelines", (current: BrandGuideline[]) =>
      current.map((g) =>
        g.id === editGuidelineId
          ? { ...g, ...guidelineForm, updatedAt: new Date().toISOString() }
          : g,
      ),
    );
    toast.success("Guideline updated");
    setEditGuidelineId(null);
    setGuidelineForm({
      title: "",
      category: "Visual",
      content: "",
      isRequired: true,
      order: 0,
    });
  };

  const handleDeleteGuideline = () => {
    if (!deleteGuidelineId) return;

    update("brandGuidelines", (current: BrandGuideline[]) =>
      current.filter((g) => g.id !== deleteGuidelineId),
    );
    toast.success("Guideline deleted");
    setDeleteGuidelineId(null);
  };

  const handleOpenEditGuideline = (guideline: BrandGuideline) => {
    setEditGuidelineId(guideline.id);
    setGuidelineForm({
      title: guideline.title,
      category: guideline.category,
      content: guideline.content,
      isRequired: guideline.isRequired,
      order: guideline.order,
    });
  };

  const handleNewGuideline = () => {
    setEditGuidelineId("new");
    setGuidelineForm({
      title: "",
      category: "Visual",
      content: "",
      isRequired: true,
      order: guidelines.length + 1,
    });
  };

  return (
    <div className="min-w-0">
      <PageHeader
        title="Marketing Strategy"
        description="Define your brand positioning, target audience, messaging, and marketing objectives."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link to="/brand/marketing/overview">
                <ArrowLeft className="size-3.5 mr-1" />
                Back to Marketing
              </Link>
            </Button>
            {hasStrategy ? (
              <Button variant="outline" size="sm" onClick={() => setEditDialogOpen(true)}>
                <Edit className="size-3.5 mr-1" />
                Edit Strategy
              </Button>
            ) : (
              <Button size="sm" onClick={() => setEditDialogOpen(true)}>
                <Plus className="size-3.5 mr-1" />
                Create Strategy
              </Button>
            )}
          </div>
        }
      />

      {hasStrategy ? (
        <div className="space-y-6">
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="ds-section-title font-semibold">Brand Positioning</h2>
            </div>
            <Card>
              <CardContent className="pt-0">
                <p className="whitespace-pre-wrap text-muted-foreground">{strategy.positioning}</p>
              </CardContent>
            </Card>
          </section>

          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="ds-section-title font-semibold">Target Audience & Personas</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Target Audience</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="whitespace-pre-wrap text-muted-foreground">{strategy.targetAudience}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Customer Personas</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="whitespace-pre-wrap text-muted-foreground">{strategy.customerPersonas}</p>
                </CardContent>
              </Card>
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="ds-section-title font-semibold">Value Proposition</h2>
            </div>
            <Card>
              <CardContent className="pt-0">
                <p className="whitespace-pre-wrap text-muted-foreground">{strategy.valueProposition}</p>
              </CardContent>
            </Card>
          </section>

          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="ds-section-title font-semibold">Marketing Objectives</h2>
            </div>
            <Card>
              <CardContent className="pt-0">
                <ul className="space-y-2">
                  {strategy.objectives.map((obj, i) => (
                    <li key={i} className="flex items-center gap-3 p-3 rounded-lg border bg-muted/30">
                      <CheckCircle2 className="size-5 text-green-500 shrink-0" />
                      <span className="text-muted-foreground">{obj}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </section>

          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="ds-section-title font-semibold">Messaging & Tone</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Core Messaging</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="whitespace-pre-wrap text-muted-foreground">{strategy.messaging}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Tone of Voice</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="whitespace-pre-wrap text-muted-foreground">{strategy.toneOfVoice}</p>
                </CardContent>
              </Card>
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="ds-section-title font-semibold">Competitor Positioning</h2>
            </div>
            <Card>
              <CardContent className="pt-0">
                <p className="whitespace-pre-wrap text-muted-foreground">{strategy.competitorPositioning}</p>
              </CardContent>
            </Card>
          </section>

          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="ds-section-title font-semibold">Strategy Documents</h2>
              <Button variant="ghost" size="sm" onClick={() => setEditDialogOpen(true)}>
                <Plus className="size-3.5 mr-1" />
                Add Document
              </Button>
            </div>
            <Card>
              <CardContent className="pt-0">
                {strategy.documents.length > 0 ? (
                  <ul className="space-y-2">
                    {strategy.documents.map((doc, i) => (
                      <li key={i} className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/30">
                        <div className="flex items-center gap-3">
                          <BookOpen className="size-5 text-muted-foreground" />
                          <span className="font-medium">{doc}</span>
                        </div>
                        <Button variant="ghost" size="icon" className="size-8" onClick={() => {
                          const docs = [...strategy.documents];
                          docs.splice(i, 1);
                          setFormData({ ...formData, documents: docs });
                        }}>
                          <Trash2 className="size-4" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground py-4">No documents linked yet.</p>
                )}
              </CardContent>
            </Card>
          </section>
        </div>
      ) : (
        <div className="text-center py-12">
          <EmptyState
            title="No marketing strategy defined"
            hint="Create a comprehensive marketing strategy to define your brand positioning, target audience, and marketing objectives."
            action={
              <Button size="sm" onClick={() => setEditDialogOpen(true)}>
                <Plus className="size-3.5 mr-1" />
                Create Marketing Strategy
              </Button>
            }
          />
        </div>
      )}

      <>
        <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="ds-section-title font-semibold">Brand Guidelines</h2>
          <Button size="sm" onClick={handleNewGuideline}>
            <Plus className="size-3.5 mr-1" />
            Add Guideline
          </Button>
        </div>

        {guidelines.length > 0 ? (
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
                          guideline.category === "Visual" && "bg-blue-100 dark:bg-blue-900/30",
                          guideline.category === "Messaging" && "bg-green-100 dark:bg-green-900/30",
                          guideline.category === "Content" && "bg-purple-100 dark:bg-purple-900/30",
                          guideline.category === "Channel" && "bg-orange-100 dark:bg-orange-900/30",
                          guideline.category === "Other" && "bg-gray-100 dark:bg-gray-900/30",
                        )}>
                          {guideline.category === "Visual" && <Globe className="size-5 text-blue-600 dark:text-blue-400" />}
                          {guideline.category === "Messaging" && <Heart className="size-5 text-green-600 dark:text-green-400" />}
                          {guideline.category === "Content" && <Lightbulb className="size-5 text-purple-600 dark:text-purple-400" />}
                          {guideline.category === "Channel" && <Calendar className="size-5 text-orange-600 dark:text-orange-400" />}
                          {guideline.category === "Other" && <BookOpen className="size-5 text-gray-600 dark:text-gray-400" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-semibold truncate">{guideline.title}</h3>
                            <Badge variant="secondary" className="text-xs">{guideline.category}</Badge>
                            {guideline.isRequired && <Badge variant="outline" className="text-[10px]">Required</Badge>}
                          </div>
                          <p className="mt-1 text-sm text-muted-foreground line-clamp-3">{guideline.content}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Button variant="ghost" size="icon" className="size-8" onClick={() => handleOpenEditGuideline(guideline)}>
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
        ) : (
          <Card>
            <CardContent className="pt-0">
              <EmptyState
                title="No brand guidelines yet"
                hint="Add guidelines for visual identity, messaging, content, and channel usage."
                action={
                  <Button size="sm" onClick={handleNewGuideline}>
                    <Plus className="size-3.5 mr-1" />
                    Add First Guideline
                  </Button>
                }
              />
            </CardContent>
          </Card>
        )}
      </section>
    </>

    <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen} >
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{hasStrategy ? "Edit Marketing Strategy" : "Create Marketing Strategy"}</DialogTitle>
          <DialogDescription>
            Define your brand's marketing strategy including positioning, target audience, messaging, and objectives.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6 pt-4">
          <div className="grid gap-4 md:grid-cols-2">
            <FormField label="Positioning Statement">
              <Textarea
                value={formData.positioning}
                onChange={(e) => setFormData({ ...formData, positioning: e.target.value })}
                placeholder="Evolving Apes is the accessible sustainable fashion brand..."
                className="min-h-[100px]"
                required
              />
            </FormField>
            <FormField label="Value Proposition">
              <Textarea
                value={formData.valueProposition}
                onChange={(e) => setFormData({ ...formData, valueProposition: e.target.value })}
                placeholder="Sustainable fashion that doesn't compromise on style..."
                className="min-h-[80px]"
                required
              />
            </FormField>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <FormField label="Target Audience">
              <Textarea
                value={formData.targetAudience}
                onChange={(e) => setFormData({ ...formData, targetAudience: e.target.value })}
                placeholder="Eco-conscious millennials and Gen Z, aged 22-35..."
                className="min-h-[80px]"
                required
              />
            </FormField>
            <FormField label="Customer Personas">
              <Textarea
                value={formData.customerPersonas}
                onChange={(e) => setFormData({ ...formData, customerPersonas: e.target.value })}
                placeholder="1. 'Conscious Commuter' - Sarah, 28, marketing manager..."
                className="min-h-[80px]"
              />
            </FormField>
          </div>

          <FormField label="Marketing Objectives (one per line)">
            <Textarea
              value={formData.objectives.join("\n")}
              onChange={(e) => setFormData({ ...formData, objectives: e.target.value.split("\n").filter(Boolean) })}
              placeholder="Increase brand awareness by 25%&#10;Grow organic traffic by 40%&#10;Build community of 10k engaged followers"
              className="min-h-[100px]"
              required
            />
          </FormField>

          <div className="grid gap-4 md:grid-cols-2">
            <FormField label="Core Messaging">
              <Textarea
                value={formData.messaging}
                onChange={(e) => setFormData({ ...formData, messaging: e.target.value })}
                placeholder="Wear the Change - Every purchase supports a more sustainable future..."
                className="min-h-[80px]"
              />
            </FormField>
            <FormField label="Tone of Voice">
              <Textarea
                value={formData.toneOfVoice}
                onChange={(e) => setFormData({ ...formData, toneOfVoice: e.target.value })}
                placeholder="Authentic, inspiring, educational, approachable..."
                className="min-h-[80px]"
              />
            </FormField>
          </div>

          <FormField label="Competitor Positioning">
            <Textarea
              value={formData.competitorPositioning}
              onChange={(e) => setFormData({ ...formData, competitorPositioning: e.target.value })}
              placeholder="Patagonia = activism leader, premium price. Reformation = trendy, US-centric. We = accessible sustainability..."
              className="min-h-[80px]"
            />
          </FormField>

          <FormField label="Strategy Documents (one per line)">
            <Textarea
              value={formData.documents.join("\n")}
              onChange={(e) => setFormData({ ...formData, documents: e.target.value.split("\n").filter(Boolean) })}
              placeholder="Brand Strategy Deck 2026&#10;Competitive Analysis Q1 2026&#10;Customer Research Summary"
              className="min-h-[80px]"
            />
          </FormField>

          <div className="flex justify-end gap-3 border-t pt-4">
            <Button type="button" variant="outline" onClick={() => setEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">
              <Save className="size-3.5 mr-1" />
              {hasStrategy ? "Update Strategy" : "Create Strategy"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>

    <Dialog open={!!editGuidelineId} onOpenChange={(open) => { if (!open) setEditGuidelineId(null); }}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editGuidelineId === "new" ? "Add Brand Guideline" : "Edit Brand Guideline"}</DialogTitle>
          <DialogDescription>
            Define guidelines for visual identity, messaging, content, and channel usage.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleGuidelineSubmit} className="space-y-5 pt-4">
          <FormField label="Title">
            <Input
              value={guidelineForm.title}
              onChange={(e) => setGuidelineForm({ ...guidelineForm, title: e.target.value })}
              placeholder="e.g., Logo Usage, Color Palette, Social Media Voice"
              required
            />
          </FormField>

          <FormField label="Category">
            <select
              value={guidelineForm.category}
              onChange={(e) => setGuidelineForm({ ...guidelineForm, category: e.target.value as any })}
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
              value={guidelineForm.content}
              onChange={(e) => setGuidelineForm({ ...guidelineForm, content: e.target.value })}
              placeholder="Primary logo requires 24px clear space. Never stretch, rotate, or recolor..."
              className="min-h-[100px]"
              required
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="Order">
              <Input
                type="number"
                value={guidelineForm.order}
                onChange={(e) => setGuidelineForm({ ...guidelineForm, order: parseInt(e.target.value) || 0 })}
                className="w-full"
              />
            </FormField>
            <FormField label="Required">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={guidelineForm.isRequired}
                  onChange={(e) => setGuidelineForm({ ...guidelineForm, isRequired: e.target.checked })}
                  className="size-4 shrink-0"
                />
                <Label className="cursor-pointer">Required guideline</Label>
              </div>
            </FormField>
          </div>

          <div className="flex justify-end gap-3 border-t pt-4">
            <Button type="button" variant="outline" onClick={() => setEditGuidelineId(null)}>
              Cancel
            </Button>
            <Button type="submit">
              <Save className="size-3.5 mr-1" />
              {editGuidelineId === "new" ? "Add Guideline" : "Update Guideline"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>

    <Modal open={!!deleteGuidelineId} onOpenChange={() => setDeleteGuidelineId(null)} title="Delete Guideline?" description="This action cannot be undone.">
      <Button variant="destructive" onClick={handleDeleteGuideline}>
        Delete Permanently
      </Button>
    </Modal>
  </div>
  );
}