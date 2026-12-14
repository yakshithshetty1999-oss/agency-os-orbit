-- ============================================================
-- CRM OS Part 3D: Administrator Concurrency & Invitation Update Fixes
-- Migration: 0038_team_admin_concurrency_and_invitation_update
--
-- Local migration source only.
-- Do not execute against Lovable Cloud until reviewed.
--
-- This migration fixes concurrency issues in 0037 and adds the
-- missing UPDATE RLS policy for invitation revocation (H-003).
-- ============================================================

-- ============================================================
-- 1. Advisory Lock Helper Function
-- ============================================================
-- Provides a consistent, deadlock-free locking mechanism for
-- administrator protection across all trigger functions.
-- Locks are acquired in a deterministic order:
--   1. Agency-level lock (shared across all admin operations)
--   2. Optional role-level lock (for role-specific operations)
-- ============================================================

CREATE OR REPLACE FUNCTION public.team_acquire_admin_lock(_agency_id uuid, _role_id uuid DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_lock_key_1 bigint;
  v_lock_key_2 bigint;
BEGIN
  -- Generate deterministic lock keys from agency_id and optional role_id
  v_lock_key_1 := ('x' || substr(md5(_agency_id::text), 1, 16))::bit(64)::bigint;

  -- Always acquire agency-level lock first
  PERFORM pg_advisory_xact_lock(v_lock_key_1);

  -- If role_id provided, acquire role-level lock second
  IF _role_id IS NOT NULL THEN
    v_lock_key_2 := ('x' || substr(md5(_role_id::text), 1, 16))::bit(64)::bigint;
    PERFORM pg_advisory_xact_lock(v_lock_key_2);
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.team_acquire_admin_lock(uuid, uuid)
FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.team_acquire_admin_lock(_agency_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_lock_key bigint;
BEGIN
  v_lock_key := ('x' || substr(md5(_agency_id::text), 1, 16))::bit(64)::bigint;
  PERFORM pg_advisory_xact_lock(v_lock_key);
END;
$$;

REVOKE ALL ON FUNCTION public.team_acquire_admin_lock(uuid)
FROM PUBLIC, anon, authenticated;


-- ============================================================
-- 2. H-001: Administrator role_id UPDATE protection
-- ============================================================
-- Prevents changing a member's role in a way that would remove
-- the final team.manage administrator from the agency.
-- Uses advisory lock for safe concurrent serialization.
-- ============================================================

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
  -- Only check on UPDATE operations where role_id changes
  IF TG_OP <> 'UPDATE' THEN
    RETURN NEW;
  END IF;

  IF OLD.role_id IS NOT DISTINCT FROM NEW.role_id THEN
    RETURN NEW;
  END IF;

  v_agency_id := NEW.agency_id;
  v_old_role_id := OLD.role_id;
  v_new_role_id := NEW.role_id;

  -- Acquire advisory lock for this agency to serialize admin changes
  PERFORM public.team_acquire_admin_lock(v_agency_id);

  -- Check if old role had team.manage
  SELECT 'team.manage' = ANY(COALESCE(permissions, ARRAY[]::text[]))
  INTO v_old_has_manage
  FROM public.agency_roles
  WHERE id = v_old_role_id;

  -- If old role didn't have team.manage, no protection needed
  IF NOT v_old_has_manage THEN
    RETURN NEW;
  END IF;

  -- Check if new role has team.manage
  SELECT 'team.manage' = ANY(COALESCE(permissions, ARRAY[]::text[]))
  INTO v_new_has_manage
  FROM public.agency_roles
  WHERE id = v_new_role_id;

  -- If new role also has team.manage, admin status preserved
  IF v_new_has_manage THEN
    RETURN NEW;
  END IF;

  -- Member is losing team.manage permission. Count remaining admins.
  -- Exclude this member from the count.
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

DROP TRIGGER IF EXISTS prevent_last_admin_role_change ON public.agency_members;
CREATE TRIGGER prevent_last_admin_role_change
BEFORE UPDATE ON public.agency_members
FOR EACH ROW EXECUTE FUNCTION public.prevent_last_admin_role_change();

REVOKE ALL ON FUNCTION public.prevent_last_admin_role_change()
FROM PUBLIC, anon, authenticated;


-- ============================================================
-- 3. H-001/H-002: Add advisory locks to existing triggers
-- ============================================================
-- Replace the existing trigger functions with lock-protected versions.
-- Lock ordering: agency lock first, then role lock (if applicable).
-- ============================================================

-- 3a. Updated prevent_last_admin_removal with advisory lock
CREATE OR REPLACE FUNCTION public.prevent_last_admin_removal()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_agency_id uuid;
  v_role_id uuid;
  v_has_manage_perm boolean;
  v_remaining_admins integer;
BEGIN
  IF TG_OP <> 'DELETE' THEN
    RETURN OLD;
  END IF;

  v_agency_id := OLD.agency_id;
  v_role_id := OLD.role_id;

  -- Acquire advisory lock to serialize with other admin operations
  PERFORM public.team_acquire_admin_lock(v_agency_id, v_role_id);

  SELECT EXISTS (
    SELECT 1 FROM public.agency_roles
    WHERE id = v_role_id
      AND 'team.manage' = ANY(COALESCE(permissions, ARRAY[]::text[]))
  ) INTO v_has_manage_perm;

  IF NOT v_has_manage_perm THEN
    RETURN OLD;
  END IF;

  SELECT COUNT(*) INTO v_remaining_admins
  FROM public.agency_members am
  JOIN public.agency_roles ar ON ar.id = am.role_id
  WHERE am.agency_id = v_agency_id
    AND am.id <> OLD.id
    AND 'team.manage' = ANY(COALESCE(ar.permissions, ARRAY[]::text[]));

  IF v_remaining_admins = 0 THEN
    RAISE EXCEPTION 'Cannot remove the last team administrator. At least one member with team.manage permission must remain in the agency.';
  END IF;

  RETURN OLD;
END;
$$;

-- Trigger already exists, function is replaced automatically


-- 3b. Updated prevent_last_admin_role_deletion with advisory lock
CREATE OR REPLACE FUNCTION public.prevent_last_admin_role_deletion()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_agency_id uuid;
  v_role_has_manage boolean;
  v_other_manage_roles integer;
  v_members_with_this_role integer;
BEGIN
  IF TG_OP <> 'DELETE' THEN
    RETURN OLD;
  END IF;

  v_agency_id := OLD.agency_id;

  -- Acquire advisory lock for this agency + role
  PERFORM public.team_acquire_admin_lock(v_agency_id, OLD.id);

  SELECT 'team.manage' = ANY(COALESCE(OLD.permissions, ARRAY[]::text[]))
  INTO v_role_has_manage;

  IF NOT v_role_has_manage THEN
    RETURN OLD;
  END IF;

  SELECT COUNT(*) INTO v_other_manage_roles
  FROM public.agency_roles
  WHERE agency_id = v_agency_id
    AND id <> OLD.id
    AND 'team.manage' = ANY(COALESCE(permissions, ARRAY[]::text[]));

  IF v_other_manage_roles > 0 THEN
    RETURN OLD;
  END IF;

  SELECT COUNT(*) INTO v_members_with_this_role
  FROM public.agency_members
  WHERE agency_id = v_agency_id
    AND role_id = OLD.id;

  IF v_members_with_this_role > 0 THEN
    RAISE EXCEPTION 'Cannot delete the last role with team.manage permission while members are assigned to it. Reassign those members first.';
  END IF;

  RAISE EXCEPTION 'Cannot delete the last role with team.manage permission. At least one such role must exist in the agency.';
END;
$$;


-- 3c. Updated prevent_last_admin_role_downgrade with advisory lock
CREATE OR REPLACE FUNCTION public.prevent_last_admin_role_downgrade()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_agency_id uuid;
  v_old_has_manage boolean;
  v_new_has_manage boolean;
  v_other_manage_roles integer;
  v_members_with_this_role integer;
BEGIN
  IF TG_OP <> 'UPDATE' THEN
    RETURN NEW;
  END IF;

  v_agency_id := NEW.agency_id;

  -- Acquire advisory lock for this agency + role
  PERFORM public.team_acquire_admin_lock(v_agency_id, NEW.id);

  v_old_has_manage := 'team.manage' = ANY(COALESCE(OLD.permissions, ARRAY[]::text[]));
  v_new_has_manage := 'team.manage' = ANY(COALESCE(NEW.permissions, ARRAY[]::text[]));

  IF v_old_has_manage AND v_new_has_manage THEN
    RETURN NEW;
  END IF;

  IF NOT v_old_has_manage THEN
    RETURN NEW;
  END IF;

  SELECT COUNT(*) INTO v_other_manage_roles
  FROM public.agency_roles
  WHERE agency_id = v_agency_id
    AND id <> NEW.id
    AND 'team.manage' = ANY(COALESCE(permissions, ARRAY[]::text[]));

  IF v_other_manage_roles > 0 THEN
    RETURN NEW;
  END IF;

  SELECT COUNT(*) INTO v_members_with_this_role
  FROM public.agency_members
  WHERE agency_id = v_agency_id
    AND role_id = NEW.id;

  IF v_members_with_this_role > 0 THEN
    RAISE EXCEPTION 'Cannot remove team.manage permission from the last role granting it while members are assigned. Reassign those members first.';
  END IF;

  RAISE EXCEPTION 'Cannot remove team.manage permission from the last role granting it. At least one role with team.manage must exist.';
END;
$$;


-- ============================================================
-- 4. H-003: Invitation revocation UPDATE RLS policy
-- ============================================================
-- Migration 0018 dropped the "Managers write invites" FOR ALL policy
-- and explicitly REVOKE UPDATE on agency_invites from authenticated.
-- We need a narrowly-scoped UPDATE policy for revoked_at only.
-- ============================================================

-- First, restore UPDATE privilege for authenticated role
GRANT UPDATE (revoked_at) ON public.agency_invites TO authenticated;

-- Create a column-level UPDATE policy for revocation only
-- Only permits setting revoked_at from NULL to a timestamp
-- Prevents unrevoking (revoked_at -> NULL) and changing other columns
DROP POLICY IF EXISTS "Managers revoke invitations" ON public.agency_invites;
CREATE POLICY "Managers revoke invitations"
ON public.agency_invites
FOR UPDATE
TO authenticated
USING (
  public.team_has_perm(agency_id, 'team.manage')
  AND revoked_at IS NULL  -- Only active invitations can be revoked
)
WITH CHECK (
  public.team_has_perm(agency_id, 'team.manage')
  AND revoked_at IS NOT NULL  -- Must set revoked_at (cannot clear it)
  -- Note: column-level grant ensures only revoked_at can be modified
);

-- Also ensure the existing DELETE policy remains for "cancel" operations
-- (already exists from 0018: "Managers cancel invitations")


-- ============================================================
-- 5. H-003: Ensure audit trigger handles revocation correctly
-- ============================================================
-- The audit trigger in 0035 already handles revoked_at transitions.
-- No changes needed, but verify the dedupe_key is correct for revocation.
-- ============================================================
-- (No action needed - 0035 activity_log_team_invitation already covers this)


-- ============================================================
-- End of Part 3D concurrency and invitation update migration.
-- ============================================================
