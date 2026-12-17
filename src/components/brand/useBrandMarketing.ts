import { useMemo } from "react";
import { useBrand } from "./useBrand";
import { useDemo } from "@/lib/demo/store";
import type { Brand } from "@/lib/demo/brandData";

/**
 * Canonical brand resolution for Brand Marketing.
 * Resolves the active Brand OS workspace to the corresponding Brand record
 * using the explicit brandWorkspaceId relationship.
 * Returns the actual Brand.id (e.g., "b1") only after successful validation.
 * Returns null/invalid if resolution fails - never silently selects another Brand.
 */
export function useBrandMarketing() {
  const { workspace, role } = useBrand();
  const { brands } = useDemo();

  // Expected agency ID for organization isolation (from demo brand data)
  const EXPECTED_AGENCY_ID = "d3e00000-0000-4000-8000-000000000001";

  const brand = useMemo(() => {
    // Only resolve by explicit brandWorkspaceId relationship
    const brandByWorkspace = brands.find((b) => b.brandWorkspaceId === workspace.id);
    if (!brandByWorkspace) {
      return null;
    }

    // Verify the brand belongs to the active organization
    if (brandByWorkspace.agencyId !== EXPECTED_AGENCY_ID) {
      return null;
    }

    return brandByWorkspace;
  }, [workspace, brands]);

  const isArchived = brand?.status === "Archived";
  const isValid = !!brand;

  return {
    brand,
    brandId: brand?.id ?? null,
    brandName: brand?.name ?? null,
    isArchived,
    isValid,
    workspace,
    role,
  };
}

/**
 * Hook for components that need to filter by brand and handle missing/invalid brands gracefully.
 * Returns null brandId if no valid brand is found.
 */
export function useBrandMarketingSafe() {
  const { brandId, isValid, isArchived, brand, workspace, role } = useBrandMarketing();

  return {
    brandId: isValid ? brandId : null,
    isValid,
    isArchived,
    brand,
    workspace,
    role,
  };
}

export type BrandMarketingContext = ReturnType<typeof useBrandMarketing>;
export type BrandMarketingSafeContext = ReturnType<typeof useBrandMarketingSafe>;