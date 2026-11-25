ALTER TABLE public.agency_invites
  ADD COLUMN token_hash text,
  ADD COLUMN expires_at timestamptz,
  ADD COLUMN used_at timestamptz,
  ADD COLUMN used_by uuid,
  ADD COLUMN revoked_at timestamptz;

UPDATE public.agency_invites
SET expires_at = created_at + interval '7 days'
WHERE expires_at IS NULL;

UPDATE public.agency_invites
SET revoked_at = now()
WHERE token_hash IS NULL AND used_at IS NULL AND revoked_at IS NULL;

ALTER TABLE public.agency_invites
  ALTER COLUMN expires_at SET DEFAULT (now() + interval '7 days'),
  ALTER COLUMN expires_at SET NOT NULL;

ALTER TABLE public.agency_invites
  ADD CONSTRAINT agency_invites_token_hash_format CHECK (token_hash IS NULL OR token_hash ~ '^[0-9a-f]{64}$'),
  ADD CONSTRAINT agency_invites_expiry_window CHECK (expires_at > created_at AND expires_at <= created_at + interval '7 days'),
  ADD CONSTRAINT agency_invites_used_by_required CHECK (used_at IS NULL OR used_by IS NOT NULL);

CREATE UNIQUE INDEX agency_invites_token_hash_unique
  ON public.agency_invites (token_hash)
  WHERE token_hash IS NOT NULL;
CREATE INDEX agency_invites_pending_idx
  ON public.agency_invites (agency_id, expires_at)
  WHERE used_at IS NULL AND revoked_at IS NULL;

DROP POLICY IF EXISTS "Invites visible" ON public.agency_invites;
DROP POLICY IF EXISTS "Managers write invites" ON public.agency_invites;

CREATE POLICY "Managers read invitations"
ON public.agency_invites FOR SELECT TO authenticated
USING (public.team_has_perm(agency_id, 'team.manage'));

CREATE POLICY "Managers create invitations"
ON public.agency_invites FOR INSERT TO authenticated
WITH CHECK (
  public.team_has_perm(agency_id, 'team.manage')
  AND invited_by = auth.uid()
  AND token_hash ~ '^[0-9a-f]{64}$'
  AND expires_at > created_at
  AND expires_at <= created_at + interval '7 days'
  AND used_at IS NULL
  AND used_by IS NULL
  AND revoked_at IS NULL
  AND EXISTS (
    SELECT 1 FROM public.agency_roles r
    WHERE r.id = public.agency_invites.role_id
      AND r.agency_id = public.agency_invites.agency_id
  )
);

CREATE POLICY "Managers cancel invitations"
ON public.agency_invites FOR DELETE TO authenticated
USING (public.team_has_perm(agency_id, 'team.manage'));

REVOKE INSERT ON public.agency_members FROM authenticated;
REVOKE UPDATE ON public.agency_invites FROM authenticated;

CREATE OR REPLACE FUNCTION public.team_accept_invites(_display_name text)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  RAISE EXCEPTION 'A secure invitation token is required';
END;
$$;
REVOKE EXECUTE ON FUNCTION public.team_accept_invites(text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.accept_invitation(_token text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_email text;
  v_display_name text;
  v_token_hash text;
  v_invite public.agency_invites%ROWTYPE;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Sign in before accepting this invitation.';
  END IF;

  SELECT
    lower(u.email),
    coalesce(
      nullif(btrim(u.raw_user_meta_data ->> 'display_name'), ''),
      nullif(split_part(u.email, '@', 1), ''),
      'Team member'
    )
  INTO v_email, v_display_name
  FROM auth.users u
  WHERE u.id = v_user_id
    AND u.email_confirmed_at IS NOT NULL
    AND u.email IS NOT NULL;

  IF v_email IS NULL THEN
    RAISE EXCEPTION 'Confirm your email address before accepting this invitation.';
  END IF;

  IF _token IS NULL OR char_length(_token) < 43 OR char_length(_token) > 256 THEN
    RAISE EXCEPTION 'This invitation link is invalid.';
  END IF;

  v_token_hash := encode(extensions.digest(convert_to(_token, 'UTF8'), 'sha256'), 'hex');

  SELECT * INTO v_invite
  FROM public.agency_invites i
  WHERE i.token_hash = v_token_hash
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'This invitation link is invalid or has already been used.';
  END IF;

  IF v_invite.used_at IS NOT NULL THEN
    RAISE EXCEPTION 'This invitation has already been used.';
  END IF;
  IF v_invite.revoked_at IS NOT NULL THEN
    RAISE EXCEPTION 'This invitation has been revoked. Ask for a new invitation.';
  END IF;
  IF v_invite.expires_at <= now() OR v_invite.expires_at > v_invite.created_at + interval '7 days' THEN
    RAISE EXCEPTION 'This invitation has expired. Ask for a new invitation.';
  END IF;
  IF lower(v_invite.email) IS DISTINCT FROM v_email THEN
    RAISE EXCEPTION 'This invitation belongs to a different email address.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.agency_members m WHERE m.user_id = v_user_id) THEN
    RAISE EXCEPTION 'You already belong to an agency.';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.agency_roles r
    WHERE r.id = v_invite.role_id AND r.agency_id = v_invite.agency_id
  ) THEN
    RAISE EXCEPTION 'This invitation is invalid. Ask for a new invitation.';
  END IF;

  INSERT INTO public.agency_members (
    agency_id, user_id, role_id, display_name, email, department
  ) VALUES (
    v_invite.agency_id, v_user_id, v_invite.role_id, v_display_name, v_email, v_invite.department
  );

  UPDATE public.agency_invites
  SET used_at = now(), used_by = v_user_id
  WHERE id = v_invite.id;

  INSERT INTO public.team_notifications (user_id, agency_id, title, body)
  SELECT
    m.user_id,
    v_invite.agency_id,
    'New team member',
    v_display_name || ' joined the agency'
  FROM public.agency_members m
  JOIN public.agency_roles r ON r.id = m.role_id
  WHERE m.agency_id = v_invite.agency_id
    AND 'team.manage' = ANY(r.permissions)
    AND m.user_id <> v_user_id;

  RETURN v_invite.agency_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.accept_invitation(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_invitation(text) TO authenticated;