export const DEMO_AGENCY_ID = 'd3e00000-0000-4000-8000-000000000001';
export const DEMO_ROLES = [
  { slug: 'owner', label: 'Agency Owner', department: 'Leadership' },
  { slug: 'admin', label: 'Agency Admin', department: 'Operations' },
  { slug: 'manager', label: 'Manager', department: 'Management' },
  { slug: 'marketer', label: 'Performance Marketer', department: 'Marketing' },
  { slug: 'designer', label: 'Designer', department: 'Creative' },
  { slug: 'seo', label: 'SEO Specialist', department: 'SEO' },
] as const;
export type DemoSlug = (typeof DEMO_ROLES)[number]['slug'];
export const demoEmail = (slug: DemoSlug) => `${slug}@agencyos.demo`;
export function isDemoSlug(value: unknown): value is DemoSlug {
  return DEMO_ROLES.some(role => role.slug === value);
}
export function demoHome(slug: DemoSlug) {
  return slug === 'owner' || slug === 'admin' ? '/' : '/workspace';
}
export function demoPageAllowed(path: string, slug: DemoSlug) {
  const shared = ['/agency-login', '/workspace', '/team-dashboard', '/team-tasks', '/team-projects', '/team-calendar', '/logs'];
  if (shared.includes(path)) return true;
  if (['owner', 'admin'].includes(slug) && ['/', '/clients', '/campaigns', '/performance', '/reports', '/profile', '/team-members'].includes(path)) return true;
  if (slug === 'manager' && path === '/team-members') return false;
  if (['owner','admin','manager','marketer','seo'].includes(slug) && (path === '/my-marketing' || path.startsWith('/my-marketing/'))) return true;
  if (['marketer','seo','manager'].includes(slug) && ['/campaigns','/performance','/reports','/clients'].includes(path)) return true;
  return false;
}
