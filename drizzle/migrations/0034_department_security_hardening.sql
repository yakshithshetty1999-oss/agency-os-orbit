-- ============================================================
-- CRM OS Part 3D.7: Agency department security hardening
-- Migration: 0034_department_security_hardening
--
-- Local migration source only.
-- Do not execute against Lovable Cloud until reviewed.
--
-- Scope: department security only. Audit event coverage for
-- departments lives in 0035_team_audit_event_coverage.sql so the
-- two concerns stay separately identifiable.
-- ============================================================

-- 1. The departments table is created defensively so this migration is
--    self-contained. When the table already exists (for example when
--    supabase/migrations/20240101_0034_departments.sql ran first) the
--    statement is a no-op and only the security rules below are applied.
CREATE TABLE IF NOT EXISTS public.agency_departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id uuid NOT NULL REFERENCES public.agencies(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  manager_id uuid REFERENCES public.agency_members(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'agency_departments_agency_name_key'
      AND conrelid = 'public.agency_departments'::regclass
  ) THEN
    ALTER TABLE public.agency_departments
      ADD CONSTRAINT agency_departments_agency_name_key UNIQUE (agency_id, name);
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS agency_departments_agency_idx
  ON public.agency_departments (agency_id);

-- 2. Explicit grants. Supabase grants new public tables to anon and
--    authenticated by default, so the table is closed down first and
--    then opened only for the authenticated role that needs it.
REVOKE ALL ON TABLE public.agency_departments FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.agency_departments TO authenticated;
GRANT ALL ON TABLE public.agency_departments TO service_role;

ALTER TABLE public.agency_departments ENABLE ROW LEVEL SECURITY;

-- 3. Replace the unsafe department policies.
--
--    The previous SELECT policy allowed every row of every agency to be
--    read ("USING (true)"), and the previous ALL policy never checked
--    the team.manage permission at all - it only checked that the
--    department manager was a member of the same agency. Permissive
--    policies are OR-ed together, so the broken SELECT policy also
--    widened the ALL policy. Both are dropped and replaced with one
--    policy per command so no policy can widen another.
DROP POLICY IF EXISTS "Agency members can view departments" ON public.agency_departments;
DROP POLICY IF EXISTS "Agency managers can manage departments" ON public.agency_departments;
DROP POLICY IF EXISTS "Members read departments" ON public.agency_departments;
DROP POLICY IF EXISTS "Managers create departments" ON public.agency_departments;
DROP POLICY IF EXISTS "Managers update departments" ON public.agency_departments;
DROP POLICY IF EXISTS "Managers delete departments" ON public.agency_departments;

-- Read access is limited to members of the department's own agency.
CREATE POLICY "Members read departments"
ON public.agency_departments
FOR SELECT
TO authenticated
USING (public.team_is_member(agency_id));

-- Write access requires the team.manage permission of that agency.
-- The manager check is repeated in WITH CHECK so a row can never be
-- moved into an agency the writer does not manage.
CREATE POLICY "Managers create departments"
ON public.agency_departments
FOR INSERT
TO authenticated
WITH CHECK (
  public.team_has_perm(agency_id, 'team.manage')
  AND (
    manager_id IS NULL
    OR EXISTS (
      SELECT 1 FROM public.agency_members m
      WHERE m.id = manager_id AND m.agency_id = agency_departments.agency_id
    )
  )
);

CREATE POLICY "Managers update departments"
ON public.agency_departments
FOR UPDATE
TO authenticated
USING (public.team_has_perm(agency_id, 'team.manage'))
WITH CHECK (
  public.team_has_perm(agency_id, 'team.manage')
  AND (
    manager_id IS NULL
    OR EXISTS (
      SELECT 1 FROM public.agency_members m
      WHERE m.id = manager_id AND m.agency_id = agency_departments.agency_id
    )
  )
);

CREATE POLICY "Managers delete departments"
ON public.agency_departments
FOR DELETE
TO authenticated
USING (public.team_has_perm(agency_id, 'team.manage'));

-- 4. Manager integrity.
--
--    A foreign key to agency_members(id) alone only proves that the
--    manager is a member of SOME agency. The composite foreign key
--    below proves the manager belongs to the same agency as the
--    department. MATCH SIMPLE keeps a null manager valid.
--
--    The referenced columns need their own unique constraint, because
--    agency_members only has a primary key on id.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'agency_members_agency_id_id_key'
      AND conrelid = 'public.agency_members'::regclass
  ) THEN
    ALTER TABLE public.agency_members
      ADD CONSTRAINT agency_members_agency_id_id_key UNIQUE (agency_id, id);
  END IF;
END;
$$;

-- Any legacy row that points at another agency's member is reported
-- with the offending ids, so the operator can fix the data instead of
-- meeting an opaque foreign key violation.
DO $$
DECLARE
  v_offenders integer;
BEGIN
  SELECT count(*) INTO v_offenders
  FROM public.agency_departments d
  WHERE d.manager_id IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM public.agency_members m
      WHERE m.id = d.manager_id AND m.agency_id = d.agency_id
    );

  IF v_offenders > 0 THEN
    RAISE EXCEPTION
      'agency_departments contains % row(s) whose manager_id belongs to a different agency. Reassign or clear those managers before applying this migration.',
      v_offenders;
  END IF;
END;
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'agency_departments_manager_same_agency_fkey'
      AND conrelid = 'public.agency_departments'::regclass
  ) THEN
    ALTER TABLE public.agency_departments
      ADD CONSTRAINT agency_departments_manager_same_agency_fkey
      FOREIGN KEY (agency_id, manager_id)
      REFERENCES public.agency_members (agency_id, id);
  END IF;
END;
$$;

-- 5. Keep updated_at accurate on every update.
--
--    The column default only covers inserts. This trigger refreshes
--    updated_at on updates so historical created_at values are never
--    touched and every modification is timestamped.
CREATE OR REPLACE FUNCTION public.set_agency_departments_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS agency_departments_updated_at ON public.agency_departments;
CREATE TRIGGER agency_departments_updated_at
BEFORE UPDATE ON public.agency_departments
FOR EACH ROW
EXECUTE FUNCTION public.set_agency_departments_updated_at();

REVOKE ALL ON FUNCTION public.set_agency_departments_updated_at()
FROM PUBLIC, anon, authenticated;

-- ============================================================
-- End of Part 3D.7 department security hardening migration.
-- ============================================================
