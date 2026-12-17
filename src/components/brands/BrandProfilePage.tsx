import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Archive,
  ArrowLeft,
  ArrowUpRight,
  Building2,
  Calendar,
  Edit,
  ExternalLink,
  Globe,
  Hash,
  Heart,
  Loader2,
  Tag,
  Trash2,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Avatar,
  ClientDot,
  Kpi,
  PageHeader,
  StatusBadge,
} from "@/components/app/ui-bits";
import { BrandDialog } from "@/components/brands/BrandDialog";
import { useDemo } from "@/lib/demo/store";
import { type Brand, type BrandStatus, getBrandStatusBadge } from "@/lib/demo/brandData";
import { inr } from "@/lib/format";
import { cn } from "@/lib/utils";

export function BrandProfilePage() {
  const { brandId } = useParams({ from: "/brands/$brandId" });
  const navigate = useNavigate();
  const { brands, clients, update } = useDemo();
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [archiveConfirm, setArchiveConfirm] = useState(false);

  const brand = useMemo(() => brands.find((b) => b.id === brandId), [brands, brandId]);
  const client = useMemo(
    () => (brand?.clientId ? clients.find((c) => c.id === brand?.clientId) : null),
    [brand, clients],
  );

  if (!brand) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <Loader2 className="mx-auto mb-4 h-8 w-8 animate-spin text-muted-foreground" />
          <p className="text-muted-foreground">Loading brand...</p>
        </div>
      </div>
    );
  }

  const isOrgBrand = brand.isOrganizationBrand;
  const isArchived = brand.status === "Archived";

  const handleArchive = () => {
    update("brands", (current) =>
      current.map((b) =>
        b.id === brand.id
          ? {
              ...b,
              status: "Archived" as BrandStatus,
              archivedAt: new Date().toISOString(),
              archivedBy: "demo-user-1",
              updatedAt: new Date().toISOString(),
            }
          : b,
      ),
    );
    toast.success("Brand archived");
    setArchiveConfirm(false);
  };

  const handleRestore = () => {
    update("brands", (current) =>
      current.map((b) =>
        b.id === brand.id
          ? {
              ...b,
              status: "Active" as BrandStatus,
              archivedAt: null,
              archivedBy: null,
              updatedAt: new Date().toISOString(),
            }
          : b,
      ),
    );
    toast.success("Brand restored");
    setArchiveConfirm(false);
  };

  const handleDelete = () => {
    update("brands", (current) => current.filter((b) => b.id !== brand.id));
    toast.success("Brand deleted");
    setDeleteConfirm(false);
    void navigate({ to: "/brands" });
  };

  const handleOpenEdit = () => {
    setEditDialogOpen(true);
  };

  return (
    <div className="min-w-0">
      <div className="mb-6">
        <PageHeader
          title={brand.name}
          description={brand.category || "No category"}
          actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link to="/brands">
                <ArrowLeft className="size-3.5 mr-1" />
                Back to Brands
              </Link>
            </Button>
            <Button variant="outline" size="sm" onClick={handleOpenEdit}>
              <Edit className="size-3.5 mr-1" />
              Edit
            </Button>
            {isArchived ? (
              <Button variant="secondary" size="sm" onClick={() => setArchiveConfirm(true)}>
                <Archive className="size-3.5 mr-1" />
                Restore
              </Button>
            ) : (
              <Button variant="outline" size="sm" onClick={() => setArchiveConfirm(true)}>
                <Archive className="size-3.5 mr-1" />
                Archive
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={() => setDeleteConfirm(true)}>
              <Trash2 className="size-3.5 mr-1" />
              Delete
            </Button>
          </div>
        }
        />
      </div>
      <div className="flex items-start gap-4 mb-6">
        <ClientDot color={brand.logoUrl || "var(--primary)"} name={brand.name} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-3">
            <Badge className={getBrandStatusBadge(brand.status)}>
              {brand.status}
            </Badge>
            {isOrgBrand && (
              <Badge variant="secondary" className="gap-1">
                <Building2 className="size-3" />
                Organization Brand
              </Badge>
            )}
          </div>
          {brand.website && (
            <p className="mt-1 flex items-center gap-2 text-sm">
              <a
                href={brand.website}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-primary hover:underline font-mono text-[12px]"
              >
                <Globe className="size-3.5" />
                {brand.website}
                <ExternalLink className="size-3" />
              </a>
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">About</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              {brand.description ? (
                <p className="whitespace-pre-wrap text-sm leading-relaxed">{brand.description}</p>
              ) : (
                <p className="text-sm text-muted-foreground">No description provided.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Brand Identity</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <dl className="grid gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-muted-foreground">Website</dt>
                  <dd className="mt-1 text-sm font-mono">
                    {brand.website ? (
                      <a href={brand.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline flex items-center gap-1">
                        {brand.website}
                        <ExternalLink className="size-3" />
                      </a>
                    ) : (
                      <span className="text-muted-foreground">Not set</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Category</dt>
                  <dd className="mt-1 text-sm font-medium">{brand.category || "Not set"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Type</dt>
                  <dd className="mt-1 text-sm font-medium">
                    {isOrgBrand ? "Organization Brand" : "Client Brand"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Status</dt>
                  <dd className="mt-1">
                    <Badge className={getBrandStatusBadge(brand.status)}>{brand.status}</Badge>
                  </dd>
                </div>
                {brand.brandWorkspaceId && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-muted-foreground">Brand OS Workspace</dt>
                    <dd className="mt-1 flex items-center gap-2 text-sm">
                      <span className="font-mono text-muted-foreground">{brand.brandWorkspaceId}</span>
                      <Button variant="ghost" size="icon" asChild>
                        <Link to="/brand/dashboard" target="_blank" rel="noopener noreferrer">
                          <ArrowUpRight className="size-3.5" />
                          <span className="sr-only">Open in Brand OS</span>
                        </Link>
                      </Button>
                    </dd>
                  </div>
                )}
              </dl>
            </CardContent>
          </Card>

          {client && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Client</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <Link
                  to="/clients/$clientId"
                  params={{ clientId: client.id }}
                  className="flex items-center gap-3 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ClientDot color={client.color} name={client.name} />
                  <div>
                    <p className="font-medium hover:underline">{client.name}</p>
                    <p className="text-xs text-muted-foreground">{client.industry} · {client.city}</p>
                  </div>
                </Link>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Metadata</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <dl className="grid gap-4 sm:grid-cols-2 text-sm">
                <div>
                  <dt className="text-xs text-muted-foreground">Created</dt>
                  <dd className="mt-1 font-medium">
                    {new Date(brand.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Last Updated</dt>
                  <dd className="mt-1 font-medium">
                    {new Date(brand.updatedAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </dd>
                </div>
                {brand.archivedAt && (
                  <>
                    <div>
                      <dt className="text-xs text-muted-foreground">Archived</dt>
                      <dd className="mt-1 font-medium text-destructive">
                        {new Date(brand.archivedAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Archived By</dt>
                      <dd className="mt-1 font-medium text-destructive">{brand.archivedBy}</dd>
                    </div>
                  </>
                )}
                <div>
                  <dt className="text-xs text-muted-foreground">Created By</dt>
                  <dd className="mt-1 font-medium">{brand.createdBy}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Brand ID</dt>
                  <dd className="mt-1 font-mono text-xs text-muted-foreground break-all">{brand.id}</dd>
                </div>
              </dl>

              {Object.keys(brand.metadata).length > 0 && (
                <div className="mt-4">
                  <Separator />
                  <h4 className="mt-3 text-xs font-semibold text-muted-foreground">Custom Fields</h4>
                  <dl className="mt-2 grid gap-2 sm:grid-cols-2 text-sm">
                    {Object.entries(brand.metadata).map(([key, value]) => (
                      <div key={key}>
                        <dt className="text-xs text-muted-foreground capitalize">{key.replace(/_/g, " ")}</dt>
                        <dd className="mt-0.5 font-medium">{String(value)}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </CardContent>
          </Card>
        </section>

        <aside className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-3">
              {brand.website && (
                <Button variant="outline" className="w-full justify-start gap-2" asChild>
                  <Link to={brand.website} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="size-4" />
                    Visit Website
                  </Link>
                </Button>
              )}
              {brand.brandWorkspaceId && (
                <Button variant="outline" className="w-full justify-start gap-2" asChild>
                  <Link to="/brand/dashboard" target="_blank" rel="noopener noreferrer">
                    <Archive className="size-4" />
                    Open in Brand OS
                  </Link>
                </Button>
              )}
              {client && (
                <Button variant="outline" className="w-full justify-start gap-2" asChild>
                  <Link to="/clients/$clientId" params={{ clientId: client.id }}>
                    <User className="size-4" />
                    View Client
                  </Link>
                </Button>
              )}
              <Button variant="outline" className="w-full justify-start gap-2" onClick={handleOpenEdit}>
                <Edit className="size-4" />
                Edit Brand
              </Button>
              {isArchived ? (
                <Button variant="secondary" className="w-full justify-start gap-2" onClick={() => setArchiveConfirm(true)}>
                  <Archive className="size-4" />
                  Restore Brand
                </Button>
              ) : (
                <Button variant="outline" className="w-full justify-start gap-2" onClick={() => setArchiveConfirm(true)}>
                  <Archive className="size-4" />
                  Archive Brand
                </Button>
              )}
              <Button variant="destructive" className="w-full justify-start gap-2" onClick={() => setDeleteConfirm(true)}>
                <Trash2 className="size-4" />
                Delete Brand
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Brand Modules (Planned)</CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-3">
              <p className="text-xs text-muted-foreground">
                The following Brand OS modules will connect to this brand:
              </p>
              <div className="space-y-2 text-sm">
                {[
                  { icon: Hash, label: "Brand Dashboard", desc: "Overview & KPIs", href: "#", soon: true },
                  { icon: Globe, label: "Brand Marketing", desc: "Campaigns & Performance", href: "#", soon: true },
                  { icon: Building2, label: "Agency Management", desc: "Connected Agencies", href: "#", soon: true },
                  { icon: Heart, label: "Brand Finance", desc: "Budget & Invoices", href: "#", soon: true },
                ].map((mod) => (
                  <div key={mod.label} className="flex items-center gap-3 rounded-md p-2 bg-secondary/50">
                    <mod.icon className="size-4 text-muted-foreground shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate">{mod.label}</p>
                      <p className="text-xs text-muted-foreground truncate">{mod.desc}</p>
                    </div>
                    {mod.soon && <Badge variant="outline" className="text-[10px]">Soon</Badge>}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>

      <BrandDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        brand={brand}
      />

      {archiveConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-lg bg-card p-6">
            <h3 className="text-lg font-semibold">
              {isArchived ? "Restore Brand" : "Archive Brand"}
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
              {isArchived
                ? `This will restore "${brand.name}" to Active status.`
                : `This will archive "${brand.name}". Archived brands are hidden from the main directory but can be restored later.`}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setArchiveConfirm(false)}>
                Cancel
              </Button>
              <Button variant={isArchived ? "secondary" : "default"} onClick={isArchived ? handleRestore : handleArchive}>
                {isArchived ? "Restore" : "Archive"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-lg bg-card p-6">
            <h3 className="text-lg font-semibold">Delete Brand</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              This will permanently delete "{brand.name}". This action cannot be undone.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDeleteConfirm(false)}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={handleDelete}>
                Delete Permanently
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}