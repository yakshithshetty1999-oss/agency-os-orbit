-- OR-E Phase 2.1 - rollback plan for migration 0030.
--
-- THIS IS NOT A MIGRATION.
-- It is deliberately NOT registered in drizzle/migrations/meta/_journal.json.
-- It is the documented way to undo 0030 if the migration was applied and
-- has to be reverted.
--
-- Scope: removes only the objects created by the final migration 0030 file.
-- It does not intentionally touch any pre-existing table, column, user,
-- membership, agency or brand workspace.
--
-- WARNING:
-- Dropping access_request_events removes the audit trail.
-- Dropping access_requests removes applicant records.
-- Export both tables before proceeding if those records must be retained.
--
-- Order matters: drop the RPC, policies, authorisation function, then dependent
-- tables. This file must never be run unless migration 0030 was successfully applied
-- and rollback has been explicitly approved.

BEGIN;

-- ---------------------------------------------------------------------------
-- 1. Drop the public submission RPC (six text arguments)
-- ---------------------------------------------------------------------------

DROP FUNCTION IF EXISTS public.submit_access_request(
  text,
  text,
  text,
  text,
  text,
  text
);

-- ---------------------------------------------------------------------------
-- 2. Drop policies before the function they invoke
-- ---------------------------------------------------------------------------

DROP POLICY IF EXISTS
  "Platform admins read access request events"
  ON public.access_request_events;

DROP POLICY IF EXISTS
  "Platform admins read access requests"
  ON public.access_requests;

-- ---------------------------------------------------------------------------
-- 3. Drop platform administrator authorisation function
-- ---------------------------------------------------------------------------

DROP FUNCTION IF EXISTS public.is_platform_admin();

-- ---------------------------------------------------------------------------
-- 4. Drop only the tables created by migration 0030, reverse dependency order
-- ---------------------------------------------------------------------------

DROP TABLE IF EXISTS public.access_request_events;
DROP TABLE IF EXISTS public.access_request_submission_attempts;
DROP TABLE IF EXISTS public.access_request_identity_cache;
DROP TABLE IF EXISTS public.access_request_rate_limit_secret;
DROP TABLE IF EXISTS public.access_requests;
DROP TABLE IF EXISTS public.platform_admins;

COMMIT;

-- ---------------------------------------------------------------------------
-- Rollback script completed.
-- ---------------------------------------------------------------------------
