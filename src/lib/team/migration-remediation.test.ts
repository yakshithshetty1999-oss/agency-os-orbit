import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const migration44 = readFileSync(
  resolve(root, "drizzle/migrations/0044_admin_lock_overload_remediation.sql"),
  "utf8",
);
const migration45 = readFileSync(
  resolve(root, "drizzle/migrations/0045_active_invitation_uniqueness.sql"),
  "utf8",
);
const journal = JSON.parse(
  readFileSync(resolve(root, "drizzle/migrations/meta/_journal.json"), "utf8"),
) as { entries: { idx: number; tag: string }[] };

function functionBlock(source: string, name: string) {
  const start = source.search(new RegExp(`CREATE (?:OR REPLACE )?FUNCTION public\\.${name}\\(`));
  if (start === -1) return "";
  const end = source.indexOf("$$;", start);
  return source.slice(start, end === -1 ? start : end);
}

describe("migration 0044 admin-lock overload remediation", () => {
  const lockHelper = functionBlock(migration44, "team_acquire_admin_lock");
  const roleGuard = functionBlock(migration44, "prevent_last_admin_role_change");

  it("registers migration 0044 once", () => {
    const entries = journal.entries.filter(
      (entry) => entry.tag === "0044_admin_lock_overload_remediation",
    );
    expect(entries).toHaveLength(1);
    expect(entries[0]?.idx).toBe(44);
  });

  it("leaves one two-argument helper with no default and drops only the one-argument overload", () => {
    expect(lockHelper).toContain("_agency_id uuid");
    expect(lockHelper).toContain("_role_id uuid");
    expect(lockHelper).not.toMatch(/_role_id\s+uuid\s+DEFAULT/i);
    expect(migration44).toContain("DROP FUNCTION public.team_acquire_admin_lock(uuid);");
    expect(migration44).not.toMatch(/DROP FUNCTION[^;]*CASCADE/i);
  });

  it("preserves agency-first advisory locking and role locking", () => {
    expect(lockHelper).toContain("md5(_agency_id::text)");
    expect(lockHelper).toContain("PERFORM pg_advisory_xact_lock(v_lock_key_1)");
    expect(lockHelper).toContain("IF _role_id IS NOT NULL THEN");
    expect(lockHelper).toContain("md5(_role_id::text)");
    expect(lockHelper).toContain("PERFORM pg_advisory_xact_lock(v_lock_key_2)");
    expect(lockHelper).toContain("SECURITY DEFINER");
    expect(lockHelper).toContain("SET search_path = pg_catalog, public");
    expect(migration44).toMatch(
      /REVOKE ALL ON FUNCTION public\.team_acquire_admin_lock\(uuid, uuid\)\s+FROM PUBLIC, anon, authenticated;/,
    );
  });

  it("grants helper EXECUTE only to owners of the four trigger functions", () => {
    expect(migration44).toContain("v_trigger_oids oid[] := ARRAY[");
    expect(migration44).toContain("to_regprocedure('public.prevent_last_admin_role_change()')");
    expect(migration44).toContain("to_regprocedure('public.prevent_last_admin_removal()')");
    expect(migration44).toContain("to_regprocedure('public.prevent_last_admin_role_deletion()')");
    expect(migration44).toContain("to_regprocedure('public.prevent_last_admin_role_downgrade()')");
    expect(migration44).toMatch(
      /GRANT EXECUTE ON FUNCTION public\.team_acquire_admin_lock\(uuid, uuid\) TO %I/,
    );
    expect(migration44).toContain(
      "REVOKE ALL ON FUNCTION public.team_acquire_admin_lock(uuid, uuid)",
    );
    expect(migration44).toContain(
      "has_function_privilege('anon', v_helper_oid, 'EXECUTE')",
    );
    expect(migration44).toContain(
      "has_function_privilege('authenticated', v_helper_oid, 'EXECUTE')",
    );
    expect(migration44).not.toMatch(/GRANT EXECUTE[^\n]*TO\s+(PUBLIC|anon|authenticated)/i);
  });

  it("uses the only helper signature and retains the agency-scoped final-admin check", () => {
    expect(roleGuard).toContain("public.team_acquire_admin_lock(v_agency_id, NULL::uuid)");
    expect(roleGuard).toContain("WHERE am.agency_id = v_agency_id");
    expect(roleGuard).toContain("AND am.id <> NEW.id");
    expect(roleGuard).toContain("'team.manage' = ANY(COALESCE(ar.permissions, ARRAY[]::text[]))");
    expect(roleGuard).toContain("Cannot change role of the last team administrator");
    expect(roleGuard).toContain("SECURITY DEFINER");
    expect(roleGuard).toContain("SET search_path = pg_catalog, public");
  });
});

describe("migration 0045 active invitation uniqueness", () => {
  const uniquenessGuard = functionBlock(migration45, "enforce_active_invitation_uniqueness");

  it("registers migration 0045 once", () => {
    const entries = journal.entries.filter(
      (entry) => entry.tag === "0045_active_invitation_uniqueness",
    );
    expect(entries).toHaveLength(1);
    expect(entries[0]?.idx).toBe(45);
  });

  it("locks the invitation table before a fail-closed duplicate preflight", () => {
    const lockIndex = migration45.indexOf(
      "LOCK TABLE public.agency_invites IN SHARE ROW EXCLUSIVE MODE;",
    );
    const preflightIndex = migration45.indexOf("DO $$");
    expect(lockIndex).toBeGreaterThan(-1);
    expect(preflightIndex).toBeGreaterThan(lockIndex);
    expect(migration45).toContain("GROUP BY agency_id, lower(btrim(email))");
    expect(migration45).toContain("HAVING count(*) > 1");
    expect(migration45).toContain("Duplicate active invitations exist");
  });

  it("serializes normalized agency/email keys for active inserts and updates", () => {
    expect(uniquenessGuard).toContain("lower(btrim(NEW.email))");
    expect(uniquenessGuard).toContain("pg_catalog.hashtextextended");
    expect(uniquenessGuard).toContain("NEW.agency_id::text");
    expect(uniquenessGuard).toContain("pg_catalog.pg_advisory_xact_lock");
    expect(uniquenessGuard).toContain("i.agency_id = NEW.agency_id");
    expect(uniquenessGuard).toContain("lower(btrim(i.email)) = v_normalized_email");
    expect(uniquenessGuard).toContain("i.expires_at > now()");
    expect(uniquenessGuard).toContain("i.revoked_at IS NULL");
    expect(uniquenessGuard).toContain("i.used_at IS NULL");
    expect(uniquenessGuard).toContain("i.id IS DISTINCT FROM NEW.id");
    expect(migration45).toContain("BEFORE INSERT OR UPDATE ON public.agency_invites");
    expect(uniquenessGuard).not.toMatch(/\b(STABLE|IMMUTABLE)\b/i);
  });

  it("preserves restricted trigger execution and leaves invitation RPCs and policies alone", () => {
    expect(uniquenessGuard).toContain("SECURITY DEFINER");
    expect(uniquenessGuard).toContain("SET search_path = pg_catalog, public");
    expect(migration45).toMatch(
      /REVOKE ALL ON FUNCTION public\.enforce_active_invitation_uniqueness\(\)\s+FROM PUBLIC, anon, authenticated;/,
    );
    expect(migration45).not.toMatch(/CREATE POLICY|DROP POLICY/);
    expect(migration45).not.toMatch(
      /CREATE OR REPLACE FUNCTION public\.(accept_invitation|reinvite_team_member)\(/,
    );
    expect(migration45).toContain("USING ERRCODE = '23505'");
  });
});

describe("migration snapshot chain", () => {
  it.each([
    [
      "0044_snapshot.json",
      "00000000-0000-0000-0000-000000000044",
      "00000000-0000-0000-0000-000000000043",
    ],
    [
      "0045_snapshot.json",
      "00000000-0000-0000-0000-000000000045",
      "00000000-0000-0000-0000-000000000044",
    ],
  ])("%s links to its predecessor", (file, id, prevId) => {
    const snapshot = JSON.parse(
      readFileSync(resolve(root, "drizzle/migrations/meta", file), "utf8"),
    ) as { id: string; prevId: string; version: string; dialect: string };
    expect(snapshot.id).toBe(id);
    expect(snapshot.prevId).toBe(prevId);
    expect(snapshot.version).toBe("7");
    expect(snapshot.dialect).toBe("postgresql");
  });
});
