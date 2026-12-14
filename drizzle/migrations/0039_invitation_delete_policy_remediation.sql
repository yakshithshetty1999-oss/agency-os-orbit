-- ============================================================
-- CRM OS Part 3D: Invitation DELETE Policy Remediation (H-003)
-- Migration: 0039_invitation_delete_policy_remediation
--
-- Local migration source only.
-- Do not execute against Lovable Cloud until reviewed.
--
-- Removes the permanent invitation deletion path that bypasses
-- the audit-preserving revoked_at workflow.
-- ============================================================

-- ============================================================
-- 1. Remove the "Managers cancel invitations" DELETE policy
-- ============================================================
-- This policy allowed authorized managers to permanently delete
-- invitation records, bypassing the revocation workflow that
-- preserves audit history via revoked_at.
--
-- The correct workflow is now UPDATE revoked_at = now(), which
-- is enforced by the narrow UPDATE RLS policy from 0038.
-- ============================================================

DROP POLICY IF EXISTS "Managers cancel invitations" ON public.agency_invites;

-- ============================================================
-- 2. Revoke DELETE privilege on agency_invites from authenticated
-- ============================================================
-- The original grant from 0005 gave authenticated DELETE on
-- agency_invites. Since no legitimate workflow requires
-- permanent deletion (revocation preserves history), remove
-- the table-level DELETE grant.
--
-- Service role retains full access for administrative cleanup.
-- ============================================================

REVOKE DELETE ON public.agency_invites FROM authenticated;

-- ============================================================
-- 3. Verify the remaining grants and policies
-- ============================================================
-- After this migration, the only write paths for authenticated
-- users on agency_invites should be:
--
-- 1. INSERT: "Managers create invitations" policy (0018)
--    - Requires team.manage, token_hash, valid expiry, revoked_at NULL
--
-- 2. UPDATE (revoked_at only): "Managers revoke invitations" policy (0038)
--    - Requires team.manage, revoked_at IS NULL (active only)
--    - WITH CHECK requires revoked_at IS NOT NULL (cannot unrevoke)
--    - Column-level GRANT restricts to revoked_at column only
--
-- 3. SELECT: "Managers read invitations" policy (0018)
--    - Requires team.manage
--
-- DELETE: NO POLICY, NO GRANT for authenticated
-- ============================================================

-- ============================================================
-- 4. Ensure audit trigger still handles DELETE (defense in depth)
-- ============================================================
-- The trigger from 0035 handles DELETE events. If any DELETE
-- somehow occurs (e.g., service role, migration, or future
-- admin workflow), it will be logged as 'team_invitation.deleted'.
-- This is correct - we still want audit coverage if deletion
-- ever happens through privileged paths.
-- ============================================================
-- (No action needed - 0035 trigger already covers DELETE)

-- ============================================================
-- End of Part 3D invitation DELETE policy remediation.
-- ============================================================