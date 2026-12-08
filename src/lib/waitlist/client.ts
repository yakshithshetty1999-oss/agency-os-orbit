import type {
  AccessRequestEventRow,
  AccessRequestRow,
  IdentityCacheRow,
  PlatformAdminRow,
} from "./types";

/** access_requests, access_request_events, platform_admins and
 * access_request_identity_cache are created by migration 0030, which has not been
 * applied to the live database yet, so they are not part of the generated Database
 * type. These wrappers give the waitlist code a typed surface without editing the
 * generated file. */

export type QueryResult<Row> = {
  data: Row[] | Row | null;
  error: { message: string } | null;
};

export interface QueryBuilder<Row> extends PromiseLike<QueryResult<Row>> {
  select(columns?: string): QueryBuilder<Row>;
  eq(column: string, value: string): QueryBuilder<Row>;
  neq(column: string, value: string): QueryBuilder<Row>;
  in(column: string, values: string[]): QueryBuilder<Row>;
  order(column: string, options?: { ascending?: boolean }): QueryBuilder<Row>;
  limit(count: number): QueryBuilder<Row>;
  single(): PromiseLike<{ data: Row | null; error: { message: string } | null }>;
  maybeSingle(): PromiseLike<{ data: Row | null; error: { message: string } | null }>;
  insert(values: Partial<Row> | Partial<Row>[]): PromiseLike<{ data: Row[] | null; error: { message: string } | null }>;
  upsert(values: Partial<Row>, options?: { onConflict?: string }): PromiseLike<{ data: Row[] | null; error: { message: string } | null }>;
  update(values: Partial<Row>): QueryBuilder<Row>;
  delete(): QueryBuilder<Row>;
  then<TResult1 = QueryResult<Row>, TResult2 = never>(
    onfulfilled?: ((value: QueryResult<Row>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): PromiseLike<TResult1 | TResult2>;
}

type RawClient = { from(table: string): unknown };

export function accessRequests(client: unknown): QueryBuilder<AccessRequestRow> {
  return (client as RawClient).from("access_requests") as QueryBuilder<AccessRequestRow>;
}

export function accessRequestEvents(client: unknown): QueryBuilder<AccessRequestEventRow> {
  return (client as RawClient).from("access_request_events") as QueryBuilder<AccessRequestEventRow>;
}

export function platformAdmins(client: unknown): QueryBuilder<PlatformAdminRow> {
  return (client as RawClient).from("platform_admins") as QueryBuilder<PlatformAdminRow>;
}

export function identityCache(client: unknown): QueryBuilder<IdentityCacheRow> {
  return (client as RawClient).from("access_request_identity_cache") as QueryBuilder<IdentityCacheRow>;
}
