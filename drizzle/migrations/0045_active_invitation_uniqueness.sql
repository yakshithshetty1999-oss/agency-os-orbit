-- ============================================================
-- CRM OS Part 3D: Active invitation uniqueness
-- Migration: 0045_active_invitation_uniqueness
--
-- Protect INSERT and UPDATE/reissue paths with an agency/email advisory
-- transaction lock. This migration must run in a transaction.
-- ============================================================

-- Stop invitation writers while checking existing rows and installing the
-- enforcement trigger, so no writer can race the preflight.
LOCK TABLE public.agency_invites IN SHARE ROW EXCLUSIVE MODE;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.agency_invites
    WHERE revoked_at IS NULL
      AND used_at IS NULL
      AND expires_at > now()
    GROUP BY agency_id, lower(btrim(email))
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION
      'Duplicate active invitations exist; resolve them before applying migration 0045.';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_active_invitation_uniqueness()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_normalized_email text := lower(btrim(NEW.email));
BEGIN
  IF NEW.revoked_at IS NOT NULL
     OR NEW.used_at IS NOT NULL
     OR NEW.expires_at <= now() THEN
    RETURN NEW;
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(
      NEW.agency_id::text || ':' || v_normalized_email,
      0
    )
  );

  IF EXISTS (
    SELECT 1
    FROM public.agency_invites i
    WHERE i.agency_id = NEW.agency_id
      AND lower(btrim(i.email)) = v_normalized_email
      AND i.revoked_at IS NULL
      AND i.used_at IS NULL
      AND i.expires_at > now()
      AND i.id IS DISTINCT FROM NEW.id
  ) THEN
    RAISE EXCEPTION
      'duplicate active invitation for this agency and normalized email'
      USING ERRCODE = '23505';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_active_invitation_uniqueness
  ON public.agency_invites;

CREATE TRIGGER enforce_active_invitation_uniqueness
BEFORE INSERT OR UPDATE ON public.agency_invites
FOR EACH ROW
EXECUTE FUNCTION public.enforce_active_invitation_uniqueness();

REVOKE ALL ON FUNCTION public.enforce_active_invitation_uniqueness()
FROM PUBLIC, anon, authenticated;
