import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();

/** Normalize line endings to LF for consistent string matching. */
function readSql(file: string) {
  return readFileSync(resolve(root, file), "utf8").replace(/\r\n/g, "\n");
}

const reissue = readSql("drizzle/migrations/0041_invitation_reissue_workflow.sql");
const writeEvent = readSql("drizzle/migrations/0022_fix_activity_write_event_defaults.sql");
const journal = JSON.parse(
  readFileSync(resolve(root, "drizzle/migrations/meta/_journal.json"), "utf8"),
) as { entries: { idx: number; tag: string }[] };

/** Returns the body of a plpgsql function definition from a migration file. */
function functionBlock(source: string, name: string) {
  const start = source.indexOf(`CREATE OR REPLACE FUNCTION public.${name}(`);
  if (start === -1) return "";
  const end = source.indexOf("$$;", start);
  return source.slice(start, end === -1 ? start : end);
}

const rpc = functionBlock(reissue, "reinvite_team_member");
const audit = functionBlock(reissue, "activity_log_team_invitation");

describe("migration 0041 registration", () => {
  it("registers the reissue migration exactly once", () => {
    const entries = journal.entries.filter(
      (entry) => entry.tag === "0041_invitation_reissue_workflow",
    );
    expect(entries).toHaveLength(1);
    expect(entries[0]?.idx).toBe(41);
  });

  it("keeps migration files aligned with the registered sequence", () => {
    const files = readdirSync(resolve(root, "drizzle/migrations"))
      .filter((file) => /^\d{4}_.*\.sql$/.test(file))
      .map((file) => Number(file.slice(0, 4)));
    expect(files.length).toBeGreaterThan(0);
    expect(files.sort((a, b) => a - b)).toEqual(journal.entries.map((entry) => entry.idx).sort((a, b) => a - b));
  });
});

describe("pgcrypto digest resolution", () => {
  it("preflights the extensions schema before the migration runs", () => {
    expect(reissue).toContain("to_regprocedure('extensions.digest(bytea,text)')");
    expect(reissue).toContain(
      "Enable pgcrypto in the extensions schema before applying migration 0041.",
    );
  });

  it("does not contain CREATE EXTENSION (incompatible with transaction runner)", () => {
    expect(reissue).not.toContain("CREATE EXTENSION IF NOT EXISTS pgcrypto;");
    expect(reissue).toContain("to_regprocedure('extensions.digest(bytea,text)')");
  });
  it("qualifies the digest call with the extensions schema", () => {
    expect(rpc).toContain("extensions.digest(convert_to(_new_token, 'UTF8'), 'sha256')");
  });

  it("never calls digest without a schema qualifier", () => {
    expect(rpc).not.toMatch(/(?<!extensions\.)\bdigest\s*\(/);
  });

  it("keeps the hex encoding around the digest", () => {
    expect(rpc).toMatch(
      /v_new_token_hash := encode\(\s*extensions\.digest\(convert_to\(_new_token, 'UTF8'\), 'sha256'\),\s*'hex'\s*\);/,
    );
  });

  it("no longer claims the digest lives in the public schema", () => {
    expect(reissue).not.toContain("using public.digest");
  });

  it("keeps the pinned search path and the definer rights", () => {
    expect(rpc).toContain("SECURITY DEFINER");
    expect(rpc).toContain("SET search_path = pg_catalog, public");
  });

  it("keeps the execute grant limited to authenticated", () => {
    expect(reissue).toContain(
      "REVOKE ALL ON FUNCTION public.reinvite_team_member(uuid, text, timestamptz)\nFROM PUBLIC, anon, authenticated;",
    );
    expect(reissue).toContain(
      "GRANT EXECUTE ON FUNCTION public.reinvite_team_member(uuid, text, timestamptz)\nTO authenticated;",
    );
  });

  it("keeps the invitation authorisation of the rpc", () => {
    expect(rpc).toContain("public.team_has_perm(v_invite.agency_id, 'team.manage')");
    expect(rpc).toContain("Cannot reissue an active pending invitation");
  });
});

describe("reissue detection", () => {
  it("records the reinvited event", () => {
    expect(audit).toContain("team_invitation.reinvited");
    expect(audit).toContain("Team invitation reissued");
  });

  it("detects the revoked eligibility path", () => {
    expect(audit).toContain("OLD.revoked_at IS NOT NULL");
  });

  it("detects the expired eligibility path", () => {
    expect(audit).toContain("OLD.expires_at <= now()");
  });

  it("detects the used eligibility path", () => {
    expect(audit).toContain("OLD.used_at IS NOT NULL");
  });

  it("requires the invitation to be pending again", () => {
    expect(audit).toContain(
      "AND NEW.revoked_at IS NULL AND NEW.used_at IS NULL AND NEW.expires_at > now()",
    );
  });

  it("requires the invitation identity to have been rotated", () => {
    expect(audit).toContain("NEW.token_hash IS DISTINCT FROM OLD.token_hash");
    expect(audit).toContain("OR NEW.created_at IS DISTINCT FROM OLD.created_at");
  });

  it("parenthesises the or group so that and binds correctly", () => {
    expect(audit).toMatch(
      /ELSIF \(OLD\.revoked_at IS NOT NULL OR OLD\.used_at IS NOT NULL OR OLD\.expires_at <= now\(\)\)/,
    );
  });

  it("checks the reissue before the acceptance", () => {
    const reissuedAt = audit.indexOf("v_event := 'team_invitation.reinvited'");
    const acceptedAt = audit.indexOf("v_event := 'team_invitation.accepted'");
    expect(reissuedAt).toBeGreaterThan(-1);
    expect(acceptedAt).toBeGreaterThan(-1);
    expect(reissuedAt).toBeLessThan(acceptedAt);
  });

  it("does not rely on the reinvite context variable", () => {
    expect(audit).not.toContain("reinvite_in_progress");
  });

  it("scopes the reinvite context variable to the transaction", () => {
    expect(rpc).toContain("set_config('app.reinvite_in_progress', 'true', true)");
    expect(rpc).toContain("set_config('app.reinvite_in_progress', 'false', true)");
    expect(rpc).not.toMatch(/set_config\('app\.reinvite_in_progress', '(true|false)', false\)/);
  });
});

describe("invitation audit coverage", () => {
  it("keeps the four pre-existing invitation events", () => {
    for (const event of [
      "team_invitation.created",
      "team_invitation.accepted",
      "team_invitation.revoked",
      "team_invitation.deleted",
    ]) {
      expect(audit, event).toContain(event);
    }
  });

  it("keeps the acceptance and the revocation transitions", () => {
    expect(audit).toContain("OLD.used_at IS NULL AND NEW.used_at IS NOT NULL");
    expect(audit).toContain("OLD.revoked_at IS NULL AND NEW.revoked_at IS NOT NULL");
  });

  it("keeps the trigger wiring on the invitation table", () => {
    expect(reissue).toContain(
      "CREATE TRIGGER activity_log_team_invitation\nAFTER INSERT OR UPDATE OR DELETE ON public.agency_invites",
    );
  });

  it("keeps the actor attribution of every event", () => {
    expect(audit).toContain("v_actor := NEW.invited_by");
    expect(audit).toContain("v_actor := NEW.used_by");
    expect(audit).toContain("v_actor := auth.uid()");
  });

  it("keeps the tenant scope of the event", () => {
    expect(audit).toContain("'agency_id', v_row.agency_id");
    expect(audit).toContain("'product_scope', 'agency_os'");
  });

  it("writes through the shared helper inside the same transaction", () => {
    expect(audit).toContain("PERFORM public.activity_write_event(jsonb_build_object(");
    expect(audit).not.toMatch(/INSERT INTO public\.activity_events/);
    expect(writeEvent).toContain(
      "INSERT INTO public.activity_events SELECT r.* ON CONFLICT (dedupe_key) DO NOTHING;",
    );
  });

  it("revokes execution on the trigger function", () => {
    expect(reissue).toContain(
      "REVOKE ALL ON FUNCTION public.activity_log_team_invitation()\nFROM PUBLIC, anon, authenticated;",
    );
  });
});

describe("audit deduplication", () => {
  it("uses a per event key so later cycles are not suppressed", () => {
    expect(audit).toContain("txid_current()");
    expect(audit).toContain("clock_timestamp()");
  });

  it("keeps the readable event prefix", () => {
    expect(audit).toContain(
      "'team_invitation:' || v_row.id::text || ':' || split_part(v_event, '.', 2)",
    );
  });

  it("no longer ends the key at the static operation name", () => {
    expect(audit).not.toContain("split_part(v_event, '.', 2),");
  });
});

describe("token confidentiality", () => {
  it("never stores the token, the hash or the email in the event payload", () => {
    expect(audit).not.toMatch(/'token_hash'/);
    expect(audit).not.toMatch(/'token'/);
    expect(audit).not.toMatch(/'email'/);
    expect(audit).not.toContain("_new_token");
    expect(audit).not.toContain("v_new_token_hash");
    expect(audit).not.toContain("buildInvitationLink");
  });

  it("records only the role and the department", () => {
    expect(audit).toContain(
      "v_metadata := jsonb_build_object('role_id', NEW.role_id, 'department', NEW.department)",
    );
  });

  it("never exposes the browser activity contract", () => {
    const events = readFileSync(resolve(root, "src/lib/activity/events.ts"), "utf8");
    expect(events).not.toContain("team_invitation");
  });
});

describe("scope of the change", () => {
  it("does not touch the invitation policies or grants", () => {
    expect(reissue).not.toMatch(/CREATE POLICY/);
    expect(reissue).not.toMatch(/DROP POLICY/);
    expect(reissue).not.toMatch(/GRANT UPDATE ON/);
    expect(reissue).not.toMatch(/REVOKE UPDATE ON/);
    // The only table change in this migration is the pre-existing drop of the
    // unique constraint that blocked a second invitation for the same address.
    const alters = reissue.match(/ALTER TABLE public\.agency_invites[^;]*;/g) ?? [];
    expect(alters).toHaveLength(1);
    expect(alters[0]).toContain("DROP CONSTRAINT IF EXISTS agency_invites_agency_id_email_key");
  });

  it("does not change the activity event table", () => {
    expect(reissue).not.toMatch(/CREATE TABLE/);
    expect(reissue).not.toMatch(/ALTER TABLE public\.activity_events/);
    expect(reissue).not.toMatch(/ADD CONSTRAINT[^;]*UNIQUE/);
  });
});

const concurrencyFix = readFileSync(
  resolve(root, "drizzle/migrations/0042_invitation_reissue_concurrency_fix.sql"),
  "utf8",
);
const rpc42 = functionBlock(concurrencyFix, "reinvite_team_member");

describe("reinvite_team_member concurrency and token validation (0042)", () => {
  it("locks the invitation row before the eligibility check", () => {
    const selectIdx = rpc42.indexOf("SELECT * INTO v_invite");
    const forUpdateIdx = rpc42.indexOf("FOR UPDATE");
    const notFoundIdx = rpc42.indexOf("IF NOT FOUND");
    expect(forUpdateIdx, "FOR UPDATE must be present").toBeGreaterThan(-1);
    expect(forUpdateIdx).toBeGreaterThan(selectIdx);
    expect(forUpdateIdx).toBeLessThan(notFoundIdx);
  });

  it("validates token length to match the accept_invitation contract", () => {
    expect(rpc42).toContain("_new_token IS NULL");
    expect(rpc42).toMatch(/char_length\(_new_token\) < 43/);
    expect(rpc42).toMatch(/char_length\(_new_token\) > 256/);
  });
});

const migration43 = readFileSync(
  resolve(root, "drizzle/migrations/0043_revoke_anon_table_privileges.sql"),
  "utf8",
);

describe("migration 0043 anon privilege revocation", () => {
  const expectedTables = [
    "public.agencies",
    "public.agency_roles",
    "public.agency_members",
    "public.agency_invites",
    "public.team_projects",
    "public.team_milestones",
    "public.team_tasks",
    "public.team_messages",
    "public.team_task_files",
    "public.team_task_activity",
    "public.team_notifications",
    "public.team_leave",
  ];

  it("covers all 12 target tables from migration 0005", () => {
    for (const table of expectedTables) {
      expect(migration43, `missing REVOKE for ${table}`).toContain(`REVOKE ALL ON TABLE ${table}`);
    }
  });

  it("revokes only from anon on every statement", () => {
    const revokeLines = migration43
      .split("\n")
      .filter((l) => l.trimStart().startsWith("REVOKE ALL ON TABLE"));
    expect(revokeLines.length).toBe(12);
    for (const line of revokeLines) {
      expect(line, `line does not end with FROM anon: ${line}`).toMatch(/FROM\s+anon\s*;/);
    }
  });

  it("does not revoke from authenticated", () => {
    expect(migration43).not.toMatch(/FROM\s+authenticated/);
  });

  it("does not revoke from service_role", () => {
    expect(migration43).not.toMatch(/FROM\s+service_role/);
  });

  it("does not modify any RLS policy", () => {
    expect(migration43).not.toMatch(/CREATE POLICY/);
    expect(migration43).not.toMatch(/DROP POLICY/);
    expect(migration43).not.toMatch(/ALTER POLICY/);
  });

  it("does not contain unrelated schema changes", () => {
    expect(migration43).not.toMatch(/CREATE TABLE/);
    expect(migration43).not.toMatch(/ALTER TABLE/);
    expect(migration43).not.toMatch(/DROP TABLE/);
    expect(migration43).not.toMatch(/CREATE FUNCTION/);
    const nonCommentLines43 = migration43
      .split("\n")
      .filter((l) => !l.trimStart().startsWith("--"))
      .join("\n");
    expect(nonCommentLines43).not.toMatch(/ALTER DEFAULT PRIVILEGES/);
  });

  it("is registered in the journal as idx 43", () => {
    const journal = JSON.parse(
      readFileSync(resolve(root, "drizzle/migrations/meta/_journal.json"), "utf8"),
    ) as { entries: { idx: number; tag: string }[] };
    const entries = journal.entries.filter((e) => e.tag === "0043_revoke_anon_table_privileges");
    expect(entries).toHaveLength(1);
    expect(entries[0]?.idx).toBe(43);
  });
});
