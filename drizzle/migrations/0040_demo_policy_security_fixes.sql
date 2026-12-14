-- ============================================================
-- CRM OS Part 3D: Demo Policy Security Fixes
-- Migration: 0040_demo_policy_security_fixes
--
-- Local migration source only.
-- Do not execute against Lovable Cloud until reviewed.
--
-- Fixes demo policy overrides that weaken security in non-demo mode:
-- 1. Prevent invitation unrevocation (revoked_at NULL -> non-NULL -> NULL)
-- 2. Prevent invitation permanent deletion
-- 3. Prevent system role (is_system) deletion/downgrade
-- 4. Add explicit UPDATE column restrictions for agency_invites
--
-- Uses RESTRICTIVE policies that combine with AND with existing
-- demo policies, ensuring security restrictions cannot be bypassed.
-- Column comparison logic moved to triggers where OLD is available.
-- ============================================================

-- ============================================================
-- 1. Prevent invitation unrevocation via trigger
-- ============================================================
-- The RLS WITH CHECK only sees NEW values. To prevent unrevocation
-- (revoked_at: non-NULL -> NULL), we need a trigger that checks OLD.
-- ============================================================

CREATE OR REPLACE FUNCTION public.prevent_invitation_unrevocation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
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
-- 2. Prevent invitation permanent deletion
-- ============================================================
-- Add a RESTRICTIVE policy that denies DELETE for authenticated users.
-- This combines with AND with demo policies, so even when demo
-- policies evaluate to TRUE (non-demo mode), our FALSE condition
-- will deny the operation.
-- ============================================================

-- First, ensure the old DELETE policy is gone (0039 should have dropped it)
DROP POLICY IF EXISTS "Managers cancel invitations" ON public.agency_invites;
DROP POLICY IF EXISTS "Prevent invitation deletion" ON public.agency_invites;

CREATE POLICY "Prevent invitation deletion"
ON public.agency_invites
AS RESTRICTIVE
FOR DELETE
TO authenticated
USING (false);

-- Service role still needs to be able to delete for admin cleanup
-- Service role bypasses RLS, so no policy needed


-- ============================================================
-- 3. Prevent system role permission downgrade via trigger
-- ============================================================
-- System roles should not have their permissions reduced.
-- Use a trigger since policies cannot reference OLD values.
-- ============================================================

CREATE OR REPLACE FUNCTION public.prevent_system_role_permission_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  -- Prevent permission reduction for system roles
  IF OLD.is_system AND NOT (NEW.permissions @> OLD.permissions) THEN
    RAISE EXCEPTION 'Cannot remove permissions from a system role (is_system = true).';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS prevent_system_role_permission_change ON public.agency_roles;
CREATE TRIGGER prevent_system_role_permission_change
BEFORE UPDATE ON public.agency_roles
FOR EACH ROW
WHEN (OLD.is_system AND NOT (NEW.permissions @> OLD.permissions))
EXECUTE FUNCTION public.prevent_system_role_permission_change();

REVOKE ALL ON FUNCTION public.prevent_system_role_permission_change()
FROM PUBLIC, anon, authenticated;


-- ============================================================
-- 4. Explicit column-level UPDATE restrictions for agency_invites
-- ============================================================
-- The column-level GRANT on revoked_at is not enough - we need
-- to ensure authenticated cannot UPDATE other columns.
-- Revoke UPDATE on all columns, then grant only on revoked_at.
-- ============================================================

-- Revoke UPDATE on all columns from authenticated
REVOKE UPDATE ON public.agency_invites FROM authenticated;

-- Grant UPDATE only on revoked_at
GRANT UPDATE (revoked_at) ON public.agency_invites TO authenticated;


-- ============================================================
-- 5. Strengthen invitation UPDATE RLS policy
-- ============================================================
-- The existing "Managers revoke invitations" policy is PERMISSIVE.
-- Add a RESTRICTIVE policy that enforces revoked_at cannot be
-- set to NULL. Column-level GRANT prevents other column updates.
-- ============================================================

-- Update the existing policy to be more explicit
DROP POLICY IF EXISTS "Managers revoke invitations" ON public.agency_invites;

CREATE POLICY "Managers revoke invitations"
ON public.agency_invites
AS PERMISSIVE
FOR UPDATE
TO authenticated
USING (
  public.team_has_perm(agency_id, 'team.manage')
  AND revoked_at IS NULL
)
WITH CHECK (
  public.team_has_perm(agency_id, 'team.manage')
  AND revoked_at IS NOT NULL
);

-- Add a RESTRICTIVE policy that enforces the same restrictions
-- This combines with AND with the PERMISSIVE policy and demo policies
DROP POLICY IF EXISTS "Enforce invitation revocation integrity" ON public.agency_invites;

CREATE POLICY "Enforce invitation revocation integrity"
ON public.agency_invites
AS RESTRICTIVE
FOR UPDATE
TO authenticated
USING (
  public.team_has_perm(agency_id, 'team.manage')
  AND revoked_at IS NULL
)
WITH CHECK (
  public.team_has_perm(agency_id, 'team.manage')
  AND revoked_at IS NOT NULL
);


-- ============================================================
-- 3. Prevent system role (is_system) deletion
-- ============================================================
-- System roles (Agency Owner, etc.) should never be deleted.
-- Add a RESTRICTIVE policy that denies DELETE for is_system roles.
-- ============================================================

DROP POLICY IF EXISTS "Prevent system role deletion" ON public.agency_roles;

CREATE POLICY "Prevent system role deletion"
ON public.agency_roles
AS RESTRICTIVE
FOR DELETE
TO authenticated
USING (NOT is_system);


-- ============================================================
-- 4. Prevent system role permission downgrade via trigger
-- ============================================================
-- System roles should not have their permissions reduced.
-- Use a trigger since policies cannot reference OLD values.
-- ============================================================

CREATE OR REPLACE FUNCTION public.prevent_system_role_permission_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  -- Prevent permission reduction for system roles
  IF OLD.is_system AND NOT (NEW.permissions @> OLD.permissions) THEN
    RAISE EXCEPTION 'Cannot remove permissions from a system role (is_system = true).';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS prevent_system_role_permission_change ON public.agency_roles;
CREATE TRIGGER prevent_system_role_permission_change
BEFORE UPDATE ON public.agency_roles
FOR EACH ROW
WHEN (OLD.is_system AND NOT (NEW.permissions @> OLD.permissions))
EXECUTE FUNCTION public.prevent_system_role_permission_change();

REVOKE ALL ON FUNCTION public.prevent_system_role_permission_change()
FROM PUBLIC, anon, authenticated;


-- ============================================================
-- 5. Explicit column-level UPDATE restrictions for agency_invites
-- ============================================================
-- The column-level GRANT on revoked_at is not enough - we need
-- to ensure authenticated cannot UPDATE other columns.
-- Revoke UPDATE on all columns, then grant only on revoked_at.
-- ============================================================

-- Revoke UPDATE on all columns from authenticated
REVOKE UPDATE ON public.agency_invites FROM authenticated;

-- Grant UPDATE only on revoked_at
GRANT UPDATE (revoked_at) ON public.agency_invites TO authenticated;


-- ============================================================
-- 5. Strengthen invitation UPDATE RLS policy
-- ============================================================
-- The existing "Managers revoke invitations" policy is PERMISSIVE.
-- Add a RESTRICTIVE policy that enforces revoked_at cannot be
-- set to NULL. Column-level GRANT prevents other column updates.
-- ============================================================

-- Update the existing policy to be more explicit
DROP POLICY IF EXISTS "Managers revoke invitations" ON public.agency_invites;

CREATE POLICY "Managers revoke invitations"
ON public.agency_invites
AS PERMISSIVE
FOR UPDATE
TO authenticated
USING (
  public.team_has_perm(agency_id, 'team.manage')
  AND revoked_at IS NULL
)
WITH CHECK (
  public.team_has_perm(agency_id, 'team.manage')
  AND revoked_at IS NOT NULL
);

-- Add a RESTRICTIVE policy that enforces the same restrictions
-- This combines with AND with the PERMISSIVE policy and demo policies
DROP POLICY IF EXISTS "Enforce invitation revocation integrity" ON public.agency_invites;

CREATE POLICY "Enforce invitation revocation integrity"
ON public.agency_invites
AS RESTRICTIVE
FOR UPDATE
TO authenticated
USING (
  public.team_has_perm(agency_id, 'team.manage')
  AND revoked_at IS NULL
)
WITH CHECK (
  public.team_has_perm(agency_id, 'team.manage')
  AND revoked_at IS NOT NULL
);


-- ============================================================
-- 3. Prevent system role (is_system) deletion
-- ============================================================
-- System roles (Agency Owner, etc.) should never be deleted.
-- Add a RESTRICTIVE policy that denies DELETE for is_system roles.
-- ============================================================

DROP POLICY IF EXISTS "Prevent system role deletion" ON public.agency_roles;

CREATE POLICY "Prevent system role deletion"
ON public.agency_roles
AS RESTRICTIVE
FOR DELETE
TO authenticated
USING (NOT is_system);


-- ============================================================
-- End of Part 3D demo policy security fixes.
-- ============================================================