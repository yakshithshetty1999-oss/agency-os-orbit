-- ============================================================
-- CRM OS Part 3D: Revoke excessive anon table privileges
-- Migration: 0043_revoke_anon_table_privileges
--
-- Local migration source only.
-- Do not execute against Lovable Cloud until reviewed.
--
-- Background
-- ----------
-- Supabase Cloud runs ALTER DEFAULT PRIVILEGES IN SCHEMA public
-- GRANT ALL ON TABLES TO anon, authenticated on behalf of the
-- postgres grantor for every new table created in public.
-- Migration 0005 created 12 tables without issuing a matching
-- REVOKE for anon. Every subsequent migration in 0006-0042 also
-- omits a REVOKE for anon on these tables.
--
-- As a result, the anon role holds ALL table-level privileges
-- (SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER)
-- on the 12 Agency OS tables below.
--
-- RLS is enabled on all 12 tables and every policy is scoped
-- TO authenticated, so SELECT/INSERT/UPDATE/DELETE are blocked
-- for anon by the RLS default-deny. However, TRUNCATE bypasses
-- RLS entirely. The grant must be removed at the ACL level.
--
-- Scope
-- -----
-- This migration revokes ALL table-level privileges from anon
-- on the 12 tables. It does not:
--   - change authenticated grants
--   - change service_role grants
--   - drop, recreate or alter any table
--   - modify any RLS policy
--   - change function execution privileges
--   - globally alter default privileges (which would affect
--     unrelated tables outside this application's control)
-- ============================================================

-- ============================================================
-- Tables created by migration 0005_agency_team_workspace
-- ============================================================
REVOKE ALL ON TABLE public.agencies           FROM anon;
REVOKE ALL ON TABLE public.agency_roles       FROM anon;
REVOKE ALL ON TABLE public.agency_members     FROM anon;
REVOKE ALL ON TABLE public.agency_invites     FROM anon;
REVOKE ALL ON TABLE public.team_projects      FROM anon;
REVOKE ALL ON TABLE public.team_milestones    FROM anon;
REVOKE ALL ON TABLE public.team_tasks         FROM anon;
REVOKE ALL ON TABLE public.team_messages      FROM anon;
REVOKE ALL ON TABLE public.team_task_files    FROM anon;
REVOKE ALL ON TABLE public.team_task_activity FROM anon;
REVOKE ALL ON TABLE public.team_notifications FROM anon;
REVOKE ALL ON TABLE public.team_leave         FROM anon;

-- ============================================================
-- End of 0043 anon privilege remediation.
-- ============================================================