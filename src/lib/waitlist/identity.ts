/** Reliable server-side lookup of an existing Supabase Auth identity.
 *
 * The previous implementation scanned at most five pages of 200 users (1000 records)
 * and treated "not in the first pages" as "does not exist". That could invite an
 * existing applicant a second time. This module walks the Auth user list to its real
 * end, and fails closed whenever the answer is uncertain: an uncertain lookup never
 * results in an invitation. */

export type AuthUserLike = { id: string; email?: string | null };

export type ListUsersResult = {
  data: { users: AuthUserLike[] } | null;
  error: { message: string } | null;
};

export type ListUsersPage = (args: { page: number; perPage: number }) => PromiseLike<ListUsersResult>;

export class IdentityLookupError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "IdentityLookupError";
  }
}

export const IDENTITY_LOOKUP_PAGE_SIZE = 200;
/** 500 pages of 200 users is 100k identities; beyond that the lookup is not trusted. */
export const IDENTITY_LOOKUP_MAX_PAGES = 500;
export const IDENTITY_LOOKUP_TIMEOUT_MS = 15_000;

export function normaliseIdentityEmail(email: string): string {
  return email.trim().toLowerCase();
}

async function withTimeout<T>(promise: PromiseLike<T>, ms: number, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new IdentityLookupError(message)), ms);
    Promise.resolve(promise).then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export type IdentityLookupOptions = {
  perPage?: number;
  maxPages?: number;
  timeoutMs?: number;
};

/** Returns the Auth user id for an email, or null when the address truly has no account. */
export async function findAuthUserByEmail(
  email: string,
  listUsers: ListUsersPage,
  options: IdentityLookupOptions = {},
): Promise<{ id: string } | null> {
  const target = normaliseIdentityEmail(email);
  if (!target) return null;

  const perPage = options.perPage ?? IDENTITY_LOOKUP_PAGE_SIZE;
  const maxPages = options.maxPages ?? IDENTITY_LOOKUP_MAX_PAGES;
  const timeoutMs = options.timeoutMs ?? IDENTITY_LOOKUP_TIMEOUT_MS;

  for (let page = 1; page <= maxPages; page += 1) {
    let result: ListUsersResult;
    try {
      result = await withTimeout(
        listUsers({ page, perPage }),
        timeoutMs,
        "The identity lookup timed out. No invitation was sent.",
      );
    } catch (error) {
      if (error instanceof IdentityLookupError) throw error;
      const reason = error instanceof Error ? error.message : "unknown error";
      throw new IdentityLookupError(
        `The identity lookup failed: ${reason}. No invitation was sent.`,
      );
    }

    if (result.error) {
      throw new IdentityLookupError(
        `The identity lookup failed: ${result.error.message}. No invitation was sent.`,
      );
    }
    if (!result.data) {
      throw new IdentityLookupError(
        "The identity lookup returned no result. No invitation was sent.",
      );
    }

    const users = result.data.users ?? [];
    const match = users.find((user) => normaliseIdentityEmail(user.email ?? "") === target);
    if (match) return { id: match.id };
    if (users.length < perPage) return null;
  }

  throw new IdentityLookupError(
    "The identity lookup could not be completed for this address. No invitation was sent. Try again later.",
  );
}
