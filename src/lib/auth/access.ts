export type AgencyAccess = {
  id: string;
  name: string;
  role: string;
  permissions: string[];
};

export type BrandAccess = {
  id: string;
  name: string;
  role: "Brand Owner" | "Brand Manager";
};

export type WorkspaceAccess = {
  agencies: AgencyAccess[];
  brands: BrandAccess[];
};

const PUBLIC_AUTH_PATHS = new Set([
  "/login",
  "/agency-login",
  "/account-setup",
  "/brand/login",
  "/brand/register",
  "/brand/forgot-password",
  "/reset-password",
  "/brand/reset-password",
  "/product",
  "/about",
  "/contact",
]);

export function isPublicAuthPath(path: string) {
  return PUBLIC_AUTH_PATHS.has(path);
}

/** A signed-in account that has no workspace membership yet must request access first, so a
 * brand new identity (for example a first OAuth sign-in) never receives application access
 * without an Agency Owner approving it. */
export function brandSignInDestination(access: WorkspaceAccess): "/brand/onboarding" | "/account-setup" {
  return access.brands.length || access.agencies.length ? "/brand/onboarding" : "/account-setup";
}

/** The authorised Agency Owner. Used to show owner-only surfaces; the server functions always
 * re-check this membership server side. */
export function isAgencyOwner(access: WorkspaceAccess): boolean {
  return access.agencies.some(
    (agency) => agency.role === "Agency Owner" || agency.permissions.includes("team.manage"),
  );
}

export function isBrandPath(path: string) {
  return path === "/brand" || path.startsWith("/brand/") || path === "/reset-password";
}

export function canOpenProduct(path: string, access: WorkspaceAccess) {
  if (path === "/brand/onboarding") return true;
  return isBrandPath(path) ? access.brands.length > 0 : access.agencies.length > 0;
}

export function authorisedHome(access: WorkspaceAccess, preferred: "agency" | "brand" = "agency") {
  if (preferred === "brand" && access.brands.length) return "/brand/dashboard";
  if (access.agencies.length) return "/";
  if (access.brands.length) return "/brand/dashboard";
  return "/brand/onboarding";
}

export function canSwitchTo(product: "agency" | "brand", access: WorkspaceAccess) {
  return product === "agency" ? access.agencies.length > 0 : access.brands.length > 0;
}
