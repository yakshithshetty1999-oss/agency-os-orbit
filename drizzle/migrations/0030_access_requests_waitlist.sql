-- OR-E Phase 2 - central Account Setup waitlist and platform administrator review queue.
--
-- LOCAL FILE ONLY. The live schema is managed through Lovable Cloud, so this file is a
-- proposal that must be applied there (or by the database owner). It is NOT executed by
-- this repository and no SQL was run against the live database.
--
-- Security model:
--   * Anonymous visitors may create a pending application through
--     public.submit_access_request() only. They can never read, update or delete rows.
--   * Reading and reviewing applications is restricted to the OR-E platform
--     administrators listed in public.platform_admins. Being the owner of an agency
--     never grants access to another applicant's personal information.
--   * Every review, approval, rejection, note and provisioning write happens inside a
--     server function that verifies the session user against public.platform_admins
--     before it uses the service role key.
--   * No service role key is ever exposed to the browser.
--
-- Correction log (Phase 2.1 review passes):
--   * SQL comments use "--". The earlier draft used "//", which PostgreSQL cannot parse.
--   * public.access_request_events is created before any index, grant or policy that
--     references it, and carries the event_type vocabulary used by the application.
--   * The four access_request_events_* CHECK constraints live on the audit table,
--     next to the columns they actually constrain.
--   * Broad default table privileges for anon and authenticated are revoked for every
--     waitlist table and replaced with the minimum SELECT grants.
--   * Platform-wide authorisation replaces the "agency owner of any agency" assumption.
--   * Direct client INSERT/UPDATE/DELETE policies on the waitlist tables are removed.
--   * Anonymous submission returns a generic boolean acknowledgement. It never returns
--     an application id, so a duplicate submission cannot reveal that an application
--     for the address already exists.
--   * A private submission-attempt log counts every accepted valid RPC attempt, including
--     duplicate submissions, so the rate limits do not rely on access_requests rows.
--   * IP and email rate-limit fingerprints use a database-only secret and pgcrypto HMAC.
--     The IP header remains a proxy-provided rate-limit hint, not an authenticated identity.
--   * reviewed_by and provisioned_user_id are historical references without a foreign
--     key, so deleting an Auth user can never break the approval record of a request.
--
-- Default privilege note:
--   * In a Supabase project the tables of the public schema are owned by postgres, and
--     supabase_admin is the elevated administrative role. Both keep full rights over
--     these tables, which is intended: they are the migration and maintenance roles.
--   * The default privileges of anon and authenticated in the public schema are broad
--     (ALL on tables owned by the owner role), so this migration revokes them per
--     table instead of relying on RLS alone. RLS does not protect against TRUNCATE,
--     and a table grant is required before RLS is evaluated at all.
--   * A global "ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM
--     anon, authenticated" would change unrelated tables, so it is deliberately NOT
--     part of this migration. It is documented as a separate database-owner decision.
--
-- Re-execution:
--   * This is a one shot migration. It is intentionally NOT written with IF NOT EXISTS
--     clauses: a blind re-run would silently accept a drifted schema. If 0030 has to be
--     applied again, run the documented rollback first
--     (drizzle/migrations/ROLLBACK_0030_access_requests_waitlist.sql).

-- Drizzle Kit wraps this migration and its history insert in one transaction.
-- Do not add standalone BEGIN/COMMIT here; the migration runner owns the transaction.

-- ---------------------------------------------------------------------------
-- 0. Required extension preflight
-- ---------------------------------------------------------------------------
-- Supabase installs pgcrypto in the extensions schema. HMAC is used only to create
-- opaque rate-limit fingerprints; it is not used for authentication or authorisation.
DO $or_e_preflight$
BEGIN
  IF to_regprocedure('extensions.hmac(text,text,text)') IS NULL THEN
    RAISE EXCEPTION 'Required function extensions.hmac(text,text,text) is missing. Enable pgcrypto in the extensions schema before applying migration 0030.';
  END IF;
END;
$or_e_preflight$;--> statement-breakpoint


-- ---------------------------------------------------------------------------
-- 1. Platform administrators
-- ---------------------------------------------------------------------------
-- The OR-E platform owner is not modelled as "owner of some agency". The waitlist is a
-- platform-wide resource, so access to it is granted explicitly, one Auth user at a
-- time. The table is intentionally not readable or writable by any application role:
-- only the service role (server functions) and the database owner may touch it.
CREATE TABLE public.platform_admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);--> statement-breakpoint


-- ---------------------------------------------------------------------------
-- 2. Waitlist applications
-- ---------------------------------------------------------------------------
CREATE TABLE public.access_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  email text NOT NULL,
  normalized_email text NOT NULL,
  company_name text NOT NULL DEFAULT '',
  intended_use text NOT NULL,
  operational_challenge text,
  other_challenge text,
  status text NOT NULL DEFAULT 'pending',
  previous_status text,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  -- Historical reference to the administrator who reviewed the application. It is not
  -- a foreign key on purpose: deleting that Auth user must never break, and never
  -- block, the approval record of an application.
  reviewed_by uuid,
  reviewed_at timestamptz,
  admin_note text NOT NULL DEFAULT '',
  -- agency workspace ids are uuid, brand workspace ids are text: keep the column untyped.
  approved_product text,
  approved_workspace_id text,
  approved_role_id uuid,
  approved_brand_role text,
  -- Historical reference to the account that was provisioned. Also not a foreign key,
  -- for the same reason as reviewed_by.
  provisioned_user_id uuid,
  provisioned_at timestamptz,
  -- Keyed IP rate-limit fingerprint. It is empty when trusted request metadata has no
  -- address. It is not an authenticated identity and is never exposed to the browser.
  submitter_ip_hash text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT access_requests_status_check CHECK (status IN ('pending','approved','rejected')),
  CONSTRAINT access_requests_previous_status_check CHECK (previous_status IS NULL OR previous_status IN ('pending','approved','rejected')),
  CONSTRAINT access_requests_product_check CHECK (approved_product IS NULL OR approved_product IN ('agency','brand')),
  CONSTRAINT access_requests_brand_role_check CHECK (approved_brand_role IS NULL OR approved_brand_role IN ('Brand Owner','Brand Manager')),
  CONSTRAINT access_requests_review_check CHECK (
    (status = 'pending' AND reviewed_at IS NULL AND reviewed_by IS NULL)
    OR (status <> 'pending' AND reviewed_at IS NOT NULL AND reviewed_by IS NOT NULL)
  ),
  -- A request is only marked provisioned when it is approved and the account exists.
  CONSTRAINT access_requests_provision_check CHECK (
    (provisioned_at IS NULL AND provisioned_user_id IS NULL)
    OR (status = 'approved' AND provisioned_at IS NOT NULL AND provisioned_user_id IS NOT NULL)
  ),
  -- The explanation belongs to the "Other" challenge and to nothing else.
  CONSTRAINT access_requests_other_challenge_check CHECK (
    (operational_challenge IS DISTINCT FROM 'Other' AND other_challenge IS NULL)
    OR (operational_challenge = 'Other' AND length(btrim(coalesce(other_challenge,''))) >= 3)
  ),
  CONSTRAINT access_requests_email_check CHECK (normalized_email = lower(btrim(normalized_email)) AND normalized_email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]{2,}$'),
  CONSTRAINT access_requests_intended_use_check CHECK (intended_use IN (
    'Run a marketing / growth agency',
    'Manage multiple brands (D2C / eCommerce)',
    'For an in-house marketing / brand team',
    'As a freelancer / consultant',
    'Explore for future use'
  )),
  CONSTRAINT access_requests_challenge_check CHECK (operational_challenge IS NULL OR operational_challenge IN (
    'Managing multiple clients and brands',
    'Managing projects, tasks and deadlines',
    'Managing team members and workload',
    'Tracking marketing performance and reports',
    'Managing approvals and team collaboration',
    'Connecting different tools and workflows',
    'Improving overall business operations',
    'Other'
  ))
);--> statement-breakpoint


-- ---------------------------------------------------------------------------
-- 3. Audit trail
-- ---------------------------------------------------------------------------
-- Application state changes are recorded as audit rows. The table is created before
-- any index on it; normal application clients cannot write audit rows directly.
CREATE TABLE public.access_request_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES public.access_requests(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  previous_status text,
  new_status text,
  admin_note text NOT NULL DEFAULT '',
  approved_product text,
  approved_workspace_id text,
  approved_role_id uuid,
  approved_brand_role text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT access_request_events_type_check CHECK (event_type IN (
    'request_submitted',
    'request_approved',
    'request_rejected',
    'request_kept_pending',
    'admin_note_updated',
    'account_provisioned'
  )),
  CONSTRAINT access_request_events_previous_status_check CHECK (previous_status IS NULL OR previous_status IN ('pending','approved','rejected')),
  CONSTRAINT access_request_events_new_status_check CHECK (new_status IS NULL OR new_status IN ('pending','approved','rejected')),
  CONSTRAINT access_request_events_product_check CHECK (approved_product IS NULL OR approved_product IN ('agency','brand')),
  CONSTRAINT access_request_events_brand_role_check CHECK (approved_brand_role IS NULL OR approved_brand_role IN ('Brand Owner','Brand Manager'))
);--> statement-breakpoint


-- ---------------------------------------------------------------------------
-- 4. Resolved identity map
-- ---------------------------------------------------------------------------
-- Safe mapping from a normalised applicant email to the Auth user id that was resolved
-- for it. It lets the server recognise an existing identity without rescanning the
-- whole Auth user list on every approval, and it is removed automatically when the
-- Auth user is deleted.
CREATE TABLE public.access_request_identity_cache (
  normalized_email text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT access_request_identity_cache_email_check CHECK (normalized_email = lower(btrim(normalized_email)))
);--> statement-breakpoint


-- ---------------------------------------------------------------------------
-- 5. Rate limit secret
-- ---------------------------------------------------------------------------
-- A random secret that only exists inside this database. It keys the connection
-- fingerprint so the fingerprint cannot be reproduced outside the database and cannot
-- be linked across databases. No application role may read it.
CREATE TABLE public.access_request_rate_limit_secret (
  id boolean PRIMARY KEY DEFAULT true,
  secret text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT access_request_rate_limit_secret_singleton CHECK (id)
);--> statement-breakpoint


INSERT INTO public.access_request_rate_limit_secret (id, secret)
VALUES (
  true,
  gen_random_uuid()::text || gen_random_uuid()::text
)
ON CONFLICT (id) DO NOTHING;--> statement-breakpoint


-- ---------------------------------------------------------------------------
-- 6. Submission-attempt log
-- ---------------------------------------------------------------------------
-- This private table records accepted, syntactically valid RPC attempts, including
-- repeat submissions that do not create a second access_requests row. Only keyed
-- fingerprints are stored; raw email and IP values are not copied into this table.
-- Attempts rejected by a rate-limit exception do not commit because the exception
-- rolls back the RPC transaction. The previously accepted attempts keep the caller
-- blocked until their rolling window expires.
CREATE TABLE public.access_request_submission_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email_fingerprint text NOT NULL,
  ip_fingerprint text NOT NULL DEFAULT '',
  attempted_at timestamptz NOT NULL DEFAULT now()
);--> statement-breakpoint


-- ---------------------------------------------------------------------------
-- 7. Indexes (after every table exists)
-- ---------------------------------------------------------------------------
-- One pending application per email address.
CREATE UNIQUE INDEX access_requests_single_pending_idx
  ON public.access_requests (normalized_email)
  WHERE status = 'pending';--> statement-breakpoint

CREATE INDEX access_requests_status_idx ON public.access_requests (status, submitted_at DESC);--> statement-breakpoint

CREATE INDEX access_requests_recent_idx ON public.access_requests (normalized_email, submitted_at DESC);--> statement-breakpoint

CREATE INDEX access_requests_ip_idx ON public.access_requests (submitter_ip_hash, submitted_at DESC)
  WHERE submitter_ip_hash <> '';--> statement-breakpoint

CREATE INDEX access_request_events_request_idx ON public.access_request_events (request_id, created_at DESC);--> statement-breakpoint

CREATE INDEX access_request_events_type_idx ON public.access_request_events (event_type, created_at DESC);--> statement-breakpoint

CREATE INDEX access_request_identity_cache_user_idx ON public.access_request_identity_cache (user_id);--> statement-breakpoint

CREATE INDEX access_request_attempts_email_idx
  ON public.access_request_submission_attempts (email_fingerprint, attempted_at DESC);--> statement-breakpoint

CREATE INDEX access_request_attempts_ip_idx
  ON public.access_request_submission_attempts (ip_fingerprint, attempted_at DESC)
  WHERE ip_fingerprint <> '';--> statement-breakpoint

CREATE INDEX access_request_attempts_time_idx
  ON public.access_request_submission_attempts (attempted_at DESC);--> statement-breakpoint


-- ---------------------------------------------------------------------------
-- 8. Privileges
-- ---------------------------------------------------------------------------
-- The default privileges of anon and authenticated in the public schema are broad, so
-- they are revoked explicitly for the six new tables. RLS alone is not enough: a
-- table grant is required before RLS is evaluated at all, and RLS never covers TRUNCATE.
REVOKE ALL ON public.platform_admins FROM PUBLIC, anon, authenticated;--> statement-breakpoint

REVOKE ALL ON public.access_requests FROM PUBLIC, anon, authenticated;--> statement-breakpoint

REVOKE ALL ON public.access_request_events FROM PUBLIC, anon, authenticated;--> statement-breakpoint

REVOKE ALL ON public.access_request_identity_cache FROM PUBLIC, anon, authenticated;--> statement-breakpoint

REVOKE ALL ON public.access_request_rate_limit_secret FROM PUBLIC, anon, authenticated;--> statement-breakpoint

REVOKE ALL ON public.access_request_submission_attempts FROM PUBLIC, anon, authenticated, service_role;--> statement-breakpoint


-- Platform administrators read the queue directly; RLS decides which rows they see.
-- No INSERT, UPDATE or DELETE is granted to any application role.
GRANT SELECT ON public.access_requests TO authenticated;--> statement-breakpoint

GRANT SELECT ON public.access_request_events TO authenticated;--> statement-breakpoint


-- The service role stays server side only.
GRANT ALL ON public.platform_admins TO service_role;--> statement-breakpoint

GRANT ALL ON public.access_requests TO service_role;--> statement-breakpoint

GRANT ALL ON public.access_request_events TO service_role;--> statement-breakpoint

GRANT ALL ON public.access_request_identity_cache TO service_role;--> statement-breakpoint

GRANT ALL ON public.access_request_rate_limit_secret TO service_role;--> statement-breakpoint


ALTER TABLE public.platform_admins ENABLE ROW LEVEL SECURITY;--> statement-breakpoint

ALTER TABLE public.access_requests ENABLE ROW LEVEL SECURITY;--> statement-breakpoint

ALTER TABLE public.access_request_events ENABLE ROW LEVEL SECURITY;--> statement-breakpoint

ALTER TABLE public.access_request_identity_cache ENABLE ROW LEVEL SECURITY;--> statement-breakpoint

ALTER TABLE public.access_request_rate_limit_secret ENABLE ROW LEVEL SECURITY;--> statement-breakpoint

ALTER TABLE public.access_request_submission_attempts ENABLE ROW LEVEL SECURITY;--> statement-breakpoint


-- ---------------------------------------------------------------------------
-- 9. Platform administrator authorisation
-- ---------------------------------------------------------------------------
-- Returns the authorisation result for the current session user only. It never accepts
-- a client supplied user id, and the table it reads is not readable by any application
-- role, so the only way to become a platform administrator is the documented bootstrap.
CREATE OR REPLACE FUNCTION public.is_platform_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.platform_admins p
    WHERE p.user_id = auth.uid()
  );
$$;--> statement-breakpoint

REVOKE ALL ON FUNCTION public.is_platform_admin() FROM PUBLIC, anon, authenticated;--> statement-breakpoint

GRANT EXECUTE ON FUNCTION public.is_platform_admin() TO authenticated;--> statement-breakpoint


-- Ordinary authenticated users and anonymous visitors cannot read the queue.
CREATE POLICY "Platform admins read access requests" ON public.access_requests
  FOR SELECT TO authenticated
  USING (public.is_platform_admin());--> statement-breakpoint


CREATE POLICY "Platform admins read access request events" ON public.access_request_events
  FOR SELECT TO authenticated
  USING (public.is_platform_admin());--> statement-breakpoint


-- No INSERT, UPDATE or DELETE policy exists for anon or authenticated on either table,
-- so a client can never write an application, change a review decision or forge an
-- audit row. Those writes only happen inside the server functions, which verify the
-- session user against public.platform_admins first.

-- ---------------------------------------------------------------------------
-- 10. Anonymous submission
-- ---------------------------------------------------------------------------
-- Creates a pending application only. It never creates an Auth user, a profile, an
-- agency, a brand workspace, a membership, a password or a session.
--
-- The function answers with a generic boolean. It never returns an application id and
-- it never reports that an address is already on the waitlist, so an applicant cannot
-- discover whether an application for the address exists, cannot obtain an existing
-- application id, and cannot learn whether the address has an account.
CREATE OR REPLACE FUNCTION public.submit_access_request(
  _full_name text,
  _email text,
  _company_name text,
  _intended_use text,
  _operational_challenge text,
  _other_challenge text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_name text := btrim(coalesce(_full_name, ''));
  v_email text := lower(btrim(coalesce(_email, '')));
  v_company text := btrim(coalesce(_company_name, ''));
  v_use text := btrim(coalesce(_intended_use, ''));
  v_challenge text := btrim(coalesce(_operational_challenge, ''));
  v_other text := btrim(coalesce(_other_challenge, ''));
  v_raw_ip text := '';
  v_secret text := '';
  v_email_hash text := '';
  v_ip_hash text := '';
  v_email_attempts_hour bigint := 0;
  v_email_attempts_day bigint := 0;
  v_ip_attempts_hour bigint := 0;
  v_global_attempts_hour bigint := 0;
  v_id uuid;
BEGIN
  IF length(v_name) < 2 OR length(v_name) > 120 THEN
    RAISE EXCEPTION 'invalid_input: Enter your full name.';
  END IF;
  IF length(v_email) > 254 OR v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]{2,}$' THEN
    RAISE EXCEPTION 'invalid_input: Enter a valid email address.';
  END IF;
  IF length(v_company) > 120 THEN
    RAISE EXCEPTION 'invalid_input: Keep the company name under 120 characters.';
  END IF;
  IF v_use NOT IN (
    'Run a marketing / growth agency',
    'Manage multiple brands (D2C / eCommerce)',
    'For an in-house marketing / brand team',
    'As a freelancer / consultant',
    'Explore for future use'
  ) THEN
    RAISE EXCEPTION 'invalid_input: Choose how you plan to use OR-E.';
  END IF;
  IF v_challenge <> '' AND v_challenge NOT IN (
    'Managing multiple clients and brands',
    'Managing projects, tasks and deadlines',
    'Managing team members and workload',
    'Tracking marketing performance and reports',
    'Managing approvals and team collaboration',
    'Connecting different tools and workflows',
    'Improving overall business operations',
    'Other'
  ) THEN
    RAISE EXCEPTION 'invalid_input: Choose one of the listed options.';
  END IF;
  IF v_challenge = 'Other' AND length(v_other) < 3 THEN
    RAISE EXCEPTION 'invalid_input: Tell us briefly what the challenge is.';
  END IF;
  IF length(v_other) > 600 THEN
    RAISE EXCEPTION 'invalid_input: Keep your answer under 600 characters.';
  END IF;

  -- Serialize rate-limit checks and attempt writes. OR-E's public waitlist is a
  -- low-volume endpoint; one transaction-scoped lock makes the rolling counters
  -- deterministic under concurrent submissions.
  PERFORM pg_advisory_xact_lock(7302410030::bigint);

  -- Read the client address from Supabase's documented first X-Forwarded-For entry.
  -- It is a rate-limit hint only. The edge/proxy must overwrite or sanitise this header;
  -- never use it as proof of identity. If it is absent or malformed, IP throttling skips.
  BEGIN
    v_raw_ip := btrim(
      split_part(
        coalesce(
          nullif(current_setting('request.headers', true), '')::json
            ->> 'x-forwarded-for',
          ''
        ),
        ',',
        1
      )
    );
  EXCEPTION WHEN others THEN
    v_raw_ip := '';
  END;

  -- Canonicalise a syntactically valid IPv4/IPv6 address. Invalid forwarded values
  -- are ignored rather than becoming arbitrary attacker-controlled rate-limit keys.
  IF v_raw_ip <> '' THEN
    BEGIN
      v_raw_ip := host(v_raw_ip::inet);
    EXCEPTION WHEN others THEN
      v_raw_ip := '';
    END;
  END IF;

  -- The secret is private to this database. HMAC fingerprints are used only as
  -- opaque rate-limit keys, not for login, authorisation, signatures or data integrity.
  SELECT s.secret
    INTO v_secret
  FROM public.access_request_rate_limit_secret AS s
  WHERE s.id = true;

  IF v_secret IS NULL OR v_secret = '' THEN
    RAISE EXCEPTION 'rate_limit_unavailable: The waitlist rate-limit secret is not configured.';
  END IF;

  v_email_hash := encode(
    extensions.hmac(v_email, v_secret || ':email', 'sha256'),
    'hex'
  );

  IF v_raw_ip <> '' THEN
    v_ip_hash := encode(
      extensions.hmac(v_raw_ip, v_secret || ':ip', 'sha256'),
      'hex'
    );
  END IF;

  -- Retain only the maximum rolling-window period required by the limits below.
  DELETE FROM public.access_request_submission_attempts
  WHERE attempted_at < now() - interval '24 hours';

  SELECT count(*)
    INTO v_email_attempts_hour
  FROM public.access_request_submission_attempts
  WHERE email_fingerprint = v_email_hash
    AND attempted_at > now() - interval '1 hour';

  SELECT count(*)
    INTO v_email_attempts_day
  FROM public.access_request_submission_attempts
  WHERE email_fingerprint = v_email_hash
    AND attempted_at > now() - interval '24 hours';

  SELECT count(*)
    INTO v_global_attempts_hour
  FROM public.access_request_submission_attempts
  WHERE attempted_at > now() - interval '1 hour';

  IF v_ip_hash <> '' THEN
    SELECT count(*)
      INTO v_ip_attempts_hour
    FROM public.access_request_submission_attempts
    WHERE ip_fingerprint = v_ip_hash
      AND attempted_at > now() - interval '1 hour';
  END IF;

  -- Limits count accepted valid submissions, including duplicate submissions.
  -- The sixth attempt in an hour, eleventh in 24 hours, eleventh per IP per hour,
  -- and 201st global attempt per hour are rejected. Rejected transactions roll back.
  IF v_email_attempts_hour >= 5 OR v_email_attempts_day >= 10 THEN
    RAISE EXCEPTION 'rate_limited: Too many requests for this email. Please try again later.';
  END IF;

  IF v_ip_hash <> '' AND v_ip_attempts_hour >= 10 THEN
    RAISE EXCEPTION 'rate_limited: Too many requests from this connection. Please try again later.';
  END IF;

  IF v_global_attempts_hour >= 200 THEN
    RAISE EXCEPTION 'rate_limited: The waitlist is receiving too many requests right now. Please try again later.';
  END IF;

  -- Record this valid attempt before checking the pending-request unique index.
  -- That means repeat submissions count against limits even though they create no row
  -- in access_requests. A later exception in this RPC rolls this log row back as well.
  INSERT INTO public.access_request_submission_attempts (
    email_fingerprint,
    ip_fingerprint,
    attempted_at
  ) VALUES (
    v_email_hash,
    v_ip_hash,
    now()
  );

  -- The partial unique index on (normalized_email) WHERE status = 'pending' is the
  -- concurrency guard: a racing second insert conflicts and is ignored instead of
  -- creating a second pending application.
  INSERT INTO public.access_requests (
    full_name, email, normalized_email, company_name, intended_use,
    operational_challenge, other_challenge, status, submitted_at, submitter_ip_hash
  ) VALUES (
    v_name, v_email, v_email, v_company, v_use,
    nullif(v_challenge, ''),
    CASE WHEN v_challenge = 'Other' THEN nullif(v_other, '') ELSE NULL END,
    'pending', now(), v_ip_hash
  )
  ON CONFLICT (normalized_email) WHERE status = 'pending' DO NOTHING
  RETURNING id INTO v_id;

  -- Only a real insert produces an audit event. A duplicate produces nothing and
  -- reports nothing.
  IF v_id IS NOT NULL THEN
    INSERT INTO public.access_request_events (
      request_id, event_type, actor_id, previous_status, new_status, admin_note
    ) VALUES (
      v_id, 'request_submitted', NULL, NULL, 'pending', ''
    );
  END IF;

  -- The acknowledgement is identical for a fresh and for a duplicate submission.
  RETURN true;
END;
$$;--> statement-breakpoint

REVOKE ALL ON FUNCTION public.submit_access_request(text, text, text, text, text, text) FROM PUBLIC, anon, authenticated;--> statement-breakpoint

GRANT EXECUTE ON FUNCTION public.submit_access_request(text, text, text, text, text, text) TO anon, authenticated;--> statement-breakpoint


-- ---------------------------------------------------------------------------
-- End of OR-E Phase 2 waitlist migration 0030.
-- ---------------------------------------------------------------------------

