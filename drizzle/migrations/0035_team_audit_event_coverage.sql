-- ============================================================
-- CRM OS Part 3D.7: Database-backed activity and audit coverage
-- Migration: 0035_team_audit_event_coverage
--
-- Local migration source only.
-- Do not execute against Lovable Cloud until reviewed.
--
-- Every event below is written through the existing central helper
-- public.activity_write_event(jsonb). No event is inserted into
-- public.activity_events directly, no new audit table is created and
-- the existing activity_events RLS and audit visibility rules apply
-- unchanged.
--
-- Department security (RLS and manager integrity) is NOT part of this
-- file - it lives in 0034_department_security_hardening.sql.
-- ============================================================

-- ============================================================
-- 1. Invitation lifecycle events
-- ============================================================
--    Actual write paths that exist today:
--      created  - INSERT into public.agency_invites (agency member management page)
--      accepted - public.accept_invitation(text) sets used_at / used_by
--      deleted  - DELETE from public.agency_invites (cancel invitation)
--      revoked  - no application write path exists today; the trigger
--                 covers the revoked_at transition for any privileged
--                 database path so the event is never silently lost.
--
--    Never stored: invitation tokens, token hashes, invitation URLs or
--    the invited email address. Only the invitation row id, the role
--    and the department are recorded.
CREATE OR REPLACE FUNCTION public.activity_log_team_invitation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_event text;
  v_title text;
  v_actor uuid;
  v_metadata jsonb;
  v_row record;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_row := OLD;
    v_event := 'team_invitation.deleted';
    v_title := 'Team invitation deleted';
    v_actor := auth.uid();
    v_metadata := jsonb_build_object('role_id', OLD.role_id, 'department', OLD.department);
  ELSE
    v_row := NEW;
    IF TG_OP = 'INSERT' THEN
      v_event := 'team_invitation.created';
      v_title := 'Team invitation created';
      v_actor := NEW.invited_by;
      v_metadata := jsonb_build_object('role_id', NEW.role_id, 'department', NEW.department);
    ELSIF OLD.used_at IS NULL AND NEW.used_at IS NOT NULL THEN
      v_event := 'team_invitation.accepted';
      v_title := 'Team invitation accepted';
      v_actor := NEW.used_by;
      v_metadata := jsonb_build_object('role_id', NEW.role_id, 'department', NEW.department);
    ELSIF OLD.revoked_at IS NULL AND NEW.revoked_at IS NOT NULL THEN
      v_event := 'team_invitation.revoked';
      v_title := 'Team invitation revoked';
      v_actor := auth.uid();
      v_metadata := jsonb_build_object('role_id', NEW.role_id, 'department', NEW.department);
    ELSE
      -- No auditable transition on this update.
      RETURN NEW;
    END IF;
  END IF;

  PERFORM public.activity_write_event(jsonb_build_object(
    'agency_id', v_row.agency_id,
    'product_scope', 'agency_os',
    'actor_id', v_actor,
    'category', 'team',
    'event_type', v_event,
    'title', v_title,
    'description', 'Team invitation lifecycle event',
    'entity_type', 'agency_invite',
    'entity_id', v_row.id::text,
    'source_module', 'agency_invites',
    'path', '/team-workspace?tab=members',
    'status', 'Succeeded',
    'metadata', v_metadata,
    'is_audit', true,
    'dedupe_key', 'team_invitation:' || v_row.id::text || ':' || split_part(v_event, '.', 2),
    'occurred_at', now()
  ));

  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS activity_log_team_invitation ON public.agency_invites;
CREATE TRIGGER activity_log_team_invitation
AFTER INSERT OR UPDATE OR DELETE ON public.agency_invites
FOR EACH ROW EXECUTE FUNCTION public.activity_log_team_invitation();

REVOKE ALL ON FUNCTION public.activity_log_team_invitation()
FROM PUBLIC, anon, authenticated;

-- ============================================================
-- 2. Announcement update and delete events
-- ============================================================
--    The existing creation event (public.activity_log_team_message,
--    'team_message.created') is left untouched. Only announcements are
--    covered here: task comments and project discussions keep their
--    current behaviour. Message bodies are never stored.
CREATE OR REPLACE FUNCTION public.activity_log_team_announcement()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_event text;
  v_title text;
  v_actor uuid;
  v_row record;
  v_previous jsonb;
  v_new jsonb;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_row := OLD;
    v_event := 'team_message.deleted';
    v_title := 'Team announcement deleted';
    v_actor := auth.uid();
    v_previous := jsonb_build_object('title', OLD.title);
    v_new := NULL;
  ELSE
    v_row := NEW;
    v_event := 'team_message.updated';
    v_title := 'Team announcement updated';
    v_actor := COALESCE(auth.uid(), NEW.author_id);
    v_previous := jsonb_build_object('title', OLD.title);
    v_new := jsonb_build_object('title', NEW.title);
  END IF;

  PERFORM public.activity_write_event(jsonb_build_object(
    'agency_id', v_row.agency_id,
    'product_scope', 'agency_os',
    'actor_id', v_actor,
    'category', 'messages',
    'event_type', v_event,
    'title', v_title,
    'description', 'Team announcement content changed',
    'entity_type', 'team_message',
    'entity_id', v_row.id::text,
    'source_module', 'team_messages',
    'path', '/team-workspace?tab=collaboration',
    'status', 'Succeeded',
    'metadata', jsonb_build_object('kind', v_row.kind),
    'previous_value', v_previous,
    'new_value', v_new,
    'is_audit', false,
    'dedupe_key', 'team_message:' || v_row.id::text || ':' || split_part(v_event, '.', 2)
      || ':' || txid_current() || ':' || clock_timestamp(),
    'occurred_at', now()
  ));

  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS activity_log_team_announcement_update ON public.team_messages;
CREATE TRIGGER activity_log_team_announcement_update
AFTER UPDATE ON public.team_messages
FOR EACH ROW
WHEN (NEW.kind = 'announcement')
EXECUTE FUNCTION public.activity_log_team_announcement();

DROP TRIGGER IF EXISTS activity_log_team_announcement_delete ON public.team_messages;
CREATE TRIGGER activity_log_team_announcement_delete
AFTER DELETE ON public.team_messages
FOR EACH ROW
WHEN (OLD.kind = 'announcement')
EXECUTE FUNCTION public.activity_log_team_announcement();

REVOKE ALL ON FUNCTION public.activity_log_team_announcement()
FROM PUBLIC, anon, authenticated;

-- ============================================================
-- 3. Department audit events
-- ============================================================
--    Department security rules live in 0034_department_security_hardening.sql.
CREATE OR REPLACE FUNCTION public.activity_log_agency_department()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_event text;
  v_title text;
  v_actor uuid;
  v_row record;
  v_previous jsonb;
  v_new jsonb;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_row := OLD;
    v_event := 'department.deleted';
    v_title := 'Department deleted: ' || OLD.name;
    v_actor := auth.uid();
    v_previous := jsonb_build_object('name', OLD.name, 'manager_id', OLD.manager_id);
    v_new := NULL;
  ELSE
    v_row := NEW;
    IF TG_OP = 'INSERT' THEN
      v_event := 'department.created';
      v_title := 'Department created: ' || NEW.name;
      v_previous := NULL;
      v_new := jsonb_build_object('name', NEW.name, 'manager_id', NEW.manager_id);
    ELSE
      v_event := 'department.updated';
      v_title := 'Department updated: ' || NEW.name;
      v_previous := jsonb_build_object('name', OLD.name, 'manager_id', OLD.manager_id);
      v_new := jsonb_build_object('name', NEW.name, 'manager_id', NEW.manager_id);
    END IF;
    v_actor := auth.uid();
  END IF;

  PERFORM public.activity_write_event(jsonb_build_object(
    'agency_id', v_row.agency_id,
    'product_scope', 'agency_os',
    'actor_id', v_actor,
    'category', 'team',
    'event_type', v_event,
    'title', v_title,
    'description', 'Agency department configuration changed',
    'entity_type', 'agency_department',
    'entity_id', v_row.id::text,
    'source_module', 'agency_departments',
    'path', '/team-workspace?tab=departments',
    'status', 'Succeeded',
    'metadata', jsonb_build_object('name', v_row.name),
    'previous_value', v_previous,
    'new_value', v_new,
    'is_audit', true,
    'dedupe_key', 'agency_department:' || v_row.id::text || ':' || split_part(v_event, '.', 2)
      || ':' || txid_current() || ':' || clock_timestamp(),
    'occurred_at', now()
  ));

  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS activity_log_agency_department ON public.agency_departments;
CREATE TRIGGER activity_log_agency_department
AFTER INSERT OR UPDATE OR DELETE ON public.agency_departments
FOR EACH ROW EXECUTE FUNCTION public.activity_log_agency_department();

REVOKE ALL ON FUNCTION public.activity_log_agency_department()
FROM PUBLIC, anon, authenticated;

-- ============================================================
-- 4. Leave workflow events
-- ============================================================
--    Submission is recorded for the request owner, approval and
--    rejection for the authenticated reviewer who decided. Review
--    notes, personal reasons and the leave category are never stored.
--    Only real Pending -> Approved / Pending -> Rejected transitions
--    produce a decision event.
CREATE OR REPLACE FUNCTION public.activity_log_team_leave()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_event text;
  v_title text;
  v_actor uuid;
  v_status text;
  v_row record;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_row := NEW;
    v_event := 'leave.submitted';
    v_title := 'Leave request submitted';
    v_actor := NEW.user_id;
    v_status := NEW.status;
  ELSE
    IF OLD.status IS DISTINCT FROM 'Pending'
       OR NEW.status NOT IN ('Approved', 'Rejected') THEN
      RETURN NEW;
    END IF;

    v_row := NEW;
    v_status := NEW.status;
    IF NEW.status = 'Approved' THEN
      v_event := 'leave.approved';
      v_title := 'Leave request approved';
    ELSE
      v_event := 'leave.rejected';
      v_title := 'Leave request rejected';
    END IF;
    v_actor := COALESCE(NEW.reviewed_by, auth.uid());
  END IF;

  PERFORM public.activity_write_event(jsonb_build_object(
    'agency_id', v_row.agency_id,
    'product_scope', 'agency_os',
    'actor_id', v_actor,
    'category', 'team',
    'event_type', v_event,
    'title', v_title,
    'description', 'Leave request ' || lower(split_part(v_event, '.', 2)),
    'entity_type', 'team_leave',
    'entity_id', v_row.id::text,
    'source_module', 'team_leave',
    'path', '/team-workspace?tab=leave',
    'status', v_status,
    'metadata', jsonb_build_object(
      'status', v_status,
      'start_date', v_row.start_date::text,
      'end_date', v_row.end_date::text
    ),
    'is_audit', false,
    'dedupe_key', 'team_leave:' || v_row.id::text || ':' || split_part(v_event, '.', 2)
      || ':' || txid_current() || ':' || clock_timestamp(),
    'occurred_at', now()
  ));

  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS activity_log_team_leave ON public.team_leave;
CREATE TRIGGER activity_log_team_leave
AFTER INSERT OR UPDATE ON public.team_leave
FOR EACH ROW EXECUTE FUNCTION public.activity_log_team_leave();

REVOKE ALL ON FUNCTION public.activity_log_team_leave()
FROM PUBLIC, anon, authenticated;

-- ============================================================
-- End of Part 3D.7 audit event coverage migration.
-- ============================================================
