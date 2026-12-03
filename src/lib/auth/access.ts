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
  "/brand/login",
  "/brand/register",
  "/brand/forgot-password",
  "/reset-password",
  "/brand/reset-password",
]);

export function isPublicAuthPath(path: string) {
  return PUBLIC_AUTH_PATHS.has(path);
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
