/** The waitlist is a platform-wide OR-E resource. Only the OR-E platform administrators
 * listed in public.platform_admins may read or change an application. Being the owner
 * of an agency is deliberately not enough: an agency owner has no business reading
 * another applicant's personal information. */

export const PLATFORM_ADMIN_REQUIRED_MESSAGE =
  "Only an OR-E platform administrator can review access requests.";

export const PLATFORM_ADMIN_NOT_CONFIGURED_MESSAGE =
  "The OR-E platform administrator list is not available yet. Ask the database owner to apply migration 0030.";

export type PlatformAdminRecord = { user_id: string };

/** True only for the session user that is listed as a platform administrator. */
export function isPlatformAdmin(record: PlatformAdminRecord | null | undefined, userId: string): boolean {
  return Boolean(record && record.user_id === userId);
}

/** Fails closed: without an explicit authorisation result nothing is allowed. */
export function assertPlatformAdmin(granted: boolean): void {
  if (!granted) throw new Error(PLATFORM_ADMIN_REQUIRED_MESSAGE);
}
