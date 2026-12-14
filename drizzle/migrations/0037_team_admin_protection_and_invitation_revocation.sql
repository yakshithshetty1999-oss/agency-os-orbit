-- ============================================================
-- CRM OS Part 3D: Critical Security Remediation (H-001, H-002, H-003)
-- Migration: 0037_team_admin_protection_and_invitation_revocation
--
-- Local migration source only.
-- Do not execute against Lovable Cloud until reviewed.
-- ============================================================

-- ============================================================
-- 1. H-001: Last team.manage member protection
-- ============================================================
-- Prevent removing the final member with team.manage permission
-- via a BEFORE DELETE trigger on agency_members.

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
  -- Only check on DELETE operations
  IF TG_OP <> 'DELETE' THEN
    RETURN OLD;
  END IF;

  v_agency_id := OLD.agency_id;
  v_role_id := OLD.role_id;

  -- Check if the member being removed has a role with team.manage permission
  SELECT EXISTS (
    SELECT 1 FROM public.agency_roles
    WHERE id = v_role_id
      AND 'team.manage' = ANY(COALESCE(permissions, ARRAY[]::text[]))
  ) INTO v_has_manage_perm;

  -- If the member doesn't have team.manage, no protection needed
  IF NOT v_has_manage_perm THEN
    RETURN OLD;
  END IF;

  -- Count remaining members with team.manage permission in this agency
  -- (excluding the one being deleted)
  SELECT COUNT(*) INTO v_remaining_admins
  FROM public.agency_members am
  JOIN public.agency_roles ar ON ar.id = am.role_id
  WHERE am.agency_id = v_agency_id
    AND am.id <> OLD.id
    AND 'team.manage' = ANY(COALESCE(ar.permissions, ARRAY[]::text[]));

  -- If this would leave zero administrators, block the deletion
  IF v_remaining_admins = 0 THEN
    RAISE EXCEPTION 'Cannot remove the last team administrator. At least one member with team.manage permission must remain in the agency.';
  END IF;

  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS prevent_last_admin_removal ON public.agency_members;
CREATE TRIGGER prevent_last_admin_removal
BEFORE DELETE ON public.agency_members
FOR EACH ROW EXECUTE FUNCTION public.prevent_last_admin_removal();

REVOKE ALL ON FUNCTION public.prevent_last_admin_removal()
FROM PUBLIC, anon, authenticated;


-- ============================================================
-- 2. H-002: Final Agency Owner / team.manage role protection
-- ============================================================
-- Prevent deleting the final role that carries team.manage permission
-- when it would leave the agency without an authorized administrator.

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
  -- Only check on DELETE operations
  IF TG_OP <> 'DELETE' THEN
    RETURN OLD;
  END IF;

  v_agency_id := OLD.agency_id;

  -- Check if the role being deleted has team.manage permission
  SELECT 'team.manage' = ANY(COALESCE(OLD.permissions, ARRAY[]::text[]))
  INTO v_role_has_manage;

  -- If the role doesn't have team.manage, no protection needed
  IF NOT v_role_has_manage THEN
    RETURN OLD;
  END IF;

  -- Check if there are other roles with team.manage in this agency
  SELECT COUNT(*) INTO v_other_manage_roles
  FROM public.agency_roles
  WHERE agency_id = v_agency_id
    AND id <> OLD.id
    AND 'team.manage' = ANY(COALESCE(permissions, ARRAY[]::text[]));

  -- If there are other roles with team.manage, deletion is allowed
  -- (existing members with those roles will retain admin access)
  IF v_other_manage_roles > 0 THEN
    RETURN OLD;
  END IF;

  -- No other roles with team.manage exist. Check if any members
  -- currently have this role (they would lose admin access).
  SELECT COUNT(*) INTO v_members_with_this_role
  FROM public.agency_members
  WHERE agency_id = v_agency_id
    AND role_id = OLD.id;

  -- If members have this role, they would lose team.manage permission
  -- Block the deletion to prevent leaving the agency without admins
  IF v_members_with_this_role > 0 THEN
    RAISE EXCEPTION 'Cannot delete the last role with team.manage permission while members are assigned to it. Reassign those members first.';
  END IF;

  -- No members have this role, but it's the last team.manage role.
  -- Allow deletion only if no members would be affected (edge case: empty role).
  -- However, to be safe, we still require at least one team.manage role to exist.
  -- This prevents creating a state where no role can grant team.manage.
  RAISE EXCEPTION 'Cannot delete the last role with team.manage permission. At least one such role must exist in the agency.';
END;
$$;

DROP TRIGGER IF EXISTS prevent_last_admin_role_deletion ON public.agency_roles;
CREATE TRIGGER prevent_last_admin_role_deletion
BEFORE DELETE ON public.agency_roles
FOR EACH ROW EXECUTE FUNCTION public.prevent_last_admin_role_deletion();

REVOKE ALL ON FUNCTION public.prevent_last_admin_role_deletion()
FROM PUBLIC, anon, authenticated;


-- Also protect against UPDATE that removes team.manage from the last role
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
  -- Only check on UPDATE operations
  IF TG_OP <> 'UPDATE' THEN
    RETURN NEW;
  END IF;

  v_agency_id := NEW.agency_id;

  -- Check if team.manage permission is being removed from this role
  v_old_has_manage := 'team.manage' = ANY(COALESCE(OLD.permissions, ARRAY[]::text[]));
  v_new_has_manage := 'team.manage' = ANY(COALESCE(NEW.permissions, ARRAY[]::text[]));

  -- If team.manage is not being removed, no protection needed
  IF v_old_has_manage AND v_new_has_manage THEN
    RETURN NEW;
  END IF;

  IF NOT v_old_has_manage THEN
    -- Role didn't have team.manage before, nothing to protect
    RETURN NEW;
  END IF;

  -- team.manage is being removed from this role
  -- Check if there are other roles with team.manage in this agency
  SELECT COUNT(*) INTO v_other_manage_roles
  FROM public.agency_roles
  WHERE agency_id = v_agency_id
    AND id <> NEW.id
    AND 'team.manage' = ANY(COALESCE(permissions, ARRAY[]::text[]));

  -- If there are other roles with team.manage, allow the change
  IF v_other_manage_roles > 0 THEN
    RETURN NEW;
  END IF;

  -- No other roles with team.manage. Check if members have this role.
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

DROP TRIGGER IF EXISTS prevent_last_admin_role_downgrade ON public.agency_roles;
CREATE TRIGGER prevent_last_admin_role_downgrade
BEFORE UPDATE ON public.agency_roles
FOR EACH ROW EXECUTE FUNCTION public.prevent_last_admin_role_downgrade();

REVOKE ALL ON FUNCTION public.prevent_last_admin_role_downgrade()
FROM PUBLIC, anon, authenticated;


-- ============================================================
-- 3. H-003: Invitation revocation (already supported by schema)
-- ============================================================
-- The agency_invites table already has a revoked_at column.
-- The audit trigger in 0035 already handles revoked_at transitions.
-- We just need to ensure the RLS policy allows authorized managers to update revoked_at.

-- Check current RLS policy on agency_invites for UPDATE
-- The existing policy "Managers write invites" allows ALL operations for team.manage
-- This should already permit UPDATE revoked_at. Let's verify by ensuring
-- the policy explicitly allows UPDATE with revoked_at.

-- The existing policy from 0005:
-- CREATE POLICY "Managers write invites" ON public.agency_invites FOR ALL TO authenticated
--   USING (public.team_has_perm(agency_id, 'team.manage'))
--   WITH CHECK (public.team_has_perm(agency_id, 'team.manage'));
-- This already covers UPDATE including revoked_at.

-- No schema changes needed for H-003 - the fix is in the application layer
-- (changing DELETE to UPDATE SET revoked_at = now()).


-- ============================================================
-- 4. Ensure team_has_perm and team_is_member handle revoked invitations
-- ============================================================
-- The accept_invitation RPC should already check revoked_at.
-- Let's verify the invitation query in useTeam.ts filters out revoked invitations:
-- Line 58: .is("revoked_at", null) - already filters correctly.

-- The audit trigger in 0035 already logs revocation events correctly.


-- ============================================================
-- End of Part 3D critical security remediation migration.
-- ============================================================