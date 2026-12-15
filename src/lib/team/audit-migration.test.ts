import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();

const security = readFileSync(
  resolve(root, "drizzle/migrations/0034_department_security_hardening.sql"),
  "utf8",
);
const audit = readFileSync(
  resolve(root, "drizzle/migrations/0035_team_audit_event_coverage.sql"),
  "utf8",
);
const journal = JSON.parse(
  readFileSync(resolve(root, "drizzle/migrations/meta/_journal.json"), "utf8"),
) as { entries: { idx: number; tag: string }[] };

/** Returns the body of a plpgsql function definition from a migration file. */
function functionBlock(source: string, name: string) {
  const start = source.indexOf(`CREATE OR REPLACE FUNCTION public.${name}(`);
  if (start === -1) return "";
  const end = source.indexOf("\nEND $$;", start);
  return source.slice(start, end === -1 ? start : end);
}

describe("migration journal registration", () => {
  it("registers the Part 3D.7 migrations exactly once", () => {
    const securityEntries = journal.entries.filter(
      (entry) => entry.tag === "0034_department_security_hardening",
    );
    const auditEntries = journal.entries.filter(
      (entry) => entry.tag === "0035_team_audit_event_coverage",
    );
    expect(securityEntries).toHaveLength(1);
    expect(auditEntries).toHaveLength(1);
    expect(securityEntries[0]?.idx).toBe(34);
    expect(auditEntries[0]?.idx).toBe(35);
  });

  it("keeps the journal free of duplicate indexes", () => {
    const indexes = journal.entries.map((entry) => entry.idx);
    expect(new Set(indexes).size).toBe(indexes.length);
  });

  it("chains the snapshots of the new migrations", () => {
    const snapshot34 = JSON.parse(
      readFileSync(
        resolve(root, "drizzle/migrations/meta/0034_snapshot.json"),
        "utf8",
      ),
    ) as { id: string; prevId: string };
    const snapshot35 = JSON.parse(
      readFileSync(
        resolve(root, "drizzle/migrations/meta/0035_snapshot.json"),
        "utf8",
      ),
    ) as { id: string; prevId: string };
    const snapshot33 = JSON.parse(
      readFileSync(
        resolve(root, "drizzle/migrations/meta/0033_snapshot.json"),
        "utf8",
      ),
    ) as { id: string };

    expect(snapshot34.prevId).toBe(snapshot33.id);
    expect(snapshot35.prevId).toBe(snapshot34.id);
  });
});

describe("department security hardening", () => {
  it("removes the unsafe department policies", () => {
    expect(security).toContain(
      'DROP POLICY IF EXISTS "Agency members can view departments" ON public.agency_departments;',
    );
    expect(security).toContain(
      'DROP POLICY IF EXISTS "Agency managers can manage departments" ON public.agency_departments;',
    );
  });

  it("never restores a policy that grants access to every row", () => {
    // Comments may mention the old policy text, so only executable SQL counts.
    const executable = security
      .split(/\r?\n/)
      .filter((line) => !line.trim().startsWith("--"))
      .join("\n");
    expect(executable).not.toMatch(/USING \(true\)/);
    expect(executable).not.toMatch(/FOR ALL[^;]*ON public\.agency_departments/);
  });

  it("restricts reads to members of the department's own agency", () => {
    expect(security).toMatch(
      /CREATE POLICY "Members read departments"[\s\S]*?FOR SELECT\s+TO authenticated\s+USING \(public\.team_is_member\(agency_id\)\)/,
    );
  });

  it("requires team.manage for every write command", () => {
    for (const policy of [
      "Managers create departments",
      "Managers update departments",
      "Managers delete departments",
    ]) {
      expect(security, policy).toContain(`CREATE POLICY "${policy}"`);
    }
    expect(security).toMatch(
      /CREATE POLICY "Managers create departments"[\s\S]*?WITH CHECK \(\s*public\.team_has_perm\(agency_id, 'team\.manage'\)/,
    );
    expect(security).toMatch(
      /CREATE POLICY "Managers update departments"[\s\S]*?USING \(public\.team_has_perm\(agency_id, 'team\.manage'\)\)/,
    );
    expect(security).toMatch(
      /CREATE POLICY "Managers delete departments"[\s\S]*?USING \(public\.team_has_perm\(agency_id, 'team\.manage'\)\)/,
    );
  });

  it("applies WITH CHECK to updates so a row cannot be moved to another agency", () => {
    const updatePolicy = security.slice(
      security.indexOf('CREATE POLICY "Managers update departments"'),
      security.indexOf('CREATE POLICY "Managers delete departments"'),
    );
    expect(updatePolicy).toContain("WITH CHECK");
    expect(updatePolicy).toContain("public.team_has_perm(agency_id, 'team.manage')");
  });

  it("proves manager membership with a composite foreign key", () => {
    expect(security).toContain(
      "FOREIGN KEY (agency_id, manager_id)",
    );
    expect(security).toContain(
      "REFERENCES public.agency_members (agency_id, id)",
    );
    expect(security).toContain(
      "ADD CONSTRAINT agency_members_agency_id_id_key UNIQUE (agency_id, id)",
    );
  });

  it("reports legacy cross-agency managers before the constraint is added", () => {
    expect(security).toMatch(/v_offenders/);
    expect(security).toContain("RAISE EXCEPTION");
    expect(security.indexOf("v_offenders")).toBeLessThan(
      security.indexOf("FOREIGN KEY (agency_id, manager_id)"),
    );
  });

  it("closes the table down for anon and keeps the service role", () => {
    expect(security).toContain(
      "REVOKE ALL ON TABLE public.agency_departments FROM PUBLIC, anon;",
    );
    expect(security).toContain(
      "GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.agency_departments TO authenticated;",
    );
    expect(security).toContain(
      "GRANT ALL ON TABLE public.agency_departments TO service_role;",
    );
    expect(security).toContain(
      "ALTER TABLE public.agency_departments ENABLE ROW LEVEL SECURITY;",
    );
  });

  it("keeps the department security changes out of the audit migration", () => {
    expect(audit).not.toContain("CREATE POLICY");
    expect(audit).not.toContain("agency_departments_manager_same_agency_fkey");
  });
});

describe("central audit architecture", () => {
  it("writes every event through the existing helper", () => {
    expect(audit).toContain("public.activity_write_event(jsonb_build_object(");
    expect(audit).not.toMatch(/INSERT INTO public\.activity_events/);
    expect(audit).not.toMatch(/UPDATE public\.activity_events/);
    expect(audit).not.toMatch(/DELETE FROM public\.activity_events/);
  });

  it("does not create another audit table", () => {
    expect(audit).not.toMatch(/CREATE TABLE/);
    expect(audit).not.toMatch(/ALTER TABLE public\.activity_events/);
  });

  it("does not introduce an extra unique constraint on the event table", () => {
    expect(audit).not.toMatch(/ADD CONSTRAINT[^;]*UNIQUE/);
  });

  it("keeps the required payload contract on every event", () => {
    for (const key of [
      "'agency_id'",
      "'product_scope', 'agency_os'",
      "'actor_id'",
      "'category'",
      "'event_type'",
      "'title'",
      "'entity_type'",
      "'entity_id'",
      "'occurred_at'",
      "'is_audit'",
      "'metadata'",
      "'dedupe_key'",
    ]) {
      expect(audit, key).toContain(key);
    }
  });

  it("never extends the browser helper with business audit events", () => {
    const events = readFileSync(resolve(root, "src/lib/activity/events.ts"), "utf8");
    expect(events).toContain(
      'export type SupplementaryEventType = "page.viewed" | "interaction.clicked" | "report.exported" | "assistant.opened";',
    );
    expect(events).not.toContain("team_invitation");
    expect(events).not.toContain("department.created");
    expect(events).not.toContain("leave.");
  });
});

describe("invitation events", () => {
  const block = functionBlock(audit, "activity_log_team_invitation");

  it("covers the four invitation lifecycle events", () => {
    for (const event of [
      "team_invitation.created",
      "team_invitation.accepted",
      "team_invitation.revoked",
      "team_invitation.deleted",
    ]) {
      expect(audit, event).toContain(event);
    }
  });

  it("uses the real invitation write paths", () => {
    expect(audit).toContain(
      "CREATE TRIGGER activity_log_team_invitation\nAFTER INSERT OR UPDATE OR DELETE ON public.agency_invites",
    );
    expect(block).toContain("OLD.used_at IS NULL AND NEW.used_at IS NOT NULL");
    expect(block).toContain("OLD.revoked_at IS NULL AND NEW.revoked_at IS NOT NULL");
  });

  it("attributes the invitation events to the right actor", () => {
    expect(block).toContain("v_actor := NEW.invited_by");
    expect(block).toContain("v_actor := NEW.used_by");
  });

  it("never stores tokens, hashes, invitation URLs or the invited email", () => {
    expect(block).not.toContain("token");
    expect(block).not.toContain("email");
    expect(block).not.toContain("buildInvitationLink");
    expect(audit).not.toMatch(/'token_hash'/);
    expect(audit).not.toMatch(/'email'/);
  });

  it("does not duplicate the member event of the same acceptance", () => {
    // accept_invitation inserts the member row; the member event already
    // exists through log_team_change on agency_members.
    expect(block).not.toContain("agency_members");
  });

  it("revokes execution on the trigger function", () => {
    expect(audit).toContain(
      "REVOKE ALL ON FUNCTION public.activity_log_team_invitation()\nFROM PUBLIC, anon, authenticated;",
    );
  });
});

describe("collaboration events", () => {
  const block = functionBlock(audit, "activity_log_team_announcement");

  it("keeps the existing creation trigger", () => {
    expect(audit).not.toContain("DROP TRIGGER IF EXISTS activity_log_team_message");
    expect(audit).not.toContain("CREATE TRIGGER activity_log_team_message");
  });

  it("covers only announcements on update and delete", () => {
    expect(audit).toContain("WHEN (NEW.kind = 'announcement')");
    expect(audit).toContain("WHEN (OLD.kind = 'announcement')");
  });

  it("reads OLD for deletes and NEW for updates", () => {
    expect(block).toMatch(/IF TG_OP = 'DELETE' THEN[\s\S]*?v_row := OLD/);
    expect(block).toMatch(/ELSE[\s\S]*?v_row := NEW/);
  });

  it("never stores the message body", () => {
    expect(block).not.toMatch(/NEW\.body/);
    expect(block).not.toMatch(/OLD\.body/);
    expect(audit).not.toMatch(/'body'/);
  });

  it("deduplicates repeated announcements changes per transaction", () => {
    expect(block).toContain("txid_current()");
    expect(block).toContain("clock_timestamp()");
  });
});

describe("department audit events", () => {
  const block = functionBlock(audit, "activity_log_agency_department");

  it("covers the three department events", () => {
    for (const event of [
      "department.created",
      "department.updated",
      "department.deleted",
    ]) {
      expect(audit, event).toContain(event);
    }
  });

  it("attaches the events to the department row", () => {
    expect(block).toContain("'entity_type', 'agency_department'");
    expect(block).toContain("'source_module', 'agency_departments'");
  });
});

describe("leave audit events", () => {
  const block = functionBlock(audit, "activity_log_team_leave");

  it("records submission, approval and rejection", () => {
    for (const event of ["leave.submitted", "leave.approved", "leave.rejected"]) {
      expect(audit, event).toContain(event);
    }
  });

  it("uses one trigger for the whole lifecycle", () => {
    expect(audit).toContain(
      "CREATE TRIGGER activity_log_team_leave\nAFTER INSERT OR UPDATE ON public.team_leave",
    );
    const triggerCount = (audit.match(/CREATE TRIGGER activity_log_team_leave/g) ?? [])
      .length;
    expect(triggerCount).toBe(1);
  });

  it("attributes submission to the owner and decisions to the reviewer", () => {
    expect(block).toContain("v_actor := NEW.user_id");
    expect(block).toContain("v_actor := COALESCE(NEW.reviewed_by, auth.uid())");
  });

  it("only records a decision on a real pending transition", () => {
    expect(block).toContain("OLD.status IS DISTINCT FROM 'Pending'");
    expect(block).toContain("NEW.status NOT IN ('Approved', 'Rejected')");
  });

  it("never records notes, reasons or the leave category", () => {
    expect(block).not.toContain("NEW.note");
    expect(block).not.toContain("OLD.note");
    expect(block).not.toContain("review_note");
    expect(block).not.toMatch(/'kind'/);
    expect(block).not.toMatch(/'note'/);
  });

  it("preserves the existing leave review function", () => {
    expect(audit).not.toContain("review_team_leave_request");
    expect(audit).not.toContain("CREATE OR REPLACE FUNCTION public.review_team_leave_request");
  });

  it("does not change the leave table or its policies", () => {
    expect(audit).not.toMatch(/ALTER TABLE public\.team_leave/);
    expect(audit).not.toMatch(/CREATE POLICY[^;]*team_leave/);
    expect(audit).not.toMatch(/GRANT[^;]*team_leave/);
  });
});

describe("trigger function security", () => {
  const functions = [
    "activity_log_team_invitation",
    "activity_log_team_announcement",
    "activity_log_agency_department",
    "activity_log_team_leave",
  ];

  it("uses SECURITY DEFINER with an explicit search path", () => {
    for (const name of functions) {
      const block = functionBlock(audit, name);
      expect(block, name).toContain("SECURITY DEFINER");
      expect(block, name).toContain("SET search_path = pg_catalog, public");
    }
  });

  it("references the shared helper with its schema", () => {
    expect(audit).toContain("public.activity_write_event");
    const allCalls = audit.split("activity_write_event(").length - 1;
    const qualifiedCalls = audit.split("public.activity_write_event(").length - 1;
    expect(allCalls).toBe(qualifiedCalls);
  });

  it("revokes execution on every new trigger function", () => {
    for (const name of functions) {
      expect(audit, name).toContain(
        `REVOKE ALL ON FUNCTION public.${name}()\nFROM PUBLIC, anon, authenticated;`,
      );
    }
  });

  it("uses only valid SQL comments", () => {
    for (const source of [security, audit]) {
      const offenders = source
        .split(/\r?\n/)
        .filter((line) => line.trim().startsWith("//"));
      expect(offenders).toEqual([]);
    }
  });
});
