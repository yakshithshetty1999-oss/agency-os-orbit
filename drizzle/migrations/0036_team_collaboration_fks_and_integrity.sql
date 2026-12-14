-- ============================================================
-- CRM OS Part 3D.5: Team Collaboration - Foreign Keys and Cross-Agency Integrity
-- Migration: 0036_team_collaboration_fks_and_integrity
--
-- Local migration source only.
-- Do not execute against Lovable Cloud until reviewed.
-- ============================================================

-- ============================================================
-- 1. team_notifications foreign keys (COL-09)
-- ============================================================
-- The team_notifications table references users and agencies but has no FKs.
-- We add them as NOT VALID first to avoid blocking on existing data,
-- then validate after checking for orphans.

-- 1a. agency_id -> agencies(id)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'team_notifications_agency_id_fkey'
      AND conrelid = 'public.team_notifications'::regclass
  ) THEN
    ALTER TABLE public.team_notifications
      ADD CONSTRAINT team_notifications_agency_id_fkey
      FOREIGN KEY (agency_id) REFERENCES public.agencies(id)
      ON DELETE CASCADE NOT VALID;
  END IF;
END;
$$;

-- 1b. user_id -> agency_members(user_id) scoped by agency_id
-- We use a composite FK to agency_members(agency_id, user_id) which requires
-- the unique constraint on agency_members(agency_id, user_id) from 0005.
-- This ensures the notified user is actually a member of the agency.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'team_notifications_user_agency_fkey'
      AND conrelid = 'public.team_notifications'::regclass
  ) THEN
    ALTER TABLE public.team_notifications
      ADD CONSTRAINT team_notifications_user_agency_fkey
      FOREIGN KEY (agency_id, user_id)
      REFERENCES public.agency_members(agency_id, user_id)
      ON DELETE CASCADE NOT VALID;
  END IF;
END;
$$;

-- 1c. Validate the FKs after checking for orphans.
-- These will fail if orphan rows exist. The operator must clean data first.
-- We do NOT auto-validate here; the migration applies NOT VALID constraints.
-- Validation is a separate operational step:
--   ALTER TABLE public.team_notifications VALIDATE CONSTRAINT team_notifications_agency_id_fkey;
--   ALTER TABLE public.team_notifications VALIDATE CONSTRAINT team_notifications_user_agency_fkey;

-- ============================================================
-- 2. Cross-agency message integrity (COL-12)
-- ============================================================
-- Prevent a team_messages row in agency A from linking to a task/project in agency B.
-- The existing FKs (task_id -> team_tasks.id, project_id -> team_projects.id)
-- only check existence, not agency equality.
-- We add a BEFORE INSERT/UPDATE trigger that validates agency alignment.

CREATE OR REPLACE FUNCTION public.team_message_agency_integrity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_task_agency uuid;
  v_project_agency uuid;
BEGIN
  -- Validate task_id agency ownership
  IF NEW.task_id IS NOT NULL THEN
    SELECT agency_id INTO v_task_agency
    FROM public.team_tasks
    WHERE id = NEW.task_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Referenced task does not exist';
    END IF;

    IF v_task_agency IS DISTINCT FROM NEW.agency_id THEN
      RAISE EXCEPTION 'Task belongs to a different agency (task agency: %, message agency: %)',
        v_task_agency, NEW.agency_id;
    END IF;
  END IF;

  -- Validate project_id agency ownership
  IF NEW.project_id IS NOT NULL THEN
    SELECT agency_id INTO v_project_agency
    FROM public.team_projects
    WHERE id = NEW.project_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Referenced project does not exist';
    END IF;

    IF v_project_agency IS DISTINCT FROM NEW.agency_id THEN
      RAISE EXCEPTION 'Project belongs to a different agency (project agency: %, message agency: %)',
        v_project_agency, NEW.agency_id;
    END IF;
  END IF;

  -- Prevent changing agency_id on UPDATE to bypass validation
  IF TG_OP = 'UPDATE' AND NEW.agency_id IS DISTINCT FROM OLD.agency_id THEN
    -- Re-validate linked task/project against the new agency_id
    IF NEW.task_id IS NOT NULL THEN
      SELECT agency_id INTO v_task_agency
      FROM public.team_tasks
      WHERE id = NEW.task_id;
      IF v_task_agency IS DISTINCT FROM NEW.agency_id THEN
        RAISE EXCEPTION 'Cannot change agency_id: linked task belongs to agency %', v_task_agency;
      END IF;
    END IF;

    IF NEW.project_id IS NOT NULL THEN
      SELECT agency_id INTO v_project_agency
      FROM public.team_projects
      WHERE id = NEW.project_id;
      IF v_project_agency IS DISTINCT FROM NEW.agency_id THEN
        RAISE EXCEPTION 'Cannot change agency_id: linked project belongs to agency %', v_project_agency;
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS team_message_agency_integrity ON public.team_messages;
CREATE TRIGGER team_message_agency_integrity
BEFORE INSERT OR UPDATE ON public.team_messages
FOR EACH ROW EXECUTE FUNCTION public.team_message_agency_integrity();

REVOKE ALL ON FUNCTION public.team_message_agency_integrity()
FROM PUBLIC, anon, authenticated;

-- ============================================================
-- 3. Validate legacy team_messages records (COL-12 pre-check)
-- ============================================================
-- Report any existing cross-agency links so the operator can fix them
-- before the trigger is enforced in production.
DO $$
DECLARE
  v_offenders integer;
BEGIN
  SELECT count(*) INTO v_offenders
  FROM public.team_messages m
  WHERE m.task_id IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM public.team_tasks t
      WHERE t.id = m.task_id AND t.agency_id = m.agency_id
    );

  IF v_offenders > 0 THEN
    RAISE NOTICE
      'team_messages contains % row(s) with task_id pointing to a different agency. Fix before applying trigger in production.',
      v_offenders;
  END IF;

  SELECT count(*) INTO v_offenders
  FROM public.team_messages m
  WHERE m.project_id IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM public.team_projects p
      WHERE p.id = m.project_id AND p.agency_id = m.agency_id
    );

  IF v_offenders > 0 THEN
    RAISE NOTICE
      'team_messages contains % row(s) with project_id pointing to a different agency. Fix before applying trigger in production.',
      v_offenders;
  END IF;
END;
$$;

-- ============================================================
-- End of Part 3D.5 collaboration FK and integrity migration.
-- ============================================================