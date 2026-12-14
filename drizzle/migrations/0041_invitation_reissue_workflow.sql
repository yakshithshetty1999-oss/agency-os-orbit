-- ============================================================
-- CRM OS Part 3D: Invitation Reissue Workflow (H-02)
-- Migration: 0041_invitation_reissue_workflow
--
-- Local migration source only.
-- Do not execute against Lovable Cloud until reviewed.
--
-- Fixes the invitation reissue workflow by modifying the unique constraint
-- to allow re-invitation after revocation, expiry, or acceptance.
-- ============================================================

DO $$
BEGIN
  IF to_regprocedure('extensions.digest(bytea,text)') IS NULL THEN
    RAISE EXCEPTION 'Required function extensions.digest(bytea,text) is missing. Enable pgcrypto in the extensions schema before applying migration 0041.';
  END IF;
END;
$$;

-- ============================================================
-- 1. Replace the unique constraint on (agency_id, email)
-- ============================================================
-- The current unique constraint prevents any re-invitation.
-- We drop it and use a trigger to enforce uniqueness for
-- active (not revoked, not used, not expired) invitations.
-- ============================================================

-- Drop the existing unique constraint
ALTER TABLE public.agency_invites
DROP CONSTRAINT IF EXISTS agency_invites_agency_id_email_key;

-- ============================================================
-- 2. Add a trigger to enforce active invitation uniqueness
-- ============================================================
-- Before inserting a new invitation, check if there's already
-- an active (not revoked, not used, not expired) invitation
-- for the same agency and email.
-- ============================================================

CREATE OR REPLACE FUNCTION public.enforce_active_invitation_uniqueness()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  -- Check for existing active invitation for same agency and email
  IF EXISTS (
    SELECT 1 FROM public.agency_invites
    WHERE agency_id = NEW.agency_id
      AND email = NEW.email
      AND revoked_at IS NULL
      AND used_at IS NULL
      AND expires_at > now()
  ) THEN
    RAISE EXCEPTION 'An active invitation already exists for this email address in this agency. Revoke the existing invitation first.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_active_invitation_uniqueness ON public.agency_invites;
CREATE TRIGGER enforce_active_invitation_uniqueness
BEFORE INSERT ON public.agency_invites
FOR EACH ROW EXECUTE FUNCTION public.enforce_active_invitation_uniqueness();

REVOKE ALL ON FUNCTION public.enforce_active_invitation_uniqueness()
FROM PUBLIC, anon, authenticated;


-- ============================================================
-- 3. Add a secure re-invitation RPC function
-- ============================================================
-- Provides a safe way to re-invite the same email address
-- by generating a new token and preserving audit history.
-- ============================================================

CREATE OR REPLACE FUNCTION public.reinvite_team_member(
  _invite_id uuid,
  _new_token text,
  _new_expires_at timestamptz
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_invite public.agency_invites%ROWTYPE;
  v_new_token_hash text;
BEGIN
  -- Verify the invitation exists and is revoked/expired/used
  SELECT * INTO v_invite
  FROM public.agency_invites
  WHERE id = _invite_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invitation not found';
  END IF;

  -- Check if invitation is eligible for reissue
  IF v_invite.revoked_at IS NULL AND v_invite.used_at IS NULL AND v_invite.expires_at > now() THEN
    RAISE EXCEPTION 'Cannot reissue an active pending invitation. Revoke it first.';
  END IF;

  -- Verify the actor has team.manage permission for this agency
  IF NOT public.team_has_perm(v_invite.agency_id, 'team.manage') THEN
    RAISE EXCEPTION 'You do not have permission to reissue invitations for this agency';
  END IF;

  -- Hash the new token. pgcrypto is installed in the "extensions" schema in
  -- Lovable Cloud, and this function runs with SET search_path = pg_catalog,
  -- public, so the call must be schema qualified. This is the same convention
  -- already used by 0018 accept_invitation.
  -- extensions.digest(bytea, text) returns bytea and encode(bytea, 'hex')
  -- returns text, so the value is still the 64 character lowercase hex string
  -- required by the agency_invites_token_hash_format check constraint.
  v_new_token_hash := encode(
    extensions.digest(convert_to(_new_token, 'UTF8'), 'sha256'),
    'hex'
  );

  -- Update the invitation with new token and expiry
  -- Also update created_at to now() to satisfy expiry window constraint
  PERFORM set_config('app.reinvite_in_progress', 'true', true);
  UPDATE public.agency_invites
  SET
    token_hash = v_new_token_hash,
    expires_at = _new_expires_at,
    created_at = now(),
    revoked_at = NULL,
    used_at = NULL,
    used_by = NULL,
    invited_by = auth.uid()
  WHERE id = _invite_id;
  PERFORM set_config('app.reinvite_in_progress', 'false', true);

  -- Return the new invitation ID
  RETURN _invite_id;
END;
$$;

REVOKE ALL ON FUNCTION public.reinvite_team_member(uuid, text, timestamptz)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.reinvite_team_member(uuid, text, timestamptz)
TO authenticated;


-- ============================================================
-- 3. Update prevent_invitation_unrevocation trigger to allow re-invitation
-- ============================================================
-- Modify the trigger to check for the re-invitation context variable
-- ============================================================

CREATE OR REPLACE FUNCTION public.prevent_invitation_unrevocation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  -- Allow unrevocation if it's a legitimate re-invitation
  IF current_setting('app.reinvite_in_progress', true) = 'true' THEN
    RETURN NEW;
  END IF;

  -- Prevent unrevocation: revoked_at cannot go from non-NULL to NULL
  IF OLD.revoked_at IS NOT NULL AND NEW.revoked_at IS NULL THEN
    RAISE EXCEPTION 'Cannot unrevoke an invitation. Revoked invitations must remain revoked for audit history.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS prevent_invitation_unrevocation ON public.agency_invites;
CREATE TRIGGER prevent_invitation_unrevocation
BEFORE UPDATE ON public.agency_invites
FOR EACH ROW
WHEN (OLD.revoked_at IS NOT NULL AND NEW.revoked_at IS NULL)
EXECUTE FUNCTION public.prevent_invitation_unrevocation();

REVOKE ALL ON FUNCTION public.prevent_invitation_unrevocation()
FROM PUBLIC, anon, authenticated;


-- ============================================================
-- 3. Update audit trigger to handle re-invitation events
-- ============================================================
-- Drop and recreate the audit trigger with re-invitation support
-- ============================================================

DROP TRIGGER IF EXISTS activity_log_team_invitation ON public.agency_invites;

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
    ELSIF (OLD.revoked_at IS NOT NULL OR OLD.used_at IS NOT NULL OR OLD.expires_at <= now())
          AND NEW.revoked_at IS NULL AND NEW.used_at IS NULL AND NEW.expires_at > now()
          AND (NEW.token_hash IS DISTINCT FROM OLD.token_hash
               OR NEW.created_at IS DISTINCT FROM OLD.created_at) THEN
      -- Reissue. reinvite_team_member resets a revoked, expired or used
      -- invitation back to pending and rotates the token. The three
      -- eligibility paths are detected from the row transition itself:
      -- only a SECURITY DEFINER function can write token_hash / created_at
      -- (authenticated may update revoked_at only), so the transition
      -- cannot be forged by a client.
      v_event := 'team_invitation.reinvited';
      v_title := 'Team invitation reissued';
      v_actor := auth.uid();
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
    'dedupe_key', 'team_invitation:' || v_row.id::text || ':' || split_part(v_event, '.', 2)
      || ':' || txid_current() || ':' || clock_timestamp(),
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
-- End of Part 3D invitation reissue workflow migration.
-- ============================================================
