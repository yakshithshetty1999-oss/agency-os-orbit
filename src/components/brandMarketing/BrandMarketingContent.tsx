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
  type ContentStrategy,
  type ContentPillar,
  type ContentFormat,
  CONTENT_PILLARS,
  CONTENT_FORMATS,
} from "@/lib/demo/brandMarketingData";
import { fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export function BrandMarketingContent() {
  const { brandId, isArchived, isValid } = useBrandMarketing();
  const navigate = useNavigate({ from: "/brand/marketing/content" });
  const search = useSearch({ from: "/brand/marketing/content" });
  const { update, contentStrategies } = useDemo();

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
    () => contentStrategies.filter((s) => s.brandId === brandId),
    [brandId, contentStrategies]
  );
  const strategy = strategies[0];
  const hasStrategy = !!strategy;

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingSection, setEditingSection] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    pillars: strategy?.pillars || [] as ContentPillar[],
    categories: strategy?.categories || [],
    targetAudience: strategy?.targetAudience || "",
    formats: strategy?.formats || [] as ContentFormat[],
    objectives: strategy?.objectives || [],
    themes: strategy?.themes || [],
    toneOfVoice: strategy?.toneOfVoice || "",
    brandMessaging: strategy?.brandMessaging || "",
    competitorNotes: strategy?.competitorNotes || "",
    guidelines: strategy?.guidelines || "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (strategy) {
      update("contentStrategies", (current) =>
        current.map((s) =>
          s.id === strategy.id
            ? { ...s, ...formData, updatedAt: new Date().toISOString() }
            : s,
        ),
      );
      toast.success("Content strategy updated");
    } else {
      const newStrategy = {
        id: `cs${Date.now()}`,
        brandId,
        ...formData,
        createdBy: "demo-user-1",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      update("contentStrategies", (current) => [...current, newStrategy]);
      toast.success("Content strategy created");
    }
    setEditDialogOpen(false);
  };

  const handleNewStrategy = () => {
    setFormData({
      pillars: [],
      categories: [],
      targetAudience: "",
      formats: [],
      objectives: [],
      themes: [],
      toneOfVoice: "",
      brandMessaging: "",
      competitorNotes: "",
      guidelines: "",
    });
    setEditDialogOpen(true);
  };

  const handleEditSection = (section: string) => {
    setEditingSection(section);
  };

  return (
    <div className="min-w-0">
      <PageHeader
        title="Content Strategy"
        description="Define content pillars, categories, formats, tone of voice, and editorial guidelines for your brand."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link to={`/brand/${brandId}/marketing`}>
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
              <Button size="sm" onClick={handleNewStrategy}>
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
              <h2 className="ds-section-title font-semibold">Content Pillars</h2>
              <Button variant="ghost" size="sm" onClick={() => handleEditSection("pillars")}>
                <Edit className="size-3.5 mr-1" />
                Edit
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {strategy.pillars.map((pillar, i) => (
                <Badge key={i} variant="secondary" className="gap-1">
                  <Lightbulb className="size-3" />
                  {pillar}
                </Badge>
              ))}
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="ds-section-title font-semibold">Content Categories</h2>
              <Button variant="ghost" size="sm" onClick={() => handleEditSection("categories")}>
                <Edit className="size-3.5 mr-1" />
                Edit
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {strategy.categories.map((cat, i) => (
                <Badge key={i} variant="secondary" className="gap-1">
                  <BookOpen className="size-3" />
                  {cat}
                </Badge>
              ))}
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="ds-section-title font-semibold">Target Audience</h2>
              <Button variant="ghost" size="sm" onClick={() => handleEditSection("targetAudience")}>
                <Edit className="size-3.5 mr-1" />
                Edit
              </Button>
            </div>
            <Card>
              <CardContent className="pt-0">
                <p className="whitespace-pre-wrap text-muted-foreground">{strategy.targetAudience}</p>
              </CardContent>
            </Card>
          </section>

          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="ds-section-title font-semibold">Content Formats</h2>
              <Button variant="ghost" size="sm" onClick={() => handleEditSection("formats")}>
                <Edit className="size-3.5 mr-1" />
                Edit
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {strategy.formats.map((fmt, i) => (
                <Badge key={i} variant="secondary" className="gap-1">
                  <Type className="size-3" />
                  {fmt}
                </Badge>
              ))}
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="ds-section-title font-semibold">Content Objectives</h2>
              <Button variant="ghost" size="sm" onClick={() => handleEditSection("objectives")}>
                <Edit className="size-3.5 mr-1" />
                Edit
              </Button>
            </div>
            <ul className="space-y-2">
              {strategy.objectives.map((obj, i) => (
                <li key={i} className="flex items-center gap-3 p-3 rounded-lg border bg-muted/30">
                  <CheckCircle2 className="size-5 text-green-500 shrink-0" />
                  <span className="text-muted-foreground">{obj}</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="ds-section-title font-semibold">Content Themes</h2>
              <Button variant="ghost" size="sm" onClick={() => handleEditSection("themes")}>
                <Edit className="size-3.5 mr-1" />
                Edit
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {strategy.themes.map((theme, i) => (
                <Badge key={i} variant="secondary" className="gap-1">
                  <Lightbulb className="size-3" />
                  {theme}
                </Badge>
              ))}
            </div>
          </section>

          <section>
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Tone of Voice</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="whitespace-pre-wrap text-muted-foreground">{strategy.toneOfVoice}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Brand Messaging</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="whitespace-pre-wrap text-muted-foreground">{strategy.brandMessaging}</p>
                </CardContent>
              </Card>
            </div>
          </section>

          <section>
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Competitor Notes</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="whitespace-pre-wrap text-muted-foreground">{strategy.competitorNotes}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Editorial Guidelines</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="whitespace-pre-wrap text-muted-foreground">{strategy.guidelines}</p>
                </CardContent>
              </Card>
            </div>
          </section>
        </div>
      ) : (
        <div className="text-center py-12">
          <EmptyState
            title="No content strategy defined"
            hint="Define your content pillars, formats, tone of voice, and editorial guidelines to align your content marketing efforts."
            action={
              <Button size="sm" onClick={handleNewStrategy}>
                <Plus className="size-3.5 mr-1" />
                Create Content Strategy
              </Button>
            }
          />
        </div>
      )}

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen} className="max-w-4xl">
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{hasStrategy ? "Edit Content Strategy" : "Create Content Strategy"}</DialogTitle>
            <DialogDescription>
              Define your content strategy including pillars, categories, formats, tone of voice, and editorial guidelines.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-6 pt-4">
            <div className="grid gap-4 md:grid-cols-2">
              <FormField label="Content Pillars (one per line)">
                <Textarea
                  value={formData.pillars.join("\n")}
                  onChange={(e) => setFormData({ ...formData, pillars: e.target.value.split("\n").filter(Boolean) as ContentPillar[] })}
                  placeholder="Educational&#10;Brand Awareness&#10;Community&#10;Customer Stories"
                  className="min-h-[100px]"
                />
              </FormField>
              <FormField label="Content Categories (one per line)">
                <Textarea
                  value={formData.categories.join("\n")}
                  onChange={(e) => setFormData({ ...formData, categories: e.target.value.split("\n").filter(Boolean) })}
                  placeholder="Sustainable Fashion&#10;Eco-friendly Materials&#10;Ethical Manufacturing&#10;Circular Economy"
                  className="min-h-[100px]"
                />
              </FormField>
            </div>

            <FormField label="Target Audience">
              <Textarea
                value={formData.targetAudience}
                onChange={(e) => setFormData({ ...formData, targetAudience: e.target.value })}
                placeholder="Eco-conscious millennials and Gen Z, aged 22-35..."
                className="min-h-[80px]"
              />
            </FormField>

            <FormField label="Content Formats (one per line)">
              <Textarea
                value={formData.formats.join("\n")}
                onChange={(e) => setFormData({ ...formData, formats: e.target.value.split("\n").filter(Boolean) as ContentFormat[] })}
                placeholder="Blog Post&#10;Video&#10;Infographic&#10;Case Study&#10;Social Post&#10;Email"
                className="min-h-[100px]"
              />
            </FormField>

            <FormField label="Content Objectives (one per line)">
              <Textarea
                value={formData.objectives.join("\n")}
                onChange={(e) => setFormData({ ...formData, objectives: e.target.value.split("\n").filter(Boolean) })}
                placeholder="Educate audience on sustainable fashion impact&#10;Showcase brand values and mission&#10;Build community of engaged followers"
                className="min-h-[100px]"
              />
            </FormField>

            <FormField label="Content Themes (one per line)">
              <Textarea
                value={formData.themes.join("\n")}
                onChange={(e) => setFormData({ ...formData, themes: e.target.value.split("\n").filter(Boolean) })}
                placeholder="Sustainability Journey&#10;Material Deep Dives&#10;Customer Stories&#10;Behind the Scenes&#10;Industry Insights"
                className="min-h-[100px]"
              />
            </FormField>

            <div className="grid gap-4 md:grid-cols-2">
              <FormField label="Tone of Voice">
                <Textarea
                  value={formData.toneOfVoice}
                  onChange={(e) => setFormData({ ...formData, toneOfVoice: e.target.value })}
                  placeholder="Authentic, inspiring, educational, approachable..."
                  className="min-h-[80px]"
                />
              </FormField>
              <FormField label="Brand Messaging">
                <Textarea
                  value={formData.brandMessaging}
                  onChange={(e) => setFormData({ ...formData, brandMessaging: e.target.value })}
                  placeholder="Wear the Change - Every purchase supports a more sustainable future..."
                  className="min-h-[80px]"
                />
              </FormField>
            </div>

            <FormField label="Competitor Notes">
              <Textarea
                value={formData.competitorNotes}
                onChange={(e) => setFormData({ ...formData, competitorNotes: e.target.value })}
                placeholder="Patagonia = activism leader, premium price. Reformation = trendy, US-centric. We = accessible sustainability..."
                className="min-h-[80px]"
              />
            </FormField>

            <FormField label="Editorial Guidelines">
              <Textarea
                value={formData.guidelines}
                onChange={(e) => setFormData({ ...formData, guidelines: e.target.value })}
                placeholder="All claims must be verifiable with third-party certifications. Use 'certified organic cotton (GOTS)'..."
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
    </div>
  );
}