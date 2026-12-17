import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  Archive,
  ArrowUpRight,
  Building2,
  Filter,
  LayoutGrid,
  ListPlus,
  Plus,
  Search,
  Table as TableIcon,
  X,
} from "lucide-react";
import {
  Avatar,
  ClientDot,
  EmptyState,
  Kpi,
  PageHeader,
  StatusBadge,
} from "@/components/app/ui-bits";
import { BrandDialog } from "@/components/brands/BrandDialog";
import { SortHead } from "@/components/app/SortHead";
import { useSort } from "@/components/app/sort";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { type Brand, type BrandStatus, BRAND_STATUSES, BRAND_CATEGORIES, getBrandStatusBadge } from "@/lib/demo/brandData";
import { useDemo } from "@/lib/demo/store";
import { cn } from "@/lib/utils";

export interface BrandsSearchParams {
  status?: string | undefined;
  category?: string | undefined;
  client?: string | undefined;
  view?: "grid" | "table" | undefined;
}

type BrandTableRow = Brand & { clientName: string };

const BRAND_STATUS_OPTIONS = [...BRAND_STATUSES] as const;

export function BrandsDirectoryPage({
  search,
  onUpdateSearch,
  onClearSearch,
}: {
  search: BrandsSearchParams;
  onUpdateSearch: (patch: Partial<BrandsSearchParams>) => void;
  onClearSearch: () => void;
}) {
  const { brands, clients, employees } = useDemo();
  const [q, setQ] = useState("");
  const [brandDialogOpen, setBrandDialogOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState<Brand | undefined>();

  const status = search.status ?? "all";
  const category = search.category ?? "all";
  const clientFilter = search.client ?? "all";
  const view: "grid" | "table" = search.view === "table" ? "table" : "grid";

  // Build client options for filter
  const clientOptions = useMemo(() => {
    const clientIds = [...new Set(brands.map((b) => b.clientId).filter(Boolean))];
    return clientIds
      .map((id) => clients.find((c) => c.id === id))
      .filter(Boolean)
      .map((c) => ({ id: c!.id, name: c!.name }));
  }, [brands, clients]);

  const categoryOptions = useMemo(() => BRAND_CATEGORIES, []);

  const filteredBrands = useMemo(() => {
    return brands.filter((brand) => {
      const matchesQuery =
        q.trim().length === 0 ||
        brand.name.toLowerCase().includes(q.toLowerCase()) ||
        brand.category.toLowerCase().includes(q.toLowerCase()) ||
        brand.website.toLowerCase().includes(q.toLowerCase()) ||
        brand.description.toLowerCase().includes(q.toLowerCase()) ||
        (brand.clientId && clients.find((c) => c.id === brand.clientId)?.name.toLowerCase().includes(q.toLowerCase()));

      const matchesStatus = status === "all" || brand.status === status;
      const matchesCategory = category === "all" || brand.category === category;
      const matchesClient = clientFilter === "all" || brand.clientId === clientFilter;

      return matchesQuery && matchesStatus && matchesCategory && matchesClient;
    });
  }, [brands, q, status, category, clientFilter, clients]);

  const tableRows = useMemo<BrandTableRow[]>(
    () =>
      filteredBrands.map((brand) => ({
        ...brand,
        clientName: brand.clientId ? clients.find((c) => c.id === brand.clientId)?.name ?? "Unknown" : "—",
      })),
    [filteredBrands, clients],
  );

  const sort = useSort<BrandTableRow>(tableRows, "name");
  const [pendingSort, setPendingSort] = useState<{
    key: keyof BrandTableRow;
    dir: "asc" | "desc";
  } | null>(null);

  useEffect(() => {
    if (!pendingSort) return;
    if (sort.key === pendingSort.key) {
      if (sort.dir !== pendingSort.dir) sort.toggle(pendingSort.key);
      setPendingSort(null);
    }
  }, [pendingSort, sort]);

  const hasActiveFilters =
    q.trim().length > 0 || status !== "all" || category !== "all" || clientFilter !== "all";

  const resetAllFilters = () => {
    setQ("");
    onClearSearch();
  };

  const openAddBrand = () => {
    setEditingBrand(undefined);
    setBrandDialogOpen(true);
  };

  const openEditBrand = (brand: Brand) => {
    setEditingBrand(brand);
    setBrandDialogOpen(true);
  };

  const sortSelectValue = `${String(sort.key ?? "name")}:${sort.dir}`;
  const applySortSelect = (value: string) => {
    const [nextKey, nextDir] = value.split(":") as [keyof BrandTableRow, "asc" | "desc"];
    if (sort.key === nextKey) {
      if (sort.dir !== nextDir) sort.toggle(nextKey);
      return;
    }
    setPendingSort({ key: nextKey, dir: nextDir });
    sort.toggle(nextKey);
  };

  // Portfolio summary
  const activeBrands = brands.filter((b) => b.status === "Active").length;
  const onboardingBrands = brands.filter((b) => b.status === "Onboarding").length;
  const pausedBrands = brands.filter((b) => b.status === "Paused").length;
  const archivedBrands = brands.filter((b) => b.status === "Archived").length;
  const orgBrands = brands.filter((b) => b.isOrganizationBrand).length;
  const clientBrands = brands.filter((b) => !b.isOrganizationBrand).length;

  return (
    <div className="min-w-0">
      <PageHeader
        title="Brands"
        description="Manage brand portfolios, client brands, and organization-owned brands."
        actions={
          <>
            <Button size="sm" className="min-h-10 sm:min-h-9" onClick={openAddBrand}>
              <Plus className="size-3.5" />
              Add Brand
            </Button>
          </>
        }
      />

      <section aria-label="Brand portfolio summary" className="mb-5">
        <div className="grid min-w-0 grid-cols-1 gap-3 min-[24rem]:grid-cols-2 xl:grid-cols-4">
          <Kpi
            className="dashboard-kpi"
            label="Active Brands"
            labelClassName="min-w-0 whitespace-normal break-words leading-tight"
            value={String(activeBrands)}
            hint={`${activeBrands} active · ${brands.length} total brands`}
          />
          <Kpi
            className="dashboard-kpi"
            label="Onboarding"
            labelClassName="min-w-0 whitespace-normal break-words leading-tight"
            value={String(onboardingBrands)}
            hint={onboardingBrands > 0 ? "Brands being set up" : "No brands in onboarding"}
          />
          <Kpi
            className="dashboard-kpi"
            label="Organization Brands"
            labelClassName="min-w-0 whitespace-normal break-words leading-tight"
            value={String(orgBrands)}
            tag="Store"
            hint={`${clientBrands} client brands · ${orgBrands} org brands`}
          />
          <Kpi
            className="dashboard-kpi"
            label="Archived"
            labelClassName="min-w-0 whitespace-normal break-words leading-tight"
            value={String(archivedBrands)}
            hint={archivedBrands > 0 ? "Brands in archive" : "No archived brands"}
          />
        </div>
      </section>

      <section aria-label="Search and filter brands" className="mb-5 rounded-lg border bg-card p-3 sm:p-4">
        <div className="grid min-w-0 grid-cols-1 gap-2.5 md:grid-cols-12">
          <div className="relative min-w-0 md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder="Search brand name, category, website, description, client..."
              aria-label="Search brands"
              className="min-h-10 pl-9 pr-9 sm:min-h-9"
            />
            {q && (
              <button
                type="button"
                onClick={() => setQ("")}
                aria-label="Clear search"
                className="absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <div className="min-w-0 md:col-span-2">
            <Select
              value={status}
              onValueChange={(nextStatus) =>
                onUpdateSearch({ status: nextStatus === "all" ? undefined : nextStatus })
              }
            >
              <SelectTrigger aria-label="Filter by status" className="min-h-10 w-full sm:h-9 sm:min-h-9">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                {BRAND_STATUS_OPTIONS.map((option) => (
                  <SelectItem key={option} value={option.toLowerCase()}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="min-w-0 md:col-span-3">
            <Select
              value={category}
              onValueChange={(nextCategory) =>
                onUpdateSearch({ category: nextCategory === "all" ? undefined : nextCategory })
              }
            >
              <SelectTrigger aria-label="Filter by category" className="min-h-10 w-full sm:h-9 sm:min-h-9">
                <SelectValue placeholder="All categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {categoryOptions.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="min-w-0 md:col-span-2">
            <Select
              value={clientFilter}
              onValueChange={(nextClient) =>
                onUpdateSearch({ client: nextClient === "all" ? undefined : nextClient })
              }
            >
              <SelectTrigger aria-label="Filter by client" className="min-h-10 w-full sm:h-9 sm:min-h-9">
                <SelectValue placeholder="All clients" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All clients</SelectItem>
                <SelectItem value="org">Organization brands</SelectItem>
                {clientOptions.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5 border-t pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <p aria-live="polite" className="text-xs text-muted-foreground">
              Showing{" "}
              <span className="font-medium text-foreground tabular-nums">{sort.sorted.length}</span>{" "}
              of <span className="font-medium text-foreground tabular-nums">{brands.length}</span>{" "}
              {brands.length === 1 ? "brand" : "brands"}
            </p>
            {hasActiveFilters && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={resetAllFilters}
                className="h-8 px-2 text-xs text-primary hover:text-primary"
              >
                <X className="size-3.5" />
                Clear filters
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select value={sortSelectValue} onValueChange={applySortSelect}>
              <SelectTrigger aria-label="Sort brands" className="h-9 w-44 text-xs">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="name:asc">Name (A–Z)</SelectItem>
                <SelectItem value="name:desc">Name (Z–A)</SelectItem>
                <SelectItem value="category:asc">Category (A–Z)</SelectItem>
                <SelectItem value="status:asc">Status</SelectItem>
                <SelectItem value="createdAt:desc">Newest first</SelectItem>
                <SelectItem value="createdAt:asc">Oldest first</SelectItem>
              </SelectContent>
            </Select>

            <div
              role="group"
              aria-label="Brand view mode"
              className="inline-flex rounded-md border bg-muted/50 p-0.5"
            >
              <Button
                type="button"
                size="sm"
                variant={view === "grid" ? "secondary" : "ghost"}
                aria-pressed={view === "grid"}
                onClick={() => onUpdateSearch({ view: "grid" })}
                className={cn(
                  "min-h-9 gap-1.5 px-2.5 text-xs",
                  view === "grid" && "bg-background text-foreground shadow-xs",
                )}
              >
                <LayoutGrid className="size-3.5" />
                Grid
              </Button>
              <Button
                type="button"
                size="sm"
                variant={view === "table" ? "secondary" : "ghost"}
                aria-pressed={view === "table"}
                onClick={() => onUpdateSearch({ view: "table" })}
                className={cn(
                  "min-h-9 gap-1.5 px-2.5 text-xs",
                  view === "table" && "bg-background text-foreground shadow-xs",
                )}
              >
                <TableIcon className="size-3.5" />
                Table
              </Button>
            </div>
          </div>
        </div>
      </section>

      {brands.length === 0 ? (
        <EmptyState
          title="No brands in your workspace yet"
          hint="Add a brand manually to start building your brand portfolio."
          action={
            <Button size="sm" onClick={openAddBrand}>
              <Plus className="size-3.5" />
              Add Brand
            </Button>
          }
        />
      ) : sort.sorted.length === 0 ? (
        <EmptyState
          title="No brands match these filters"
          hint="Clear the search or filters, or add a new brand to get started."
          action={
            <Button size="sm" variant="outline" onClick={resetAllFilters}>
              Clear filters
            </Button>
          }
        />
      ) : view === "grid" ? (
        <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {sort.sorted.map((brand) => {
            const client = brand.clientId ? clients.find((c) => c.id === brand.clientId) : null;
            const subtitle = brand.category || "No category set";
            const isOrgBrand = brand.isOrganizationBrand;

            return (
              <article
                key={brand.id}
                className="flex min-w-0 flex-col justify-between gap-4 rounded-lg border bg-card p-4 transition hover:border-primary/40 sm:p-5"
              >
                <div className="min-w-0 space-y-3.5">
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <Link
                      to="/brands/$brandId"
                      params={{ brandId: brand.id }}
                      className="group flex min-w-0 flex-1 items-start gap-2.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <ClientDot color={brand.logoUrl || "var(--primary)"} name={brand.name} />
                      <span className="min-w-0">
                        <span className="block break-words text-base font-semibold leading-snug group-hover:underline">
                          {brand.name}
                        </span>
                        <span className="mt-0.5 block break-words text-xs text-muted-foreground">
                          {subtitle}
                        </span>
                      </span>
                    </Link>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <StatusBadge
                        status={brand.status as "Active" | "Onboarding" | "Paused" | "Churn risk"}
                        className={getBrandStatusBadge(brand.status as BrandStatus)}
                      />
                      {isOrgBrand && (
                        <Badge variant="secondary" className="gap-1 text-[10px]">
                          <Building2 className="size-2.5" />
                          Org
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    {client && (
                      <span className="flex min-w-0 items-center gap-1.5">
                        <Avatar name={client.name} className="size-6 text-[10px]" />
                        <span className="truncate font-medium text-foreground/90">{client.name}</span>
                      </span>
                    )}
                    {!client && !isOrgBrand && (
                      <span className="text-muted-foreground">Unassigned client</span>
                    )}
                    {brand.website && (
                      <span className="truncate font-mono text-[11px]">{brand.website}</span>
                    )}
                  </div>

                  <p className="text-sm text-muted-foreground line-clamp-2">{brand.description || "No description provided"}</p>

                  <dl className="grid grid-cols-2 gap-2.5 rounded-md bg-secondary/40 p-3">
                    <div className="min-w-0">
                      <dt className="text-[11px] text-muted-foreground">Status</dt>
                      <dd className="mt-0.5 text-sm font-semibold">
                        <Badge className={getBrandStatusBadge(brand.status as BrandStatus)}>{brand.status}</Badge>
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[11px] text-muted-foreground">Category</dt>
                      <dd className="mt-0.5 text-sm font-semibold">{brand.category || "—"}</dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[11px] text-muted-foreground">Created</dt>
                      <dd className="mt-0.5 text-sm font-semibold tabular-nums">
                        {new Date(brand.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[11px] text-muted-foreground">Updated</dt>
                      <dd className="mt-0.5 text-sm font-semibold tabular-nums">
                        {new Date(brand.updatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </dd>
                    </div>
                  </dl>

                  {brand.brandWorkspaceId && (
                    <Badge variant="outline" className="gap-1 w-fit text-[11px]">
                      <Archive className="size-2.5" />
                      Linked to Brand OS
                    </Badge>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t pt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    className="min-h-10 flex-1 sm:min-h-9"
                    asChild
                  >
                    <Link to="/brands/$brandId" params={{ brandId: brand.id }}>
                      View Brand
                      <ArrowUpRight className="size-3.5" />
                    </Link>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="min-h-10 sm:min-h-9"
                    aria-label={`Edit ${brand.name}`}
                    onClick={() => openEditBrand(brand)}
                  >
                    <ListPlus className="size-3.5" />
                    Edit
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="min-w-0 rounded-lg border bg-card">
          <p
            id="brands-table-scroll-help"
            className="border-b px-4 py-2.5 text-xs text-muted-foreground"
          >
            Scroll horizontally to view all brand columns. Keyboard users can focus the table
            region and use arrow keys.
          </p>
          <div
            role="region"
            aria-label="Brands directory table"
            aria-describedby="brands-table-scroll-help"
            tabIndex={0}
            className="overflow-x-auto overscroll-x-contain rounded-b-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
          >
            <Table className="min-w-[920px]">
              <TableHeader>
                <TableRow>
                  <SortHead k="name" label="Brand" s={sort} />
                  <SortHead k="status" label="Status" s={sort} />
                  <SortHead k="category" label="Category" s={sort} />
                  <TableHead>Client</TableHead>
                  <TableHead>Website</TableHead>
                  <SortHead k="createdAt" label="Created" s={sort} />
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sort.sorted.map((brand) => {
                  const client = brand.clientId ? clients.find((c) => c.id === brand.clientId) : null;
                  const isOrgBrand = brand.isOrganizationBrand;

                  return (
                    <TableRow key={brand.id}>
                      <TableCell>
                        <Link
                          to="/brands/$brandId"
                          params={{ brandId: brand.id }}
                          className="flex items-center gap-2.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <ClientDot color={brand.logoUrl || "var(--primary)"} name={brand.name} />
                          <span className="min-w-0">
                            <span className="block font-medium hover:underline">{brand.name}</span>
                            {isOrgBrand && (
                              <Badge variant="secondary" className="mt-1 text-[10px]">
                                <Building2 className="size-2.5" />
                                Organization Brand
                              </Badge>
                            )}
                          </span>
                        </Link>
                      </TableCell>
                      <TableCell>
                        <Badge className={getBrandStatusBadge(brand.status as BrandStatus)}>
                          {brand.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{brand.category || "—"}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {client ? (
                          <Link
                            to="/clients/$clientId"
                            params={{ clientId: client.id }}
                            className="font-medium hover:underline"
                          >
                            {client.name}
                          </Link>
                        ) : isOrgBrand ? (
                          <span className="text-muted-foreground">Organization (internal)</span>
                        ) : (
                          <span className="text-destructive">Unassigned</span>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap truncate max-w-40 font-mono text-[11px]">
                        {brand.website || "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap tabular-nums">
                        {new Date(brand.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-11 md:size-9"
                            aria-label={`View ${brand.name}`}
                            title={`View ${brand.name}`}
                            asChild
                          >
                            <Link to="/brands/$brandId" params={{ brandId: brand.id }}>
                              <ArrowUpRight className="size-4" />
                            </Link>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-11 md:size-9"
                            aria-label={`Edit ${brand.name}`}
                            title={`Edit ${brand.name}`}
                            onClick={() => openEditBrand(brand)}
                          >
                            <ListPlus className="size-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      <BrandDialog
        open={brandDialogOpen}
        onOpenChange={setBrandDialogOpen}
        {...(editingBrand ? { brand: editingBrand } : {})}
      />
    </div>
  );
}