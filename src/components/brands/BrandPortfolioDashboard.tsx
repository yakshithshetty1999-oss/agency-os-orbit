import { useMemo, useState } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import {
  Archive,
  ArrowRight,
  ArrowUpRight,
  Building2,
  Calendar,
  CalendarDays,
  DollarSign,
  Filter,
  LayoutDashboard,
  PieChart,
  Search,
  Tag,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import {
  Kpi,
  PageHeader,
  StatusBadge,
  ClientDot,
  Avatar,
  EmptyState,
  Bar,
  DemoBadge,
} from "@/components/app/ui-bits";
import { BrandDialog } from "./BrandDialog";
import { useDemo } from "@/lib/demo/store";
import {
  type Brand,
  type BrandStatus,
  BRAND_STATUSES,
  BRAND_CATEGORIES,
  getBrandStatusBadge,
} from "@/lib/demo/brandData";
import { inr, num, pct, fmtDate } from "@/lib/format";
import {
  summarizeBrandPortfolio,
  filterBrands,
  collectBrandCategories,
  collectBrandClients,
  isOrgBrand,
  getBrandClientName,
} from "@/lib/demo/brandMetrics";
import { cn } from "@/lib/utils";

export interface BrandPortfolioSearchParams {
  query?: string | undefined;
  status?: string | undefined;
  category?: string | undefined;
  client?: string | undefined;
  dateFrom?: string | undefined;
  dateTo?: string | undefined;
}

export function BrandPortfolioDashboard() {
  const navigate = useNavigate({ from: "/brands/dashboard/" });
  // Use route's useSearch for proper typing - requires route to have validateSearch
  const search = useSearch({ from: "/brands/dashboard/" });
  const { brands, clients, update } = useDemo();
  const [brandDialogOpen, setBrandDialogOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState<Brand | undefined>();

  const query = search.query || "";
  const status = search.status || "all";
  const category = search.category || "all";
  const client = search.client || "all";
  const dateFrom = search.dateFrom || "";
  const dateTo = search.dateTo || "";

  const categories = useMemo(() => collectBrandCategories(brands), [brands]);
  const clientOptions = useMemo(() => collectBrandClients(brands, clients), [brands, clients]);

  const filteredBrands = useMemo(() => {
    return filterBrands(brands, {
      query,
      status,
      category,
      client,
      clients,
    });
  }, [brands, query, status, category, client, clients]);

  const portfolioSummary = useMemo(
    () => summarizeBrandPortfolio(filteredBrands, clients),
    [filteredBrands, clients],
  );

  const updateSearch = (patch: Partial<BrandPortfolioSearchParams> | ((prev: BrandPortfolioSearchParams) => BrandPortfolioSearchParams)) => {
    void navigate({
      to: "/brands/dashboard",
      search: (prev) => {
        if (typeof patch === "function") {
          return patch(prev);
        }
        const next: BrandPortfolioSearchParams = { ...prev };
        Object.keys(patch).forEach((key) => {
          const typedKey = key as keyof BrandPortfolioSearchParams;
          const value = patch[typedKey];
          if (value === undefined || value === "") {
            delete next[typedKey];
          } else {
            next[typedKey] = value;
          }
        });
        return next;
      },
      replace: true,
    });
  };

  const clearSearch = () => {
    void navigate({
      to: "/brands/dashboard",
      search: () => ({}),
      replace: true,
    });
  };

  const hasActiveFilters =
    query.trim().length > 0 ||
    status !== "all" ||
    category !== "all" ||
    client !== "all" ||
    dateFrom ||
    dateTo;

  const openAddBrand = () => {
    setEditingBrand(undefined);
    setBrandDialogOpen(true);
  };

  const openEditBrand = (brand: Brand) => {
    setEditingBrand(brand);
    setBrandDialogOpen(true);
  };

  const handleViewBrand = (brandId: string) => {
    void navigate({ to: `/brands/${brandId}` });
  };

  const handleOpenProfile = (brandId: string) => {
    void navigate({ to: `/brands/${brandId}` });
  };

  return (
    <div className="min-w-0">
      <PageHeader
        title="Brand Portfolio Dashboard"
        description="Overview of all brands in your organization. Track status, marketing performance, and financial metrics."
        actions={
          <>
            <Button size="sm" variant="outline" className="min-h-10" onClick={openAddBrand}>
              <Tag className="size-3.5" />
              Add Brand
            </Button>
          </>
        }
      />

      <section aria-label="Filter brands" className="mb-6 rounded-lg border bg-card p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative sm:col-span-2 lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => updateSearch({ query: e.target.value })}
              placeholder="Search brands, categories, clients, websites..."
              className="min-h-10 pl-9"
            />
            {query && (
              <button
                type="button"
                onClick={() => updateSearch({ query: "" })}
                className="absolute right-2 top-1/2 size-8 -translate-y-1/2 flex items-center justify-center text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <Select value={status} onValueChange={(v) => updateSearch((prev) => {
            const next = { ...prev };
            if (v === "all") {
              delete next.status;
            } else {
              next.status = v;
            }
            return next;
          })}>
            <SelectTrigger className="min-h-10">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {BRAND_STATUSES.map((s) => (
                <SelectItem key={s} value={s.toLowerCase()}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={category} onValueChange={(v) => updateSearch((prev) => {
            const next = { ...prev };
            if (v === "all") {
              delete next.category;
            } else {
              next.category = v;
            }
            return next;
          })}>
            <SelectTrigger className="min-h-10">
              <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {categories.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={client} onValueChange={(v) => updateSearch((prev) => {
            const next = { ...prev };
            if (v === "all") {
              delete next.client;
            } else {
              next.client = v;
            }
            return next;
          })}>
            <SelectTrigger className="min-h-10">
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

          <div className="flex gap-2 sm:col-span-2 lg:col-span-2">
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => updateSearch({ dateFrom: e.target.value })}
              placeholder="From date"
              className="min-h-10 flex-1"
            />
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => updateSearch({ dateTo: e.target.value })}
              placeholder="To date"
              className="min-h-10 flex-1"
            />
          </div>
        </div>

        {hasActiveFilters && (
          <div className="mt-4 flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              Showing {filteredBrands.length} of {brands.length} brands
            </p>
            <Button variant="ghost" size="sm" onClick={clearSearch}>
              <X className="size-3.5 mr-1" />
              Clear filters
            </Button>
          </div>
        )}
      </section>

      <section aria-label="Portfolio KPIs" className="mb-6">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <Kpi
            label="Total Brands"
            value={String(portfolioSummary.total)}
            hint={`${portfolioSummary.total} brands in portfolio`}
            icon={Tag}
            iconClassName="text-primary"
          />
          <Kpi
            label="Active Brands"
            value={String(portfolioSummary.active)}
            hint={`${portfolioSummary.active} active · ${portfolioSummary.onboarding} onboarding`}
            icon={LayoutDashboard}
            iconClassName="text-green-500"
            tag="Store"
          />
          <Kpi
            label="Paused"
            value={String(portfolioSummary.paused)}
            hint={portfolioSummary.paused > 0 ? "Brands on hold" : "No paused brands"}
            icon={Calendar}
            iconClassName="text-yellow-500"
          />
          <Kpi
            label="Archived"
            value={String(portfolioSummary.archived)}
            hint={portfolioSummary.archived > 0 ? "Brands in archive" : "No archived brands"}
            icon={Archive}
            iconClassName="text-gray-500"
          />
          <Kpi
            label="Org Brands"
            value={String(portfolioSummary.organizationBrands)}
            hint={`${portfolioSummary.clientBrands} client brands · ${portfolioSummary.organizationBrands} internal`}
            icon={Building2}
            iconClassName="text-purple-500"
            tag="Store"
          />
        </div>
      </section>

      <section aria-label="Marketing overview" className="mb-6">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi
            label="Brands w/ Workspace"
            value={String(portfolioSummary.brandsWithWorkspace)}
            hint={`${portfolioSummary.total - portfolioSummary.brandsWithWorkspace} without Brand OS link`}
            icon={PieChart}
            iconClassName="text-blue-500"
          />
          <Kpi
            label="Categories"
            value={String(Object.keys(portfolioSummary.byCategory).length)}
            hint={Object.entries(portfolioSummary.byCategory)
              .sort((a, b) => b[1] - a[1])
              .slice(0, 3)
              .map(([k, v]) => `${k}: ${v}`)
              .join(" · ") || "No categories"}
            icon={Tag}
            iconClassName="text-indigo-500"
          />
          <Kpi
            label="Clients Represented"
            value={String(Object.keys(portfolioSummary.byClient).length)}
            hint={Object.entries(portfolioSummary.byClient)
              .sort((a, b) => b[1] - a[1])
              .slice(0, 3)
              .map(([k, v]) => `${k}: ${v}`)
              .join(" · ") || "No clients"}
            icon={Users}
            iconClassName="text-orange-500"
          />
          <Kpi
            label="New This Quarter"
            value={String(
              filteredBrands.filter((b) => {
                const created = new Date(b.createdAt);
                const quarterStart = new Date();
                quarterStart.setMonth(quarterStart.getMonth() - 3);
                return created >= quarterStart;
              }).length
            )}
            hint="Brands created in last 90 days"
            icon={TrendingUp}
            iconClassName="text-emerald-500"
          />
        </div>
      </section>

      <section aria-label="Brand portfolio table" className="mb-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="ds-section-title font-semibold">Brand Portfolio</h2>
          <div className="flex items-center gap-2">
            <DemoBadge />
            <span className="text-xs text-muted-foreground">Demo data · not live financials</span>
          </div>
        </div>

        {filteredBrands.length === 0 ? (
          <EmptyState
            title={brands.length === 0 ? "No brands in portfolio" : "No brands match filters"}
            hint={
              brands.length === 0
                ? "Add your first brand to start building your portfolio."
                : "Try adjusting your filters or search terms."
            }
            action={
              brands.length === 0 ? (
                <Button size="sm" onClick={openAddBrand}>
                  <Tag className="size-3.5 mr-1" />
                  Add Brand
                </Button>
              ) : (
                <Button variant="outline" size="sm" onClick={clearSearch}>
                  Clear filters
                </Button>
              )
            }
          />
        ) : (
          <div className="rounded-lg border bg-card overflow-hidden">
            <div className="overflow-x-auto">
              <Table className="min-w-[1000px]">
                <TableHeader>
                  <TableRow>
                    <TableHead>Brand</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead className="hidden md:table-cell">Status</TableHead>
                    <TableHead className="hidden lg:table-cell">Workspace</TableHead>
                    <TableHead className="hidden xl:table-cell">Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredBrands.map((brand) => {
                    const clientName = getBrandClientName(brand, clients);
                    const isOrg = isOrgBrand(brand);

                    return (
                      <TableRow key={brand.id}>
                        <TableCell>
                          <Link
                            to="/brands/$brandId" params={{ brandId: brand.id }}
                            className="flex items-center gap-3 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <ClientDot color={brand.logoUrl || "var(--primary)"} name={brand.name} />
                            <div>
                              <p className="font-medium hover:underline">{brand.name}</p>
                              <p className="text-xs text-muted-foreground truncate max-w-[200px]">
                                {brand.description}
                              </p>
                            </div>
                          </Link>
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">
                          <Badge variant="secondary" className="text-xs">
                            {brand.category || "—"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {isOrg ? (
                            <Badge variant="secondary" className="gap-1 text-xs">
                              <Building2 className="size-3" />
                              Organization
                            </Badge>
                          ) : (
                            <Link
                              to="/clients/$clientId"
                              params={{ clientId: brand.clientId! }}
                              className="text-primary hover:underline"
                            >
                              {clientName}
                            </Link>
                          )}
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          <Badge className={getBrandStatusBadge(brand.status)}>
                            {brand.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden lg:table-cell">
                          {brand.brandWorkspaceId ? (
                            <Badge variant="outline" className="gap-1 text-xs">
                              <LayoutDashboard className="size-3" />
                              Linked
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground text-xs">—</span>
                          )}
                        </TableCell>
                        <TableCell className="hidden xl:table-cell text-muted-foreground text-xs">
                          {fmtDate(brand.createdAt)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-9"
                              onClick={() => handleOpenProfile(brand.id)}
                              aria-label={`View ${brand.name}`}
                            >
                              <ArrowUpRight className="size-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-9"
                              onClick={() => openEditBrand(brand)}
                              aria-label={`Edit ${brand.name}`}
                            >
                              <ArrowRight className="size-4" />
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

        <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
          <span>Showing {filteredBrands.length} of {brands.length} brands</span>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearSearch}>
              Clear filters
            </Button>
          )}
        </div>
      </section>

      <section aria-label="Category distribution" className="mb-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="ds-section-title font-semibold">Category Distribution</h2>
          <DemoBadge />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(portfolioSummary.byCategory)
            .sort((a, b) => b[1] - a[1])
            .map(([category, count]) => (
              <Card key={category} className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold">{category}</p>
                    <p className="text-2xl font-bold tabular-nums">{count}</p>
                  </div>
                  <Tag className="size-8 text-muted-foreground" />
                </div>
                <Bar value={portfolioSummary.total > 0 ? (count / portfolioSummary.total) * 100 : 0} />
              </Card>
            ))}
        </div>
      </section>

      <section aria-label="Client distribution" className="mb-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="ds-section-title font-semibold">Brands by Client</h2>
          <DemoBadge />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(portfolioSummary.byClient)
            .sort((a, b) => b[1] - a[1])
            .map(([clientName, count]) => (
              <Card key={clientName} className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold truncate">{clientName}</p>
                    <p className="text-2xl font-bold tabular-nums">{count}</p>
                  </div>
                  {clientName === "Organization (Internal)" ? (
                    <Building2 className="size-8 text-muted-foreground" />
                  ) : (
                    <Users className="size-8 text-muted-foreground" />
                  )}
                </div>
                <Bar value={portfolioSummary.total > 0 ? (count / portfolioSummary.total) * 100 : 0} />
              </Card>
            ))}
        </div>
      </section>

      <section aria-label="Recent activity" className="mb-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="ds-section-title font-semibold">Recent Brand Activity</h2>
          <DemoBadge />
        </div>
        <div className="space-y-3">
          {filteredBrands
            .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
            .slice(0, 5)
            .map((brand) => {
              const clientName = getBrandClientName(brand, clients);
              return (
                <Card key={brand.id} className="p-3 hover:bg-muted/30 transition-colors">
                  <Link
                    to="/brands/$brandId" params={{ brandId: brand.id }}
                    className="flex items-center gap-3"
                  >
                    <ClientDot color={brand.logoUrl || "var(--primary)"} name={brand.name} />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{brand.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {isOrgBrand(brand) ? "Organization brand" : clientName} · {brand.category}
                      </p>
                    </div>
                    <Badge className={getBrandStatusBadge(brand.status)}>{brand.status}</Badge>
                    <span className="text-xs text-muted-foreground">
                      Updated {fmtDate(brand.updatedAt)}
                    </span>
                    <ArrowRight className="size-4 text-muted-foreground" />
                  </Link>
                </Card>
              );
            })}
        </div>
      </section>

      <BrandDialog
        open={brandDialogOpen}
        onOpenChange={setBrandDialogOpen}
        {...(editingBrand ? { brand: editingBrand } : {})}
      />
    </div>
  );
}