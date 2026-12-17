import { useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FormField } from "@/components/brand/ui";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { BRAND_CATEGORIES, BRAND_STATUSES, type Brand, type BrandStatus } from "@/lib/demo/brandData";
import { useDemo } from "@/lib/demo/store";
import { uid } from "@/lib/demo/store";

interface BrandDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  brand?: Brand;
}

const blankBrand = {
  name: "",
  category: "",
  website: "",
  description: "",
  logoUrl: "",
  status: "Active" as BrandStatus,
  clientId: null as string | null,
  isOrganizationBrand: false,
};

export function BrandDialog({ open, onOpenChange, brand }: BrandDialogProps) {
  const { brands, clients, update } = useDemo();
  const isEditing = !!brand;
  const [logo, setLogo] = useState(brand?.logoUrl || "");
  const [formData, setFormData] = useState({
    name: brand?.name || "",
    category: brand?.category || "",
    website: brand?.website || "",
    description: brand?.description || "",
    status: brand?.status || "Active",
    clientId: brand?.clientId || "",
    isOrganizationBrand: brand?.isOrganizationBrand || false,
  });
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);

    try {
      if (isEditing && brand) {
        update("brands", (current) =>
          current.map((b) =>
            b.id === brand.id
              ? {
                  ...b,
                  ...formData,
                  logoUrl: logo,
                  clientId: formData.isOrganizationBrand ? null : (formData.clientId || null),
                  updatedAt: new Date().toISOString(),
                }
              : b,
          ),
        );
        toast.success("Brand updated");
      } else {
        const newBrand: Brand = {
          id: uid("brand"),
          agencyId: "d3e00000-0000-4000-8000-000000000001",
          name: formData.name,
          category: formData.category,
          website: formData.website,
          description: formData.description,
          logoUrl: logo,
          status: formData.status as BrandStatus,
          clientId: formData.isOrganizationBrand ? null : (formData.clientId || null),
          isOrganizationBrand: formData.isOrganizationBrand,
          brandWorkspaceId: null,
          metadata: {},
          createdBy: "demo-user-1",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          archivedAt: null,
          archivedBy: null,
        };
        update("brands", (current) => [...current, newBrand]);
        toast.success("Brand created");
      }
      onOpenChange(false);
      setFormData({
        name: "",
        category: "",
        website: "",
        description: "",
        status: "Active",
        clientId: "",
        isOrganizationBrand: false,
      });
      setLogo("");
    } catch (error) {
      toast.error("Failed to save brand");
    } finally {
      setBusy(false);
    }
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/svg+xml"].includes(file.type) || file.size > 2 * 1024 * 1024) {
      toast.error("Choose a PNG, JPEG, or SVG under 2 MB");
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setLogo(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Brand" : "Create Brand"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update brand identity, category, and client assignment."
              : "Add a new brand to your portfolio. Assign to a client or mark as organization-owned."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-5 pt-4">
          <div className="flex items-center gap-4">
            <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-secondary">
              {logo ? (
                <img src={logo} alt="Brand logo" className="size-full object-contain" />
              ) : (
                <span className="text-lg font-semibold">
                  {formData.name
                    .split(" ")
                    .map((s) => s[0])
                    .join("")
                    .slice(0, 2)}
                </span>
              )}
            </div>
            <FormField label="Brand logo (PNG, JPEG, or SVG, up to 2 MB)">
              <Input type="file" accept="image/png,image/jpeg,image/svg+xml" onChange={handleLogoChange} />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Brand name">
              <Input
                name="name"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Evolving Apes"
                maxLength={160}
              />
            </FormField>

            <FormField label="Category">
              <Select
                value={formData.category}
                onValueChange={(value) => setFormData({ ...formData, category: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {BRAND_CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField label="Website">
              <Input
                name="website"
                type="url"
                value={formData.website}
                onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                placeholder="https://example.com"
                maxLength={255}
              />
            </FormField>

            <FormField label="Status">
              <Select
                value={formData.status}
                onValueChange={(value) => setFormData({ ...formData, status: value as BrandStatus })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {BRAND_STATUSES.map((status) => (
                    <SelectItem key={status} value={status}>
                      {status}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </div>

          <FormField label="Description">
            <Textarea
              name="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Describe the brand, its mission, target audience, and key differentiators..."
              className="min-h-[100px]"
              maxLength={1000}
            />
          </FormField>

          <div className="space-y-4 rounded-md border bg-accent/50 p-4">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="org-brand"
                checked={formData.isOrganizationBrand}
                onChange={(e) => setFormData({ ...formData, isOrganizationBrand: e.target.checked })}
                className="size-4 shrink-0"
              />
              <Label htmlFor="org-brand" className="font-medium cursor-pointer">
                Organization-owned brand (internal)
              </Label>
            </div>
            <p className="text-xs text-muted-foreground ml-6">
              Organization brands are not assigned to a client. Use for internal brands, agency labs, or
              proprietary products.
            </p>

            {!formData.isOrganizationBrand && (
              <FormField label="Client">
                <Select
                  value={formData.clientId}
                  onValueChange={(value) => setFormData({ ...formData, clientId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select client (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">No client assigned</SelectItem>
                    {clients.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
            )}
          </div>

          <div className="flex justify-end gap-3 border-t pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy || !formData.name.trim()}>
              {busy ? "Saving…" : isEditing ? "Update Brand" : "Create Brand"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}