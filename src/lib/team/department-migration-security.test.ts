import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();

const migration = readFileSync(
  resolve(root, "drizzle/migrations/0034_department_security_hardening.sql"),
  "utf8",
);

/** Removes SQL line comments so assertions only inspect executable SQL. */
function executableSql(source: string) {
  return source
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith("--"))
    .join("\n");
}

/** Returns the department policy names created by a migration. */
function createdPolicyNames(source: string) {
  return [
    ...source.matchAll(/CREATE POLICY\s+"([^"]+)"\s+ON\s+(?:public\.)?agency_departments/gi),
  ].map((match) => match[1]);
}

const hardenedPolicies = [
  "Members read departments",
  "Managers create departments",
  "Managers update departments",
  "Managers delete departments",
];

describe("department migration security", () => {
  const executable = executableSql(migration);

  it("defines the agency-scoped department table and its constraints", () => {
    expect(executable).toMatch(
      /CREATE TABLE IF NOT EXISTS public\.agency_departments\s*\([\s\S]*?id uuid PRIMARY KEY DEFAULT gen_random_uuid\(\),[\s\S]*?agency_id uuid NOT NULL REFERENCES public\.agencies\(id\) ON DELETE CASCADE,[\s\S]*?name text NOT NULL,[\s\S]*?description text,[\s\S]*?manager_id uuid REFERENCES public\.agency_members\(id\),[\s\S]*?created_at timestamptz NOT NULL DEFAULT now\(\),[\s\S]*?updated_at timestamptz NOT NULL DEFAULT now\(\)/i,
    );
    expect(executable).toContain("UNIQUE (agency_id, name)");
    expect(executable).toContain(
      "CREATE INDEX IF NOT EXISTS agency_departments_agency_idx",
    );
    expect(executable).toContain("FOREIGN KEY (agency_id, manager_id)");
    expect(executable).toContain(
      "REFERENCES public.agency_members (agency_id, id)",
    );
  });

  it("never creates an all-rows or FOR ALL department policy", () => {
    expect(executable).not.toMatch(/USING\s*\(\s*true\s*\)/i);
    expect(executable).not.toMatch(/WITH\s+CHECK\s*\(\s*true\s*\)/i);
    expect(executable).not.toMatch(/FOR\s+ALL\s+ON\s+(?:public\.)?agency_departments/i);
  });

  it("creates four command-specific policies", () => {
    const names = createdPolicyNames(executable);
    expect(names).toHaveLength(hardenedPolicies.length);
    expect(new Set(names)).toEqual(new Set(hardenedPolicies));
    expect(executable).toContain("ALTER TABLE public.agency_departments ENABLE ROW LEVEL SECURITY;");
    expect(executable).toContain("public.team_is_member(agency_id)");
    expect(executable).toContain("public.team_has_perm(agency_id, 'team.manage')");
    expect(executable).toContain("m.agency_id = agency_departments.agency_id");
  });

  it("drops the legacy unsafe policies and never recreates them", () => {
    for (const name of [
      "Agency members can view departments",
      "Agency managers can manage departments",
    ]) {
      expect(executable).toContain(`DROP POLICY IF EXISTS "${name}" ON public.agency_departments;`);
      expect(executable).not.toContain(`CREATE POLICY "${name}"`);
    }
  });

  it("restricts table grants and maintains updated_at on updates", () => {
    expect(executable).toContain(
      "REVOKE ALL ON TABLE public.agency_departments FROM PUBLIC, anon;",
    );
    expect(executable).toContain(
      "GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.agency_departments TO authenticated;",
    );
    expect(executable).toContain(
      "CREATE TRIGGER agency_departments_updated_at\nBEFORE UPDATE ON public.agency_departments",
    );
    expect(executable).toContain(
      "EXECUTE FUNCTION public.set_agency_departments_updated_at();",
    );
    expect(executable).toContain(
      "REVOKE ALL ON FUNCTION public.set_agency_departments_updated_at()",
    );
  });
});
