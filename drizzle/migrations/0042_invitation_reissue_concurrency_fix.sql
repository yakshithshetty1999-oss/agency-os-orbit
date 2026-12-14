-- ============================================================
-- CRM OS Part 3D: Invitation Reissue Concurrency Fix
-- Migration: 0042_invitation_reissue_concurrency_fix
--
-- Local migration source only.
-- Do not execute against Lovable Cloud until reviewed.
--
-- Fixes two gaps in reinvite_team_member (0041):
--
--   1. Row-level lock (SELECT ... FOR UPDATE) is acquired before
--      the eligibility check so that two concurrent reissue calls
--      for the same invitation cannot both pass the check and both
--      overwrite the token, silently invalidating the first caller.
--      This matches the pattern used by accept_invitation (0018).
--
--   2. _new_token length is validated (43–256 characters) before
--      hashing, matching the contract enforced by accept_invitation.
--      The agency_invites_token_hash_format constraint only validates
--      the resulting 64-char hex hash, not the input token strength.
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
  -- Validate token length before doing any database work.
  -- Mirrors the identical check in accept_invitation (0018).
  IF _new_token IS NULL OR char_length(_new_token) < 43 OR char_length(_new_token) > 256 THEN
    RAISE EXCEPTION 'The invitation token must be between 43 and 256 characters.';
  END IF;

  -- Acquire a row-level lock before the eligibility check so that two
  -- concurrent calls for the same invitation cannot both pass the check
  -- and both issue an UPDATE, silently invalidating the first caller's link.
  SELECT * INTO v_invite
  FROM public.agency_invites
  WHERE id = _invite_id
  FOR UPDATE;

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

  -- Hash the new token using the schema-qualified extensions.digest call,
  -- matching the convention established in accept_invitation (0018) and
  -- reinvite_team_member (0041).
  v_new_token_hash := encode(
    extensions.digest(convert_to(_new_token, 'UTF8'), 'sha256'),
    'hex'
  );

  -- Update the invitation with new token and expiry.
  -- The reinvite_in_progress GUC allows the prevent_invitation_unrevocation
  -- trigger to pass for this legitimate path.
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

  RETURN _invite_id;
END;
$$;

REVOKE ALL ON FUNCTION public.reinvite_team_member(uuid, text, timestamptz)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.reinvite_team_member(uuid, text, timestamptz)
TO authenticated;
