export const DEMO_AGENCY_ID = 'd3e00000-0000-4000-8000-000000000001';
export const DEMO_ROLES = [
  { slug: 'owner', label: 'Agency Owner', department: 'Leadership' },
  { slug: 'admin', label: 'Agency Admin', department: 'Operations' },
  { slug: 'manager', label: 'Manager', department: 'Management' },
  { slug: 'marketer', label: 'Performance Marketer', department: 'Marketing' },
  { slug: 'designer', label: 'Designer', department: 'Creative' },
  { slug: 'seo', label: 'SEO Specialist', department: 'SEO' },
] as const;
/** Agency Admin and SEO Specialist are retired: their accounts and history stay, but they are no longer offered or signed in. */
export const RETIRED_DEMO_SLUGS = ['admin', 'seo'] as const;
export const ACTIVE_DEMO_ROLES = DEMO_ROLES.filter(r => !(RETIRED_DEMO_SLUGS as readonly string[]).includes(r.slug));
export type DemoSlug = (typeof DEMO_ROLES)[number]['slug'];
export const demoEmail = (slug: DemoSlug) => `${slug}@agencyos.demo`;
export function isDemoSlug(value: unknown): value is DemoSlug {
  return DEMO_ROLES.some(role => role.slug === value);
}
/** Every active role, Agency Owner included, is offered on the sign-in page at the user's request (shared demo agency only). */
export const PUBLIC_DEMO_ROLES = ACTIVE_DEMO_ROLES;
/** Demo roles that also see the sample Brand workspace. */
export const BRAND_DEMO_SLUGS = ['owner', 'manager'] as const;
export function isPublicDemoSlug(value: unknown): value is DemoSlug {
  return PUBLIC_DEMO_ROLES.some(r => r.slug === value);
}
export function isActiveDemoSlug(value: unknown): value is DemoSlug {
  return ACTIVE_DEMO_ROLES.some(role => role.slug === value);
}
export function demoHome(slug: DemoSlug) {
  return slug === 'owner' ? '/' : '/workspace';
}
/** Pages every active member can open, including Communication Hub and the AI Assistant. */
export const MEMBER_SHARED_PAGES = ['/agency-login', '/workspace', '/team-dashboard', '/team-tasks', '/team-projects', '/team-calendar', '/logs', '/communication', '/ai'];
export function demoPageAllowed(path: string, slug: DemoSlug) {
  if (!isActiveDemoSlug(slug)) return path === '/agency-login';
  if (path === '/brand' || path.startsWith('/brand/')) return (BRAND_DEMO_SLUGS as readonly string[]).includes(slug);
  if (slug === 'owner') return true;
  if (MEMBER_SHARED_PAGES.includes(path)) return true;
  if (['manager','marketer'].includes(slug) && (path === '/my-marketing' || path.startsWith('/my-marketing/'))) return true;
  if (['marketer','manager'].includes(slug) && ['/campaigns','/performance','/reports','/clients'].includes(path)) return true;
  return false;
}
