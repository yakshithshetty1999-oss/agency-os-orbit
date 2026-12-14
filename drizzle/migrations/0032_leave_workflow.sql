-- ============================================================
-- CRM OS Part 3D.6: Leave & Availability Workflow
-- Migration: 0032_leave_workflow
--
-- Local migration source only.
-- Do not execute against Lovable Cloud until reviewed.
-- ============================================================

-- 1. Add workflow fields while preserving existing requests.
ALTER TABLE public.team_leave
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'Pending',
  ADD COLUMN IF NOT EXISTS reviewed_by uuid,
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS review_note text;

UPDATE public.team_leave
SET status = 'Pending'
WHERE status IS NULL;

ALTER TABLE public.team_leave
  ALTER COLUMN status SET DEFAULT 'Pending',
  ALTER COLUMN status SET NOT NULL;

-- 2. Add workflow and date constraints.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'public.team_leave'::regclass
      AND conname = 'team_leave_status_check'
  ) THEN
    ALTER TABLE public.team_leave
      ADD CONSTRAINT team_leave_status_check
      CHECK (status IN ('Pending', 'Approved', 'Rejected'));
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'public.team_leave'::regclass
      AND conname = 'team_leave_review_metadata_check'
  ) THEN
    ALTER TABLE public.team_leave
      ADD CONSTRAINT team_leave_review_metadata_check
      CHECK (
        (
          status = 'Pending'
          AND reviewed_by IS NULL
          AND reviewed_at IS NULL
          AND review_note IS NULL
        )
        OR
        (
          status IN ('Approved', 'Rejected')
          AND reviewed_by IS NOT NULL
          AND reviewed_at IS NOT NULL
          AND reviewed_by <> user_id
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'public.team_leave'::regclass
      AND conname = 'team_leave_date_range_check'
  ) THEN
    ALTER TABLE public.team_leave
      ADD CONSTRAINT team_leave_date_range_check
      CHECK (start_date <= end_date) NOT VALID;
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS idx_team_leave_agency_status_date
  ON public.team_leave (agency_id, status, start_date, end_date);

-- 3. Add a database-level notification deduplication key.
ALTER TABLE public.team_notifications
  ADD COLUMN IF NOT EXISTS event_key text;

CREATE UNIQUE INDEX IF NOT EXISTS
  team_notifications_leave_event_uidx
  ON public.team_notifications (user_id, agency_id, event_key)
  WHERE event_key IS NOT NULL;

-- 4. Replace broad leave access policies.
DROP POLICY IF EXISTS "Write leave" ON public.team_leave;
DROP POLICY IF EXISTS "See leave" ON public.team_leave;
DROP POLICY IF EXISTS "Employees insert own leave" ON public.team_leave;

ALTER TABLE public.team_leave ENABLE ROW LEVEL SECURITY;

-- Employees see their own requests.
-- Managers with team.manage can see agency-wide requests.
CREATE POLICY "See leave"
ON public.team_leave
FOR SELECT
TO authenticated
USING (
  public.team_is_member(agency_id)
  AND (
    user_id = (SELECT auth.uid())
    OR public.team_has_perm(agency_id, 'team.manage')
  )
);

-- Employees may submit only their own Pending requests.
CREATE POLICY "Employees insert own leave"
ON public.team_leave
FOR INSERT
TO authenticated
WITH CHECK (
  public.team_is_member(agency_id)
  AND user_id = (SELECT auth.uid())
  AND status = 'Pending'
  AND reviewed_by IS NULL
  AND reviewed_at IS NULL
  AND review_note IS NULL
  AND start_date <= end_date
);

-- No direct table decisions or deletions.
REVOKE INSERT, UPDATE, DELETE
ON TABLE public.team_leave
FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT
ON TABLE public.team_leave
TO authenticated;

-- 5. Notify agency managers when an employee submits leave.
CREATE OR REPLACE FUNCTION public.notify_team_leave_submission()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  INSERT INTO public.team_notifications (
    user_id,
    agency_id,
    title,
    body,
    link,
    read,
    event_key
  )
  SELECT
    am.user_id,
    NEW.agency_id,
    'New leave request',
    COALESCE(NULLIF(am.display_name, ''), 'A team member')
      || ' submitted a '
      || NEW.kind
      || ' request from '
      || NEW.start_date::text
      || ' to '
      || NEW.end_date::text,
    '/team-workspace?tab=leave',
    false,
    'leave-submitted:' || NEW.id::text
  FROM public.agency_members am
  JOIN public.agency_roles ar
    ON ar.id = am.role_id
  WHERE am.agency_id = NEW.agency_id
    AND am.user_id <> NEW.user_id
    AND 'team.manage' = ANY(COALESCE(ar.permissions, ARRAY[]::text[]))
  ON CONFLICT (user_id, agency_id, event_key)
    WHERE event_key IS NOT NULL
    DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS team_leave_submission_notify
ON public.team_leave;

CREATE TRIGGER team_leave_submission_notify
AFTER INSERT ON public.team_leave
FOR EACH ROW
EXECUTE FUNCTION public.notify_team_leave_submission();

REVOKE ALL ON FUNCTION public.notify_team_leave_submission()
FROM PUBLIC, anon, authenticated;

-- 6. Secure one-time manager review RPC.
CREATE OR REPLACE FUNCTION public.review_team_leave_request(
  _leave_id uuid,
  _status text,
  _review_note text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_agency_id uuid;
  v_requesting_user_id uuid;
  v_current_status text;
  v_reviewer_user_id uuid;
  v_updated_id uuid;
BEGIN
  v_reviewer_user_id := auth.uid();

  IF v_reviewer_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  -- Lock the row to prevent concurrent review decisions.
  SELECT
    l.agency_id,
    l.user_id,
    l.status
  INTO
    v_agency_id,
    v_requesting_user_id,
    v_current_status
  FROM public.team_leave l
  WHERE l.id = _leave_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Leave request not found';
  END IF;

  IF NOT public.team_is_member(v_agency_id) THEN
    RAISE EXCEPTION 'You are not a member of this agency';
  END IF;

  -- Membership is not sufficient: require actual manager permission.
  IF NOT public.team_has_perm(v_agency_id, 'team.manage') THEN
    RAISE EXCEPTION 'You do not have permission to review leave requests';
  END IF;

  IF v_reviewer_user_id = v_requesting_user_id THEN
    RAISE EXCEPTION 'You cannot review your own leave request';
  END IF;

  IF _status IS NULL OR _status NOT IN ('Approved', 'Rejected') THEN
    RAISE EXCEPTION 'Decision must be Approved or Rejected';
  END IF;

  IF v_current_status IS DISTINCT FROM 'Pending' THEN
    RAISE EXCEPTION 'Only Pending requests can be reviewed';
  END IF;

  UPDATE public.team_leave AS l
  SET
    status = _status,
    reviewed_by = v_reviewer_user_id,
    reviewed_at = now(),
    review_note = NULLIF(LEFT(BTRIM(COALESCE(_review_note, '')), 2000), '')
  WHERE l.id = _leave_id
    AND l.status = 'Pending'
  RETURNING l.id INTO v_updated_id;

  IF v_updated_id IS NULL THEN
    RAISE EXCEPTION 'Leave request has already been reviewed';
  END IF;

  -- Notify the employee of the decision.
  INSERT INTO public.team_notifications (
    user_id,
    agency_id,
    title,
    body,
    link,
    read,
    event_key
  )
  VALUES (
    v_requesting_user_id,
    v_agency_id,
    'Leave ' || _status,
    CASE
      WHEN _status = 'Approved'
        THEN 'Your leave request has been approved'
      ELSE 'Your leave request has been rejected'
    END
    || CASE
      WHEN NULLIF(BTRIM(COALESCE(_review_note, '')), '') IS NOT NULL
        THEN '. Review note: ' || LEFT(BTRIM(_review_note), 2000)
      ELSE ''
    END,
    '/team-workspace?tab=leave',
    false,
    'leave-decision:' || _leave_id::text
  )
  ON CONFLICT (user_id, agency_id, event_key)
    WHERE event_key IS NOT NULL
    DO NOTHING;

  RETURN v_updated_id;
END;
$$;

REVOKE ALL ON FUNCTION
  public.review_team_leave_request(uuid, text, text)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
  public.review_team_leave_request(uuid, text, text)
TO authenticated;

-- 7. Safe approved availability RPC.
-- RLS on team_leave restricts employees to their own detailed rows. The team
-- calendar must still show approved absences, so this function exposes only the
-- minimum projection (employee, start, end) for approved records in one agency.
CREATE OR REPLACE FUNCTION public.get_team_leave_availability(_agency_id uuid)
RETURNS TABLE (
  user_id uuid,
  start_date date,
  end_date date
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT public.team_is_member(_agency_id) THEN
    RAISE EXCEPTION 'You are not a member of this agency';
  END IF;

  RETURN QUERY
  SELECT
    l.user_id,
    l.start_date,
    l.end_date
  FROM public.team_leave AS l
  WHERE l.agency_id = _agency_id
    AND l.status = 'Approved';
END;
$$;

REVOKE ALL ON FUNCTION
  public.get_team_leave_availability(uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
  public.get_team_leave_availability(uuid)
TO authenticated;

-- ============================================================
-- End of Part 3D.6 migration.
-- ============================================================