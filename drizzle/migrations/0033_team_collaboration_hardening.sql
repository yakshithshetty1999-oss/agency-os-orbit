-- ============================================================
-- CRM OS Part 3D.5: Team Collaboration remediation
-- Migration: 0033_team_collaboration_hardening
--
-- Local migration source only.
-- Do not execute against Lovable Cloud until reviewed.
-- ============================================================

-- 1. Announcement edit timestamps. Existing rows inherit their creation time
--    so the UI does not present the migration time as an edit.
ALTER TABLE public.team_messages
  ADD COLUMN IF NOT EXISTS updated_at timestamptz;

UPDATE public.team_messages
SET updated_at = created_at
WHERE updated_at IS NULL;

ALTER TABLE public.team_messages
  ALTER COLUMN updated_at SET DEFAULT now(),
  ALTER COLUMN updated_at SET NOT NULL;

-- 2. Announcement identity and scope are immutable. The guard also keeps
--    updated_at accurate for every future message update.
CREATE OR REPLACE FUNCTION public.team_message_update_guard()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  NEW.updated_at := now();

  IF OLD.kind = 'announcement' OR NEW.kind = 'announcement' THEN
    IF OLD.kind IS DISTINCT FROM 'announcement'
       OR NEW.kind IS DISTINCT FROM 'announcement' THEN
      RAISE EXCEPTION 'Announcement type cannot be changed';
    END IF;

    IF NEW.id IS DISTINCT FROM OLD.id THEN
      RAISE EXCEPTION 'Announcement id cannot be changed';
    END IF;

    IF NEW.author_id IS DISTINCT FROM OLD.author_id THEN
      RAISE EXCEPTION 'Announcement author cannot be changed';
    END IF;

    IF NEW.agency_id IS DISTINCT FROM OLD.agency_id THEN
      RAISE EXCEPTION 'Announcement agency cannot be changed';
    END IF;

    IF NEW.task_id IS NOT NULL OR NEW.project_id IS NOT NULL THEN
      RAISE EXCEPTION 'Announcements cannot be linked to tasks or projects';
    END IF;

    IF NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'Announcement creation time cannot be changed';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS team_message_update_guard ON public.team_messages;
CREATE TRIGGER team_message_update_guard
BEFORE UPDATE ON public.team_messages
FOR EACH ROW EXECUTE FUNCTION public.team_message_update_guard();

REVOKE ALL ON FUNCTION public.team_message_update_guard()
FROM PUBLIC, anon, authenticated;

-- 3. Author-only announcement updates. Task comments, project discussions and
--    workspace discussions remain read/insert/delete-only under existing RLS.
DROP POLICY IF EXISTS "Authors update own announcements" ON public.team_messages;
CREATE POLICY "Authors update own announcements"
ON public.team_messages
FOR UPDATE
TO authenticated
USING (
  author_id = (SELECT auth.uid())
  AND kind = 'announcement'
  AND public.team_is_member(agency_id)
  AND task_id IS NULL
  AND project_id IS NULL
)
WITH CHECK (
  author_id = (SELECT auth.uid())
  AND kind = 'announcement'
  AND public.team_is_member(agency_id)
  AND task_id IS NULL
  AND project_id IS NULL
  AND title IS NOT NULL
  AND length(btrim(title)) > 0
  AND length(btrim(body)) > 0
);

-- 4. Scoped read indexes for the collaboration page.
CREATE INDEX IF NOT EXISTS team_messages_agency_kind_created_idx
  ON public.team_messages (agency_id, kind, created_at DESC);

CREATE INDEX IF NOT EXISTS team_notifications_agency_user_created_idx
  ON public.team_notifications (agency_id, user_id, created_at DESC);

-- 5. Point existing announcement notifications at the canonical hub.
UPDATE public.team_notifications
SET link = '/team-workspace?tab=collaboration'
WHERE link = '/workspace'
  AND title LIKE 'Announcement:%';

-- 6. Idempotent notification helper. The existing team_notify contract is not
--    changed so Part 3C task notifications keep their current behaviour.
CREATE OR REPLACE FUNCTION public.team_notify_event(
  _user uuid,
  _agency uuid,
  _title text,
  _body text,
  _link text,
  _event_key text
)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  INSERT INTO public.team_notifications (
    user_id,
    agency_id,
    title,
    body,
    link,
    event_key
  )
  SELECT
    _user,
    _agency,
    _title,
    _body,
    _link,
    _event_key
  WHERE _user IS NOT NULL
    AND _user IS DISTINCT FROM auth.uid()
  ON CONFLICT (user_id, agency_id, event_key)
    WHERE event_key IS NOT NULL
    DO NOTHING;
$$;

REVOKE ALL ON FUNCTION public.team_notify_event(uuid, uuid, text, text, text, text)
FROM PUBLIC, anon, authenticated;

-- 7. Announcement mentions are notified once. Mentioned members are excluded
--    from the all-member broadcast, and both paths use stable event keys.
CREATE OR REPLACE FUNCTION public.team_message_notify()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  u uuid;
  t record;
  who text;
  link text;
BEGIN
  SELECT display_name INTO who
  FROM public.agency_members
  WHERE user_id = NEW.author_id
    AND agency_id = NEW.agency_id;

  link := CASE
    WHEN NEW.task_id IS NOT NULL THEN '/team-tasks?task=' || NEW.task_id
    WHEN NEW.project_id IS NOT NULL THEN '/team-projects'
    ELSE '/team-workspace?tab=collaboration'
  END;

  FOREACH u IN ARRAY NEW.mentions LOOP
    IF EXISTS (
      SELECT 1
      FROM public.agency_members
      WHERE user_id = u
        AND agency_id = NEW.agency_id
    ) THEN
      PERFORM public.team_notify_event(
        u,
        NEW.agency_id,
        coalesce(who, 'Someone') || ' mentioned you',
        left(NEW.body, 140),
        link,
        'team_message_mention:' || NEW.id::text || ':' || u::text
      );
    END IF;
  END LOOP;

  IF NEW.task_id IS NOT NULL THEN
    SELECT * INTO t FROM public.team_tasks WHERE id = NEW.task_id;

    INSERT INTO public.team_task_activity (task_id, agency_id, actor_id, action, detail)
    VALUES (NEW.task_id, NEW.agency_id, NEW.author_id, NEW.kind, left(NEW.body, 200));

    IF NOT (t.assignee_id = ANY(NEW.mentions)) THEN
      PERFORM public.team_notify(
        t.assignee_id,
        NEW.agency_id,
        'New ' || NEW.kind || ' on your task',
        t.title,
        '/team-tasks?task=' || t.id
      );
    END IF;
  END IF;

  IF NEW.kind = 'announcement' THEN
    INSERT INTO public.team_notifications (
      user_id,
      agency_id,
      title,
      body,
      link,
      event_key
    )
    SELECT
      user_id,
      NEW.agency_id,
      'Announcement: ' || coalesce(NEW.title, ''),
      left(NEW.body, 140),
      '/team-workspace?tab=collaboration',
      'team_message_announcement:' || NEW.id::text || ':' || user_id::text
    FROM public.agency_members
    WHERE agency_id = NEW.agency_id
      AND user_id <> NEW.author_id
      AND NOT (user_id = ANY(COALESCE(NEW.mentions, ARRAY[]::uuid[])))
    ON CONFLICT (user_id, agency_id, event_key)
      WHERE event_key IS NOT NULL
      DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

-- ============================================================
-- End of Part 3D.5 collaboration remediation migration.
-- ============================================================
