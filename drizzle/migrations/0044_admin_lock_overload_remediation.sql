-- ============================================================
-- CRM OS Part 3D: Admin-lock overload remediation
-- Migration: 0044_admin_lock_overload_remediation
--
-- Forward-only correction for the ambiguous one-argument helper call
-- introduced by migration 0038.
-- ============================================================

-- Preserve the 0038 agency-scoped final-admin check while making the helper
-- call explicit before dropping its defaulted signature.
CREATE OR REPLACE FUNCTION public.prevent_last_admin_role_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_agency_id uuid;
  v_old_role_id uuid;
  v_new_role_id uuid;
  v_old_has_manage boolean;
  v_new_has_manage boolean;
  v_remaining_admins integer;
BEGIN
  IF TG_OP <> 'UPDATE' THEN
    RETURN NEW;
  END IF;

  IF OLD.role_id IS NOT DISTINCT FROM NEW.role_id THEN
    RETURN NEW;
  END IF;

  v_agency_id := NEW.agency_id;
  v_old_role_id := OLD.role_id;
  v_new_role_id := NEW.role_id;

  PERFORM public.team_acquire_admin_lock(v_agency_id, NULL::uuid);

  SELECT 'team.manage' = ANY(COALESCE(permissions, ARRAY[]::text[]))
  INTO v_old_has_manage
  FROM public.agency_roles
  WHERE id = v_old_role_id;

  IF NOT v_old_has_manage THEN
    RETURN NEW;
  END IF;

  SELECT 'team.manage' = ANY(COALESCE(permissions, ARRAY[]::text[]))
  INTO v_new_has_manage
  FROM public.agency_roles
  WHERE id = v_new_role_id;

  IF v_new_has_manage THEN
    RETURN NEW;
  END IF;

  SELECT COUNT(*) INTO v_remaining_admins
  FROM public.agency_members am
  JOIN public.agency_roles ar ON ar.id = am.role_id
  WHERE am.agency_id = v_agency_id
    AND am.id <> NEW.id
    AND 'team.manage' = ANY(COALESCE(ar.permissions, ARRAY[]::text[]));

  IF v_remaining_admins = 0 THEN
    RAISE EXCEPTION 'Cannot change role of the last team administrator. At least one member with team.manage permission must remain in the agency.';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.prevent_last_admin_role_change()
FROM PUBLIC, anon, authenticated;

-- PostgreSQL does not allow CREATE OR REPLACE to remove an existing default
-- argument. Drop both old signatures, then create the sole two-argument
-- function without a default. No CASCADE: fail on unexpected dependencies.
DROP FUNCTION public.team_acquire_admin_lock(uuid);
DROP FUNCTION public.team_acquire_admin_lock(uuid, uuid);

CREATE FUNCTION public.team_acquire_admin_lock(
  _agency_id uuid,
  _role_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_lock_key_1 bigint;
  v_lock_key_2 bigint;
BEGIN
  v_lock_key_1 := ('x' || substr(md5(_agency_id::text), 1, 16))::bit(64)::bigint;
  PERFORM pg_advisory_xact_lock(v_lock_key_1);

  IF _role_id IS NOT NULL THEN
    v_lock_key_2 := ('x' || substr(md5(_role_id::text), 1, 16))::bit(64)::bigint;
    PERFORM pg_advisory_xact_lock(v_lock_key_2);
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.team_acquire_admin_lock(uuid, uuid)
FROM PUBLIC, anon, authenticated;

-- Establish narrow helper EXECUTE access for the owners of all existing
-- SECURITY DEFINER trigger functions that call this helper. The helper retains
-- SECURITY DEFINER ownership and PUBLIC/anon/authenticated remain revoked.
DO $$
DECLARE
  v_helper_oid oid;
  v_trigger_oid oid;
  v_owner_oid oid;
  v_owner_name text;
  v_trigger_oids oid[] := ARRAY[
    to_regprocedure('public.prevent_last_admin_role_change()'),
    to_regprocedure('public.prevent_last_admin_removal()'),
    to_regprocedure('public.prevent_last_admin_role_deletion()'),
    to_regprocedure('public.prevent_last_admin_role_downgrade()')
  ];
BEGIN
  SELECT 'public.team_acquire_admin_lock(uuid, uuid)'::regprocedure
  INTO v_helper_oid;

  FOREACH v_trigger_oid IN ARRAY v_trigger_oids
  LOOP
    IF v_trigger_oid IS NULL THEN
      RAISE EXCEPTION 'Required SECURITY DEFINER trigger function is missing';
    END IF;

    SELECT proowner
    INTO v_owner_oid
    FROM pg_catalog.pg_proc
    WHERE oid = v_trigger_oid;

    IF NOT EXISTS (
      SELECT 1
      FROM pg_catalog.pg_proc
      WHERE oid = v_trigger_oid
        AND prosecdef
    ) THEN
      RAISE EXCEPTION 'Admin trigger function % is not SECURITY DEFINER', v_trigger_oid;
    END IF;

    SELECT rolname
    INTO v_owner_name
    FROM pg_catalog.pg_roles
    WHERE oid = v_owner_oid;

    EXECUTE format(
      'GRANT EXECUTE ON FUNCTION public.team_acquire_admin_lock(uuid, uuid) TO %I',
      v_owner_name
    );
  END LOOP;

  IF pg_catalog.has_function_privilege('anon', v_helper_oid, 'EXECUTE') THEN
    RAISE EXCEPTION 'anon must not receive direct helper EXECUTE access';
  END IF;

  IF pg_catalog.has_function_privilege('authenticated', v_helper_oid, 'EXECUTE') THEN
    RAISE EXCEPTION 'authenticated must not receive direct helper EXECUTE access';
  END IF;
END;
$$;
