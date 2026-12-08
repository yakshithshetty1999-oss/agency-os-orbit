import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const migration = readFileSync(
  resolve(root, "drizzle/migrations/0030_access_requests_waitlist.sql"),
  "utf8",
);
const journal = JSON.parse(
  readFileSync(resolve(root, "drizzle/migrations/meta/_journal.json"), "utf8"),
) as { entries: { idx: number; tag: string }[] };
const bootstrap = readFileSync(
  resolve(root, "drizzle/migrations/BOOTSTRAP_platform_admin.sql"),
  "utf8",
);

const TABLES = [
  "platform_admins",
  "access_requests",
  "access_request_events",
  "access_request_identity_cache",
  "access_request_rate_limit_secret",
];

const TABLES_WITH_INDEX = [
  "access_requests",
  "access_request_events",
  "access_request_identity_cache",
];

function blockOf(name: string) {
  const start = migration.indexOf(`CREATE TABLE public.${name}`);
  if (start === -1) return "";
  const end = migration.indexOf(");", start);
  return migration.slice(start, end === -1 ? start : end);
}

function firstIndexOf(needle: string) {
  return migration.indexOf(needle);
}

describe("migration 0030 schema", () => {
  it("creates every table before any index on it", () => {
    for (const table of TABLES) {
      const tableAt = firstIndexOf(`CREATE TABLE public.${table}`);
      expect(tableAt, `table ${table} must exist`).toBeGreaterThan(-1);
    }
    for (const table of TABLES_WITH_INDEX) {
      const tableAt = firstIndexOf(`CREATE TABLE public.${table}`);
      const indexAt = firstIndexOf(`ON public.${table}`);
      expect(indexAt, `index on ${table} must exist`).toBeGreaterThan(-1);
      expect(indexAt, `index on ${table} must come after the table`).toBeGreaterThan(tableAt);
    }
  });

  it("defines the audit table with a closed set of event types", () => {
    expect(migration).toMatch(/CREATE TABLE public\.access_request_events/);
    expect(migration).toMatch(/event_type text NOT NULL/);
    for (const event of [
      "request_submitted",
      "request_approved",
      "request_rejected",
      "request_kept_pending",
      "admin_note_updated",
      "account_provisioned",
    ]) {
      expect(migration).toContain(`'${event}'`);
    }
    expect(migration).toMatch(/request_id uuid NOT NULL REFERENCES public\.access_requests\(id\) ON DELETE CASCADE/);
    expect(migration).toMatch(/actor_id uuid REFERENCES auth\.users\(id\) ON DELETE SET NULL/);
  });

  it("keeps the audit constraints on the audit table", () => {
    const events = blockOf("access_request_events");
    const requests = blockOf("access_requests");
    for (const constraint of [
      "access_request_events_type_check",
      "access_request_events_previous_status_check",
      "access_request_events_new_status_check",
      "access_request_events_product_check",
      "access_request_events_brand_role_check",
    ]) {
      expect(events, `${constraint} belongs to access_request_events`).toContain(constraint);
      expect(requests, `${constraint} must not be on access_requests`).not.toContain(constraint);
    }
  });

  it("uses only valid SQL comments", () => {
    const offenders = migration.split(/\r?\n/).filter((line) => line.trim().startsWith("//"));
    expect(offenders).toEqual([]);
  });

  it("revokes the broad default privileges for anon and authenticated", () => {
    for (const table of TABLES) {
      expect(migration).toContain(
        `REVOKE ALL ON public.${table} FROM PUBLIC, anon, authenticated;`,
      );
    }
  });

  it("grants only the minimum select privilege to authenticated", () => {
    expect(migration).toContain("GRANT SELECT ON public.access_requests TO authenticated;");
    expect(migration).toContain("GRANT SELECT ON public.access_request_events TO authenticated;");
    expect(migration).not.toMatch(/GRANT (INSERT|UPDATE|DELETE)[^;]*TO authenticated/);
    expect(migration).not.toMatch(/GRANT[^;]*TO anon;/);
  });

  it("keeps the service role grants on the server side", () => {
    for (const table of TABLES) {
      expect(migration).toContain(`GRANT ALL ON public.${table} TO service_role;`);
    }
  });

  it("enables row level security on every new table", () => {
    for (const table of TABLES) {
      expect(migration).toContain(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`);
    }
  });

  it("has no direct client write policy for the waitlist tables", () => {
    expect(migration).not.toMatch(/FOR (INSERT|UPDATE|DELETE) TO (anon|authenticated)/);
    expect(migration).not.toMatch(/GRANT[^;]*TRUNCATE/);
  });

  it("authorises with platform administrators only", () => {
    expect(migration).toMatch(/CREATE TABLE public\.platform_admins/);
    expect(migration).toMatch(/user_id uuid PRIMARY KEY REFERENCES auth\.users\(id\) ON DELETE CASCADE/);
    expect(migration).toMatch(/CREATE OR REPLACE FUNCTION public\.is_platform_admin\(\)/);
    expect(migration).toMatch(/SECURITY DEFINER/);
    expect(migration).toMatch(/SET search_path = ''/);
    expect(migration).toContain(
      "REVOKE ALL ON FUNCTION public.is_platform_admin() FROM PUBLIC, anon, authenticated;",
    );
    expect(migration).toContain(
      "GRANT EXECUTE ON FUNCTION public.is_platform_admin() TO authenticated;",
    );
    expect(migration).toContain("USING (public.is_platform_admin());");
  });

  it("no longer treats an agency owner as a platform administrator", () => {
    expect(migration).not.toContain("is_agency_owner");
    expect(migration).not.toMatch(/agency_members/);
    expect(migration).not.toMatch(/agency_roles/);
  });

  it("never seeds a platform administrator", () => {
    expect(migration).not.toMatch(/INSERT INTO public\.platform_admins/);
    expect(migration).not.toMatch(/INSERT INTO public\.access_request_identity_cache/);
  });

  it("keeps the historical references free of blocking foreign keys", () => {
    const requests = blockOf("access_requests");
    // reviewed_by and provisioned_user_id are history: a deleted Auth user must not
    // break or block the approval record of an application.
    expect(requests).toMatch(/reviewed_by uuid,/);
    expect(requests).toMatch(/provisioned_user_id uuid,/);
    expect(requests).not.toMatch(/reviewed_by uuid REFERENCES/);
    expect(requests).not.toMatch(/provisioned_user_id uuid REFERENCES/);
  });

  it("normalises the identity cache email", () => {
    expect(blockOf("access_request_identity_cache")).toContain(
      "access_request_identity_cache_email_check",
    );
  });

  it("keeps the rate limit secret inside the database", () => {
    const secret = blockOf("access_request_rate_limit_secret");
    expect(secret).toContain("secret text NOT NULL");
    expect(migration).toMatch(/INSERT INTO public\.access_request_rate_limit_secret/);
    expect(migration).not.toMatch(/GRANT[^;]*access_request_rate_limit_secret[^;]*TO (anon|authenticated)/);
  });
});

describe("migration 0030 submission function", () => {
  const submitBlock = migration.slice(
    firstIndexOf("CREATE OR REPLACE FUNCTION public.submit_access_request"),
  );

  it("only creates a pending application", () => {
    expect(submitBlock).toMatch(/INSERT INTO public\.access_requests/);
    expect(submitBlock).not.toMatch(/auth\.users/);
    expect(submitBlock).not.toMatch(/INSERT INTO public\.profiles/);
    expect(submitBlock).not.toMatch(/agency_members/);
    expect(submitBlock).not.toMatch(/brand_members/);
    expect(submitBlock).not.toMatch(/brand_workspaces/);
    expect(submitBlock).not.toMatch(/password/i);
  });

  it("answers with a generic acknowledgement and never with an application id", () => {
    expect(submitBlock).toMatch(/RETURNS boolean/);
    expect(submitBlock).not.toMatch(/RETURNS uuid/);
    expect(submitBlock).not.toContain("RETURN v_id");
    expect(submitBlock).toContain("RETURN true;");
  });

  it("keeps duplicate submissions privacy preserving", () => {
    expect(submitBlock).toContain(
      "ON CONFLICT (normalized_email) WHERE status = 'pending' DO NOTHING",
    );
    expect(submitBlock).not.toContain("duplicate_request");
    expect(submitBlock).not.toMatch(/SELECT id INTO v_id/);
  });

  it("stores the explanation only for the Other challenge", () => {
    expect(submitBlock).toContain(
      "CASE WHEN v_challenge = 'Other' THEN nullif(v_other, '') ELSE NULL END",
    );
    expect(blockOf("access_requests")).toContain("access_requests_other_challenge_check");
  });

  it("validates every field and rate limits the waitlist", () => {
    expect(submitBlock).toContain("invalid_input: Enter your full name.");
    expect(submitBlock).toContain("invalid_input: Enter a valid email address.");
    expect(submitBlock).toContain("invalid_input: Choose how you plan to use OR-E.");
    expect(submitBlock).toContain("Tell us briefly what the challenge is.");
    expect(submitBlock).toContain("rate_limited:");
    expect(submitBlock).toContain("interval '1 hour'");
    expect(submitBlock).toContain("interval '24 hours'");
    expect(submitBlock).toContain("submitter_ip_hash");
  });

  it("never fingerprints a missing address and keys the fingerprint", () => {
    // The old md5(coalesce(..., '')) produced one shared, non empty hash for every
    // request without metadata.
    expect(migration).not.toMatch(/md5\(coalesce\(/);
    expect(submitBlock).toContain("IF v_raw_ip <> '' THEN");
    expect(submitBlock).toContain("extensions.hmac(v_raw_ip, v_secret || ':ip', 'sha256')");
    expect(submitBlock).toContain("'hex'");
    expect(submitBlock).toContain("FROM public.access_request_rate_limit_secret");
  });

  it("serialises the counter check and the insert", () => {
    expect(submitBlock).toContain("pg_advisory_xact_lock");
  });

  it("grants the function to anon and authenticated only", () => {
    expect(submitBlock).toContain(
      "REVOKE ALL ON FUNCTION public.submit_access_request(text, text, text, text, text, text) FROM PUBLIC, anon, authenticated;",
    );
    expect(submitBlock).toContain(
      "GRANT EXECUTE ON FUNCTION public.submit_access_request(text, text, text, text, text, text) TO anon, authenticated;",
    );
  });
});

describe("migration journal and bootstrap", () => {
  it("keeps exactly one journal entry for 0030", () => {
    const entries = journal.entries.filter(
      (entry) => entry.tag === "0030_access_requests_waitlist",
    );
    expect(entries).toHaveLength(1);
    expect(entries[0]?.idx).toBe(30);
  });

  it("keeps the bootstrap outside the journal and commented out", () => {
    expect(
      journal.entries.filter((entry) => entry.tag.toLowerCase().includes("bootstrap")),
    ).toHaveLength(0);
    const executable = bootstrap
      .split(/\r?\n/)
      .filter((line) => /INSERT INTO public\.platform_admins/i.test(line))
      .filter((line) => !line.trim().startsWith("--"));
    expect(executable).toEqual([]);
    expect(bootstrap).toContain("auth.users");
    expect(bootstrap).toMatch(/not a migration/i);
  });
});

describe("rollback plan", () => {
  const rollback = readFileSync(
    resolve(root, "drizzle/migrations/ROLLBACK_0030_access_requests_waitlist.sql"),
    "utf8",
  );

  it("is not registered as a migration", () => {
    expect(
      journal.entries.filter((entry) => entry.tag.toLowerCase().includes("rollback")),
    ).toHaveLength(0);
  });

  it("removes only the objects created by 0030", () => {
    for (const object of [
      "public.submit_access_request",
      "public.is_platform_admin",
      "public.access_request_events",
      "public.access_request_identity_cache",
      "public.access_request_rate_limit_secret",
      "public.access_requests",
      "public.platform_admins",
    ]) {
      expect(rollback).toContain(object);
    }
    expect(rollback).not.toMatch(/DROP TABLE[^;]*\b(auth\.|profiles|agency_members|brand_members)/);
  });

  it("drops the functions before the tables", () => {
    const functionAt = rollback.indexOf("DROP FUNCTION IF EXISTS public.submit_access_request");
    const tableAt = rollback.indexOf("DROP TABLE IF EXISTS public.access_request_events");
    expect(functionAt).toBeGreaterThan(-1);
    expect(tableAt).toBeGreaterThan(functionAt);
  });

  it("drops the corrected function signature", () => {
  expect(rollback).toMatch(
    /public\.submit_access_request\s*\(\s*text\s*,\s*text\s*,\s*text\s*,\s*text\s*,\s*text\s*,\s*text\s*\)/,
  );
});
});
