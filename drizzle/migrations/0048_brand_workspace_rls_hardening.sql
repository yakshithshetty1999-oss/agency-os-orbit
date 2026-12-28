-- ============================================================
-- Migration: 0048_brand_workspace_rls_hardening
-- Status: NEUTRALIZED MANAGED-DRIZZLE NO-OP REGISTRATION
-- Journal: idx 48, when 1797633443866 (unchanged)
-- ============================================================
-- HISTORICAL SQL STATUS
--   The original Migration 0048 SQL was previously applied to the target
--   database out-of-band (operator-reported). The complete original file is
--   retained below inside a block comment for audit/reference only.
--
--   This neutralized file does not assert or establish that the historical
--   out-of-band application executed completely, in order, or as a single
--   transaction. Independent verification of the applied database state
--   remains a separate requirement.
--
-- ORIGINAL SQL AUDIT HASH (pre-neutralization identity)
--   SHA-256: 26c8e96ba054221ab518b8a94f12a42c81a516ba7bdb6cb8293b05a3f26870d9
--
-- LEDGER HASH CONTRACT
--   Drizzle hashes this complete neutralized file, not the original SQL.
--   That neutralized-file SHA-256 is the managed ledger identity for idx 48.
--   Drizzle records created_at = journal entry `when` = 1797633443866.
--
-- EXECUTION BEHAVIOR
--   All original executable SQL (including BEGIN/COMMIT, DDL, ACL changes,
--   and the 18-group verification DO block) is inside the block comment
--   below. The only executable statement is `SELECT 1;`, a no-op used
--   solely to allow the managed Drizzle runner to record idx 48.
--
--   Do not uncomment or re-run the historical SQL from this file.
-- ============================================================
/*
-- ============================================================
-- Migration: 0048_brand_workspace_rls_hardening
-- Part 3G.7B Stage 0: Brand Workspace RLS Security Hardening
-- Depends on: 0047_brand_foundation (journal idx 47)
-- Journal index: 48 (do not register until approved)
-- ============================================================
-- Execution mode:
--   - Manual Cloud deployment (Lovable SQL Editor): this file runs as a single
--     explicit transaction via the BEGIN/COMMIT below. Any failed verification
--     aborts the complete migration.
--   - Drizzle Kit (drizzle-kit migrate): Drizzle wraps each migration file in
--     its own transaction. The explicit BEGIN/COMMIT here will cause a
--     "WARNING: there is already a transaction in progress" and the COMMIT
--     will commit Drizzle's outer transaction prematurely. For Drizzle-based
--     deployments, remove the explicit BEGIN/COMMIT or use a custom runner.
--   This file is authored for the approved manual Cloud SQL Editor workflow.
BEGIN;

-- PURPOSE
--   Remove the cross-tenant SELECT exposure caused by the
--   demo_agency_for_user() IS NULL branches, preserve authorized
--   production and demo membership reads, keep direct workspace
--   mutations disabled, and preserve membership management through
--   brand_can_manage().
--
-- FINAL CORRECTION SUMMARY
--   1. No authenticated direct UPDATE policy on brand_workspaces.
--      Profile synchronization must use the approved atomic RPC
--      (later linkage migration), never direct table UPDATE.
--   2. Direct brand_workspaces INSERT is limited to a verified
--      demo_accounts owner (user_id = auth.uid(), slug = 'owner'),
--      with owner_id = auth.uid() and is_demo IS TRUE. Production
--      workspace creation must use the approved atomic RPC.
--   3. Workspace and membership SELECT are tenant-scoped through
--      brand_is_member(). There is no is_demo-wide read branch and
--      no demo_agency_for_user() IS NULL branch.
--   4. Direct brand_workspaces DELETE remains prohibited (no
--      DELETE policy; authenticated DELETE privilege revoked).
--   5. Membership INSERT/UPDATE/DELETE remain restricted to
--      brand_can_manage(), preserving legacy Brand Owner and
--      Brand Admin behavior. Brand Manager remains read-only.
--   6. The 0014 helper functions are re-defined with the same
--      semantics but search_path = pg_catalog, pg_temp, schema-
--      qualified application objects, and PUBLIC/anon EXECUTE
--      revoked.
--   7. No currency columns, linkage columns, or RPCs are added in
--      this migration.
--
-- LIVE INVENTORY RECONCILIATION (6 policies per table)
--   0029 already dropped demo_tenant_boundary from both brand
--   tables. The live 6 policies per table are therefore:
--     brand_workspaces:
--       0014 "Members see brand workspaces" (SELECT, permissive)
--       0025 "Owners create demo brand workspaces" (INSERT, permissive)
--       0031 demo_tenant_read (SELECT, permissive; NULL branch)
--       0029 demo_tenant_insert (INSERT, restrictive)
--       0029 demo_tenant_update (UPDATE, restrictive)
--       0023 demo_no_destructive_actions (DELETE, restrictive)
--     brand_members:
--       0014 "Members see brand memberships" (SELECT, permissive)
--       0014 "Owners manage brand memberships" (ALL, permissive)
--       0031 demo_tenant_read (SELECT, permissive; NULL branch)
--       0029 demo_tenant_insert (INSERT, restrictive)
--       0029 demo_tenant_update (UPDATE, restrictive)
--       0023 demo_no_destructive_actions (DELETE, restrictive)
--   demo_tenant_boundary is still dropped with IF EXISTS below for
--   defense-in-depth and idempotence; the DO block verifies the
--   resulting exact inventory (2 policies on brand_workspaces and
--   4 policies on brand_members).
-- Drop policy breakdown: 12 live (6 per table) + 2 historical boundary
-- policy names (already absent) + 6 target policy names = 20 total.
-- ============================================================

-- ============================================================
-- 1. DROP ALL LEGACY / UNSAFE POLICIES ON BOTH BRAND TABLES
-- ============================================================

-- 0014 base policies (replaced by explicit, named policies below)
DROP POLICY IF EXISTS "Members see brand workspaces" ON public.brand_workspaces;
DROP POLICY IF EXISTS "Members see brand memberships" ON public.brand_members;
DROP POLICY IF EXISTS "Owners manage brand memberships" ON public.brand_members;

-- 0025 demo workspace creation policy (replaced by verified demo-owner check)
DROP POLICY IF EXISTS "Owners create demo brand workspaces" ON public.brand_workspaces;

-- 0031 / 0029 SELECT policies containing the unsafe
-- demo_agency_for_user() IS NULL branch (and/or broad is_demo reads)
DROP POLICY IF EXISTS demo_tenant_read ON public.brand_workspaces;
DROP POLICY IF EXISTS demo_tenant_read ON public.brand_members;

-- 0029 restrictive INSERT / UPDATE policies whose NULL condition
-- evaluates FALSE for demo accounts (non-NULL agency_id)
DROP POLICY IF EXISTS demo_tenant_insert ON public.brand_workspaces;
DROP POLICY IF EXISTS demo_tenant_insert ON public.brand_members;
DROP POLICY IF EXISTS demo_tenant_update ON public.brand_workspaces;
DROP POLICY IF EXISTS demo_tenant_update ON public.brand_members;

-- 0023 policies: boundary was already removed by 0029; drop with
-- IF EXISTS for idempotence. demo_no_destructive_actions blocked
-- demo DELETE and is replaced by having no DELETE policy at all.
DROP POLICY IF EXISTS demo_tenant_boundary ON public.brand_workspaces;
DROP POLICY IF EXISTS demo_tenant_boundary ON public.brand_members;
DROP POLICY IF EXISTS demo_no_destructive_actions ON public.brand_workspaces;
DROP POLICY IF EXISTS demo_no_destructive_actions ON public.brand_members;

-- Drop the target policy names as well, allowing a controlled re-run
-- of this transactional migration without duplicate-policy failures.
DROP POLICY IF EXISTS "brand_workspaces_select" ON public.brand_workspaces;
DROP POLICY IF EXISTS "brand_workspaces_insert_demo" ON public.brand_workspaces;
DROP POLICY IF EXISTS "brand_members_select" ON public.brand_members;
DROP POLICY IF EXISTS "brand_members_insert_manager" ON public.brand_members;
DROP POLICY IF EXISTS "brand_members_update_manager" ON public.brand_members;
DROP POLICY IF EXISTS "brand_members_delete_manager" ON public.brand_members;

-- ============================================================
-- 2. HARDEN THE EXISTING RLS HELPER FUNCTIONS
-- ============================================================
-- Same semantics as 0014. Only search_path, schema qualification and
-- function EXECUTE privileges change. CREATE OR REPLACE preserves
-- the function OID and all existing policy/trigger dependencies.

CREATE OR REPLACE FUNCTION public.brand_is_member(_workspace text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.brand_members
    WHERE workspace_id = _workspace
      AND user_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1
    FROM public.brand_workspaces
    WHERE id = _workspace
      AND owner_id = auth.uid()
  )
$$;

CREATE OR REPLACE FUNCTION public.brand_can_manage(_workspace text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.brand_workspaces
    WHERE id = _workspace
      AND owner_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1
    FROM public.brand_members
    WHERE workspace_id = _workspace
      AND user_id = auth.uid()
      AND role IN ('Brand Owner', 'Brand Admin')
  )
$$;

REVOKE ALL ON FUNCTION public.brand_is_member(text),
                       public.brand_can_manage(text)
  FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.brand_is_member(text),
                           public.brand_can_manage(text)
  TO authenticated, service_role;

-- ============================================================
-- 3. SECURE BRAND_WORKSPACES POLICIES
-- ============================================================

-- 3.1 SELECT: tenant-scoped through brand_is_member(id).
--     Authorized production members/owners and demo owners retain
--     read access because brand_is_member() checks explicit
--     membership OR owner_id = auth.uid(). No is_demo-wide grant and
--     no NULL demo branch exists.
CREATE POLICY "brand_workspaces_select"
ON public.brand_workspaces
FOR SELECT
TO authenticated
USING (public.brand_is_member(id));

-- 3.2 INSERT: direct creation only by a verified demo owner.
--     Production users without a demo_accounts owner row cannot
--     create even a row marked is_demo = true. Production workspace
--     creation is intentionally deferred to the atomic server RPC
--     in the later linkage migration.
CREATE POLICY "brand_workspaces_insert_demo"
ON public.brand_workspaces
FOR INSERT
TO authenticated
WITH CHECK (
  owner_id = (SELECT auth.uid())
  AND is_demo IS TRUE
  AND EXISTS (
    SELECT 1
    FROM public.demo_accounts AS da
    WHERE da.user_id = (SELECT auth.uid())
      AND da.slug = 'owner'
  )
);

-- 3.3 UPDATE: NO POLICY. Direct authenticated workspace UPDATE is
--     prohibited; profile/name synchronization must commit through
--     the approved atomic RPC in a later migration. Table-level
--     UPDATE privilege is also revoked in section 5.

-- 3.4 DELETE: NO POLICY. Workspace deletion is prohibited for
--     authenticated users; removal must follow the authorized
--     archival/recovery lifecycle. Table-level DELETE privilege is
--     also revoked in section 5.

-- ============================================================
-- 4. SECURE BRAND_MEMBERS POLICIES
-- ============================================================

-- 4.1 SELECT: tenant-scoped through brand_is_member(workspace_id).
--     Explicit members and workspace owners can read membership rows
--     for their own workspace only.
CREATE POLICY "brand_members_select"
ON public.brand_members
FOR SELECT
TO authenticated
USING (public.brand_is_member(workspace_id));

-- 4.2 INSERT: only workspace owners / legacy Brand Owner / legacy
--     Brand Admin (brand_can_manage) may add memberships.
CREATE POLICY "brand_members_insert_manager"
ON public.brand_members
FOR INSERT
TO authenticated
WITH CHECK (public.brand_can_manage(workspace_id));

-- 4.3 UPDATE: only brand_can_manage() may change membership rows.
--     The existing brand_member_role_guard trigger continues to
--     constrain role/workspace changes.
CREATE POLICY "brand_members_update_manager"
ON public.brand_members
FOR UPDATE
TO authenticated
USING (public.brand_can_manage(workspace_id))
WITH CHECK (public.brand_can_manage(workspace_id));

-- 4.4 DELETE: only brand_can_manage() may remove memberships.
CREATE POLICY "brand_members_delete_manager"
ON public.brand_members
FOR DELETE
TO authenticated
USING (public.brand_can_manage(workspace_id));

-- ============================================================
-- 5. TABLE PRIVILEGES (ACL HARDENING)
-- ============================================================
-- Supabase default privileges may have granted ALL on these tables
-- to anon and authenticated. Keep only the table privileges the
-- application actually needs.

-- 5.1 Remove every anon/PUBLIC privilege and reset authenticated to an
--     explicit least-privilege baseline. REVOKE ALL also removes any
--     version-specific table privileges (for example MAINTAIN on
--     PostgreSQL 17) that a named REVOKE list could miss.
REVOKE ALL ON TABLE public.brand_workspaces FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.brand_members FROM PUBLIC, anon, authenticated;

-- 5.2 Regrant only the DML that authenticated needs (RLS still applies
--     to every operation):
--     brand_workspaces: SELECT + INSERT only (INSERT is RLS-limited
--       to verified demo owners). No UPDATE/DELETE/TRUNCATE/REFERENCES/TRIGGER.
--     brand_members: SELECT + INSERT + UPDATE + DELETE (RLS-limited);
--       no TRUNCATE/REFERENCES/TRIGGER.
GRANT SELECT, INSERT ON TABLE public.brand_workspaces TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.brand_members TO authenticated;

-- 5.3 Preserve service_role operations explicitly.
GRANT ALL ON TABLE public.brand_workspaces TO service_role;
GRANT ALL ON TABLE public.brand_members TO service_role;

-- ============================================================
-- 6. FAIL-CLOSED VERIFICATION
-- ============================================================

DO $$
DECLARE
  v_count integer;
  v_names text[];
  v_qual text;
  v_check text;
  v_priv text;
BEGIN
  -- 1. No legacy policy names or demo_* policy names remain.
  SELECT count(*) INTO v_count
  FROM pg_catalog.pg_policies
  WHERE schemaname = 'public'
    AND tablename IN ('brand_workspaces', 'brand_members')
    AND (
      policyname IN (
        'Members see brand workspaces',
        'Members see brand memberships',
        'Owners manage brand memberships',
        'Owners create demo brand workspaces',
        'demo_tenant_read',
        'demo_tenant_insert',
        'demo_tenant_update',
        'demo_tenant_boundary',
        'demo_no_destructive_actions'
      )
      OR policyname LIKE 'demo_%'
    );
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL: legacy or demo policies remain on brand tables: %', v_count;
  END IF;

  -- 2. No policy expression references the unsafe
  --    demo_agency_for_user() NULL branch.
  SELECT count(*) INTO v_count
  FROM pg_catalog.pg_policies
  WHERE schemaname = 'public'
    AND tablename IN ('brand_workspaces', 'brand_members')
    AND (
      coalesce(qual, '') ILIKE '%demo_agency_for_user%'
      OR coalesce(with_check, '') ILIKE '%demo_agency_for_user%'
    );
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL: unsafe demo_agency_for_user() branch remains in brand RLS policies';
  END IF;

  -- 3. No broad FOR ALL policy exists on either brand table.
  SELECT count(*) INTO v_count
  FROM pg_catalog.pg_policies
  WHERE schemaname = 'public'
    AND tablename IN ('brand_workspaces', 'brand_members')
    AND cmd = 'ALL';
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL: broad FOR ALL policy remains on brand tables: %', v_count;
  END IF;

  -- 4. Exact final policy inventory (catches duplicates/unintended policies).
  SELECT array_agg(policyname::text ORDER BY policyname::text) INTO v_names
  FROM pg_catalog.pg_policies
  WHERE schemaname = 'public' AND tablename = 'brand_workspaces';
  IF v_names IS DISTINCT FROM
     ARRAY['brand_workspaces_insert_demo', 'brand_workspaces_select']::text[] THEN
    RAISE EXCEPTION 'FAIL: brand_workspaces policy inventory mismatch: %', v_names;
  END IF;

  SELECT array_agg(policyname::text ORDER BY policyname::text) INTO v_names
  FROM pg_catalog.pg_policies
  WHERE schemaname = 'public' AND tablename = 'brand_members';
  IF v_names IS DISTINCT FROM
     ARRAY['brand_members_delete_manager', 'brand_members_insert_manager',
           'brand_members_select', 'brand_members_update_manager']::text[] THEN
    RAISE EXCEPTION 'FAIL: brand_members policy inventory mismatch: %', v_names;
  END IF;

  -- 5. The workspace SELECT policy must be exactly brand_is_member(id).
  --    Anchoring the complete expression rejects any extra AND/OR branch,
  --    wrong argument (for example other_id), or tautology.
  SELECT qual INTO v_qual
  FROM pg_catalog.pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'brand_workspaces'
    AND policyname = 'brand_workspaces_select'
    AND permissive = 'PERMISSIVE'
    AND cmd = 'SELECT'
    AND roles = ARRAY['authenticated']::name[];
  IF v_qual IS NULL
     OR v_qual !~* '^\(*[[:space:]]*(public\.)?brand_is_member[[:space:]]*\([[:space:]]*id[[:space:]]*\)[[:space:]]*\)*$' THEN
    RAISE EXCEPTION 'FAIL: brand_workspaces SELECT must be exactly brand_is_member(id), with no additional predicates';
  END IF;

  -- 6. The membership SELECT policy must be exactly
  --    brand_is_member(workspace_id). Anchoring rejects extra branches.
  SELECT qual INTO v_qual
  FROM pg_catalog.pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'brand_members'
    AND policyname = 'brand_members_select'
    AND permissive = 'PERMISSIVE'
    AND cmd = 'SELECT'
    AND roles = ARRAY['authenticated']::name[];
  IF v_qual IS NULL
     OR v_qual !~* '^\(*[[:space:]]*(public\.)?brand_is_member[[:space:]]*\([[:space:]]*workspace_id[[:space:]]*\)[[:space:]]*\)*$' THEN
    RAISE EXCEPTION 'FAIL: brand_members SELECT must be exactly brand_is_member(workspace_id), with no additional predicates';
  END IF;

  -- 7. No direct authenticated workspace UPDATE policy exists.
  SELECT count(*) INTO v_count
  FROM pg_catalog.pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'brand_workspaces'
    AND cmd IN ('UPDATE', 'ALL');
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL: direct workspace UPDATE policy must not exist (found %)', v_count;
  END IF;

  -- 8. No direct authenticated workspace DELETE policy exists.
  SELECT count(*) INTO v_count
  FROM pg_catalog.pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'brand_workspaces'
    AND cmd IN ('DELETE', 'ALL');
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL: workspace DELETE policy must not exist (found %)', v_count;
  END IF;

  -- 9. Workspace INSERT must enforce the complete verified-demo-owner contract.
  --    The CREATE POLICY uses IS TRUE explicitly so its deparsed form can
  --    be checked without accepting NULL/false alternatives.
  --    There must be exactly one EXISTS, over demo_accounts AS da, and
  --    both caller identity and slug predicates must apply to that same
  --    alias. OR/NOT and boolean-expression transformers are rejected so
  --    the required predicates cannot be weakened by wrapping them.
  SELECT with_check INTO v_check
  FROM pg_catalog.pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'brand_workspaces'
    AND policyname = 'brand_workspaces_insert_demo'
    AND permissive = 'PERMISSIVE'
    AND cmd = 'INSERT'
    AND roles = ARRAY['authenticated']::name[];

  IF v_check IS NULL
     -- Exact owner_id = (SELECT auth.uid() [AS uid]) predicate.
     OR v_check !~* '\(\s*owner_id\s*=\s*\(\s*SELECT\s+auth\.uid\s*\(\s*\)\s*(AS\s+[[:alnum:]_]+)?\s*\)\s*\)\s+AND\y'
     -- Explicit positive truth requirement; NULL and FALSE are rejected.
     OR v_check !~* '\(\s*is_demo\s+IS\s+TRUE\s*\)\s+AND\y'
     -- Exactly one EXISTS, specifically selecting from demo_accounts AS da.
     OR (length(upper(v_check)) - length(replace(upper(v_check), 'EXISTS', ''))) <> length('EXISTS')
     OR v_check !~* '\mEXISTS\s*\(\s*SELECT\s+1\s+FROM\s+(public\.)?demo_accounts\s+(AS\s+)?da\s+WHERE'
     -- The same EXISTS subquery must bind da.user_id to auth.uid().
     OR v_check !~* '\(\s*da\.user_id\s*=\s*\(\s*SELECT\s+auth\.uid\s*\(\s*\)\s*(AS\s+[[:alnum:]_]+)?\s*\)\s*\)\s+AND\y'
     -- The same EXISTS subquery must require da.slug = 'owner'.
     OR v_check !~* $re$\(\s*da\.slug\s*=\s*'owner'(::[[:alnum:]_.]+)?\s*\)\s*\)$re$
     -- No expression transformer or alternate boolean branch is permitted.
     OR v_check ~* '\mOR\y|\mNOT\y|\mCASE\y|\mCOALESCE\y|\mNULLIF\y|\mIS\s+NOT\y|\mIS\s+DISTINCT\s+FROM\y'
  THEN
    RAISE EXCEPTION 'FAIL: brand_workspaces INSERT must enforce owner_id = auth.uid(), is_demo IS TRUE, and exactly one demo_accounts EXISTS requiring the same row user_id = auth.uid() and slug = owner, joined only by conjunction';
  END IF;

  SELECT count(*) INTO v_count
  FROM pg_catalog.pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'brand_workspaces'
    AND cmd IN ('INSERT', 'ALL');
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL: expected exactly one workspace INSERT policy (found %)', v_count;
  END IF;

  -- 10. Membership INSERT/UPDATE/DELETE are exactly three permissive
  --     policies, each requiring brand_can_manage().
  SELECT count(*) INTO v_count
  FROM pg_catalog.pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'brand_members'
    AND cmd IN ('INSERT', 'UPDATE', 'DELETE')
    AND permissive = 'PERMISSIVE'
    AND roles = ARRAY['authenticated']::name[];
  IF v_count <> 3 THEN
    RAISE EXCEPTION 'FAIL: expected exactly three membership mutation policies (found %)', v_count;
  END IF;

  SELECT qual, with_check INTO v_qual, v_check
  FROM pg_catalog.pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'brand_members'
    AND policyname = 'brand_members_insert_manager'
    AND permissive = 'PERMISSIVE'
    AND cmd = 'INSERT'
    AND roles = ARRAY['authenticated']::name[];
  IF v_check IS NULL
     OR v_check !~* '^\(*[[:space:]]*(public\.)?brand_can_manage[[:space:]]*\([[:space:]]*workspace_id[[:space:]]*\)[[:space:]]*\)*$' THEN
    RAISE EXCEPTION 'FAIL: brand_members INSERT must be exactly brand_can_manage(workspace_id)';
  END IF;

  SELECT qual, with_check INTO v_qual, v_check
  FROM pg_catalog.pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'brand_members'
    AND policyname = 'brand_members_update_manager'
    AND permissive = 'PERMISSIVE'
    AND cmd = 'UPDATE'
    AND roles = ARRAY['authenticated']::name[];
  IF v_qual IS NULL OR v_check IS NULL
     OR v_qual !~* '^\(*[[:space:]]*(public\.)?brand_can_manage[[:space:]]*\([[:space:]]*workspace_id[[:space:]]*\)[[:space:]]*\)*$'
     OR v_check !~* '^\(*[[:space:]]*(public\.)?brand_can_manage[[:space:]]*\([[:space:]]*workspace_id[[:space:]]*\)[[:space:]]*\)*$' THEN
    RAISE EXCEPTION 'FAIL: brand_members UPDATE USING and WITH CHECK must each be exactly brand_can_manage(workspace_id)';
  END IF;

  SELECT qual, with_check INTO v_qual, v_check
  FROM pg_catalog.pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'brand_members'
    AND policyname = 'brand_members_delete_manager'
    AND permissive = 'PERMISSIVE'
    AND cmd = 'DELETE'
    AND roles = ARRAY['authenticated']::name[];
  IF v_qual IS NULL
     OR v_qual !~* '^\(*[[:space:]]*(public\.)?brand_can_manage[[:space:]]*\([[:space:]]*workspace_id[[:space:]]*\)[[:space:]]*\)*$' THEN
    RAISE EXCEPTION 'FAIL: brand_members DELETE USING must be exactly brand_can_manage(workspace_id)';
  END IF;

  -- 11. RLS remains enabled and NOT FORCED on both brand tables.
  SELECT count(*) INTO v_count
  FROM pg_catalog.pg_class c
  JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relname IN ('brand_workspaces', 'brand_members')
    AND c.relrowsecurity = true
    AND c.relforcerowsecurity = false;
  IF v_count <> 2 THEN
    RAISE EXCEPTION 'FAIL: RLS must be enabled and not forced on both brand tables';
  END IF;

  -- 12. RLS helper functions exist, are SECURITY DEFINER, use
  --     search_path = pg_catalog, pg_temp, and have an owner that can
  --     safely read both underlying tables (brand_workspaces, brand_members)
  --     without RLS interference.
  --     Verified model: owner = table owner of both brand tables,
  --     RLS enabled not forced (owner bypasses non-FORCED RLS per
  --     PostgreSQL semantics). This is the pattern established by
  --     Migration 0047 for SECURITY DEFINER helpers. The BYPASSRLS
  --     alternative is not verified here.
  SELECT count(*) INTO v_count
  FROM pg_catalog.pg_proc p
  JOIN pg_catalog.pg_roles r ON r.oid = p.proowner
  WHERE p.oid IN (
      (pg_catalog.to_regprocedure('public.brand_is_member(text)'))::pg_catalog.oid,
      (pg_catalog.to_regprocedure('public.brand_can_manage(text)'))::pg_catalog.oid
    )
    AND p.prosecdef = true
    AND EXISTS (
      SELECT 1
      FROM unnest(coalesce(p.proconfig, ARRAY[]::text[])) AS cfg
      WHERE replace(replace(cfg, ' ', ''), '"', '') = 'search_path=pg_catalog,pg_temp'
    )
    AND r.oid = (
      SELECT relowner FROM pg_catalog.pg_class WHERE oid = 'public.brand_workspaces'::pg_catalog.regclass
    )
    AND r.oid = (
      SELECT relowner FROM pg_catalog.pg_class WHERE oid = 'public.brand_members'::pg_catalog.regclass
    )
    AND NOT EXISTS (
      SELECT 1 FROM pg_catalog.pg_class c
      WHERE c.oid IN ('public.brand_workspaces'::pg_catalog.regclass, 'public.brand_members'::pg_catalog.regclass)
        AND c.relforcerowsecurity
    );
  IF v_count <> 2 THEN
    RAISE EXCEPTION 'FAIL: brand helpers must be SECURITY DEFINER, owned by the brand tables owner (RLS enabled not forced), with search_path = pg_catalog, pg_temp';
  END IF;

  IF pg_catalog.pg_get_functiondef(
       (pg_catalog.to_regprocedure('public.brand_can_manage(text)'))::pg_catalog.oid
     ) NOT LIKE '%Brand Owner%'
     OR pg_catalog.pg_get_functiondef(
       (pg_catalog.to_regprocedure('public.brand_can_manage(text)'))::pg_catalog.oid
     ) NOT LIKE '%Brand Admin%' THEN
    RAISE EXCEPTION 'FAIL: brand_can_manage() must preserve Brand Owner and Brand Admin semantics';
  END IF;

  -- Helper EXECUTE privileges: no anon, yes authenticated/service_role.
  IF pg_catalog.has_function_privilege('anon', 'public.brand_is_member(text)', 'EXECUTE')
     OR pg_catalog.has_function_privilege('anon', 'public.brand_can_manage(text)', 'EXECUTE')
     OR NOT pg_catalog.has_function_privilege('authenticated', 'public.brand_is_member(text)', 'EXECUTE')
     OR NOT pg_catalog.has_function_privilege('authenticated', 'public.brand_can_manage(text)', 'EXECUTE')
     OR NOT pg_catalog.has_function_privilege('service_role', 'public.brand_is_member(text)', 'EXECUTE')
     OR NOT pg_catalog.has_function_privilege('service_role', 'public.brand_can_manage(text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL: helper EXECUTE privileges must exclude anon and allow authenticated/service_role';
  END IF;

  -- 13. The demo-owner INSERT policy queries demo_accounts as the
  --     authenticated caller. Verify the static preconditions for row
  --     visibility: table-level SELECT grant, RLS enabled, and an own-row
  --     SELECT policy for authenticated. Final row visibility under RLS
  --     must be confirmed by an authenticated demo-owner session test
  --     (cannot be proven by catalog checks alone).
  IF NOT pg_catalog.has_table_privilege(
       'authenticated', 'public.demo_accounts', 'SELECT'
     ) THEN
    RAISE EXCEPTION 'FAIL: authenticated requires SELECT on demo_accounts for the verified demo-owner policy';
  END IF;

  -- 13a. demo_accounts RLS must be enabled.
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_class c
    JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relname = 'demo_accounts'
      AND c.relrowsecurity = true
  ) THEN
    RAISE EXCEPTION 'FAIL: demo_accounts must have RLS enabled';
  END IF;

  -- 13b. demo_accounts must have a permissive, authenticated own-row
  -- SELECT policy whose complete expression is user_id = (SELECT auth.uid()
  -- [AS uid]). Anchoring rejects OR/extra branches in that policy.
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'demo_accounts'
      AND permissive = 'PERMISSIVE'
      AND cmd = 'SELECT'
      AND roles = ARRAY['authenticated']::name[]
      AND qual ~* '^\(*[[:space:]]*user_id[[:space:]]*=[[:space:]]*\([[:space:]]*SELECT[[:space:]]+auth\.uid[[:space:]]*\([[:space:]]*\)[[:space:]]*(AS[[:space:]]+[[:alnum:]_]+)?[[:space:]]*\)[[:space:]]*\)*$'
  ) THEN
    RAISE EXCEPTION 'FAIL: demo_accounts must have an authenticated SELECT policy scoping to own user_id';
  END IF;

  -- 13c. Pre-deployment gate: a real authenticated demo-owner session
  --      must be able to see its own slug='owner' row. This cannot be
  --      verified by static catalog checks. Documented as required test.

  -- 14. anon has no table privileges on either brand table.
  FOREACH v_priv IN ARRAY ARRAY[
    'SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER'
  ]::text[] LOOP
    IF pg_catalog.has_table_privilege('anon', 'public.brand_workspaces', v_priv)
       OR pg_catalog.has_table_privilege('anon', 'public.brand_members', v_priv) THEN
      RAISE EXCEPTION 'FAIL: anon retains % privilege on a brand table', v_priv;
    END IF;
  END LOOP;

  -- PostgreSQL 17+ adds MAINTAIN. Check it through ACL expansion so this
  -- verification remains parse/runtime compatible with PostgreSQL 15/16.
  IF EXISTS (
    SELECT 1
    FROM pg_catalog.pg_class c
    JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
    CROSS JOIN LATERAL pg_catalog.aclexplode(c.relacl) AS acl
    WHERE n.nspname = 'public'
      AND c.relname IN ('brand_workspaces', 'brand_members')
      AND acl.grantee IN (
        0,
        (SELECT oid FROM pg_catalog.pg_roles WHERE rolname = 'anon')
      )
      AND acl.privilege_type = 'MAINTAIN'
  ) THEN
    RAISE EXCEPTION 'FAIL: PUBLIC or anon retains MAINTAIN privilege on a brand table';
  END IF;

  -- 15. authenticated ACL is narrowed exactly as intended.
  IF NOT pg_catalog.has_table_privilege('authenticated', 'public.brand_workspaces', 'SELECT')
     OR NOT pg_catalog.has_table_privilege('authenticated', 'public.brand_workspaces', 'INSERT') THEN
    RAISE EXCEPTION 'FAIL: authenticated requires SELECT/INSERT on brand_workspaces';
  END IF;

  FOREACH v_priv IN ARRAY ARRAY[
    'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER'
  ]::text[] LOOP
    IF pg_catalog.has_table_privilege('authenticated', 'public.brand_workspaces', v_priv) THEN
      RAISE EXCEPTION 'FAIL: authenticated must not hold % on brand_workspaces', v_priv;
    END IF;
  END LOOP;

  FOREACH v_priv IN ARRAY ARRAY['SELECT', 'INSERT', 'UPDATE', 'DELETE']::text[] LOOP
    IF NOT pg_catalog.has_table_privilege('authenticated', 'public.brand_members', v_priv) THEN
      RAISE EXCEPTION 'FAIL: authenticated requires % on brand_members', v_priv;
    END IF;
  END LOOP;

  FOREACH v_priv IN ARRAY ARRAY['TRUNCATE', 'REFERENCES', 'TRIGGER']::text[] LOOP
    IF pg_catalog.has_table_privilege('authenticated', 'public.brand_members', v_priv) THEN
      RAISE EXCEPTION 'FAIL: authenticated must not hold % on brand_members', v_priv;
    END IF;
  END LOOP;

  -- Authenticated must not hold PostgreSQL 17+ MAINTAIN on either table.
  IF EXISTS (
    SELECT 1
    FROM pg_catalog.pg_class c
    JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
    CROSS JOIN LATERAL pg_catalog.aclexplode(c.relacl) AS acl
    WHERE n.nspname = 'public'
      AND c.relname IN ('brand_workspaces', 'brand_members')
      AND acl.grantee = (SELECT oid FROM pg_catalog.pg_roles WHERE rolname = 'authenticated')
      AND acl.privilege_type = 'MAINTAIN'
  ) THEN
    RAISE EXCEPTION 'FAIL: authenticated retains MAINTAIN privilege on a brand table';
  END IF;

  -- 16. service_role table privileges are preserved.
  FOREACH v_priv IN ARRAY ARRAY[
    'SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER'
  ]::text[] LOOP
    IF NOT pg_catalog.has_table_privilege('service_role', 'public.brand_workspaces', v_priv)
       OR NOT pg_catalog.has_table_privilege('service_role', 'public.brand_members', v_priv) THEN
      RAISE EXCEPTION 'FAIL: service_role lost % privilege on a brand table', v_priv;
    END IF;
  END LOOP;

  -- 17. No grant options held by PUBLIC, anon, or authenticated on
  --     brand tables. Grant options would allow privilege escalation.
  --     PUBLIC is grantee OID 0 (pseudo-role). anon/authenticated checked by OID.
  FOREACH v_priv IN ARRAY ARRAY[
    'SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER', 'MAINTAIN'
  ]::text[] LOOP
    IF EXISTS (
      SELECT 1
      FROM pg_catalog.pg_class c
      JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
      CROSS JOIN LATERAL pg_catalog.aclexplode(c.relacl) AS acl
      WHERE n.nspname = 'public'
        AND c.relname IN ('brand_workspaces', 'brand_members')
        AND (
          acl.grantee = 0  -- PUBLIC pseudo-role
          OR acl.grantee = (SELECT oid FROM pg_catalog.pg_roles WHERE rolname = 'anon')
          OR acl.grantee = (SELECT oid FROM pg_catalog.pg_roles WHERE rolname = 'authenticated')
        )
        AND acl.privilege_type = v_priv
        AND acl.is_grantable
    ) THEN
      RAISE EXCEPTION 'FAIL: PUBLIC/anon/authenticated holds grant option on % privilege on a brand table', v_priv;
    END IF;
  END LOOP;

  -- 18. Architecture invariants are unchanged by this migration.
  IF (
    SELECT pg_catalog.format_type(a.atttypid, a.atttypmod)
    FROM pg_catalog.pg_attribute a
    WHERE a.attrelid = 'public.brand_workspaces'::pg_catalog.regclass
      AND a.attname = 'id'
      AND NOT a.attisdropped
  ) IS DISTINCT FROM 'text' THEN
    RAISE EXCEPTION 'FAIL: brand_workspaces.id must remain text';
  END IF;

  IF (
    SELECT pg_catalog.format_type(a.atttypid, a.atttypmod)
    FROM pg_catalog.pg_attribute a
    WHERE a.attrelid = 'public.brands'::pg_catalog.regclass
      AND a.attname = 'id'
      AND NOT a.attisdropped
  ) IS DISTINCT FROM 'uuid' THEN
    RAISE EXCEPTION 'FAIL: public.brands.id must remain uuid';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_catalog.pg_attribute a
    WHERE a.attrelid = 'public.brand_workspaces'::pg_catalog.regclass
      AND a.attname IN ('default_currency', 'supported_currencies')
      AND NOT a.attisdropped
  ) THEN
    RAISE EXCEPTION 'FAIL: 0048 must not add currency columns';
  END IF;

  RAISE NOTICE 'SUCCESS: All executable 0048 RLS static verification checks passed (18 groups). Manual authenticated-session and post-deployment tests remain separate gates.';
END $$;

-- Manual Cloud SQL Editor: explicit COMMIT closes the BEGIN at line 9.
-- Drizzle Kit: this COMMIT will close Drizzle's outer transaction; see
-- execution mode note at top of file.
COMMIT;
*/

-- Managed Drizzle no-op registration statement; no schema or data change.
SELECT 1;
