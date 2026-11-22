-- ============================================================
-- My Marketing Workspace: insights & recommendations + report reviews
-- ============================================================

-- ---------- helpers (security definer: no RLS recursion) ----------

CREATE OR REPLACE FUNCTION public.marketing_can_see_client(_agency uuid, _client text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $fn$
  SELECT EXISTS (SELECT 1 FROM agency_members m WHERE m.agency_id = _agency AND m.user_id = auth.uid())
    AND (
      public.team_has_perm(_agency, 'reports.view_all')
      OR EXISTS (SELECT 1 FROM agency_members m WHERE m.agency_id = _agency AND m.user_id = auth.uid() AND _client = ANY (m.client_ids))
      OR EXISTS (SELECT 1 FROM team_tasks t WHERE t.agency_id = _agency AND t.client_id = _client AND auth.uid() IN (t.assignee_id, t.reviewer_id, t.created_by))
    );
$fn$;

CREATE OR REPLACE FUNCTION public.marketing_can_review(_agency uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $fn$ SELECT public.team_has_perm(_agency, 'insights.approve') OR public.team_has_perm(_agency, 'tasks.review') $fn$;

CREATE OR REPLACE FUNCTION public.marketing_can_share(_agency uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $fn$ SELECT public.team_has_perm(_agency, 'brand.share_report') $fn$;

-- ---------- marketing_insights ----------

CREATE TABLE public.marketing_insights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id uuid NOT NULL REFERENCES public.agencies(id) ON DELETE CASCADE,
  client_id text NOT NULL,
  channel text NOT NULL DEFAULT 'Meta Ads',
  campaign text NOT NULL DEFAULT '',
  observation text NOT NULL,
  kpi_affected text NOT NULL DEFAULT '',
  evidence text NOT NULL DEFAULT '',
  recommendation text NOT NULL,
  expected_outcome text NOT NULL DEFAULT '',
  priority text NOT NULL DEFAULT 'Medium',
  status text NOT NULL DEFAULT 'Draft',
  created_by uuid NOT NULL,
  reviewer_id uuid,
  feedback text NOT NULL DEFAULT '',
  task_id uuid REFERENCES public.team_tasks(id) ON DELETE SET NULL,
  attachment text NOT NULL DEFAULT '',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.marketing_insights TO authenticated;
GRANT ALL ON public.marketing_insights TO service_role;

ALTER TABLE public.marketing_insights ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members see allowed client insights" ON public.marketing_insights
  FOR SELECT TO authenticated USING (public.marketing_can_see_client(agency_id, client_id));

CREATE POLICY "Members create own insights" ON public.marketing_insights
  FOR INSERT TO authenticated WITH CHECK (public.team_is_member(agency_id) AND created_by = auth.uid());

CREATE POLICY "Author reviewer or manager edits insights" ON public.marketing_insights
  FOR UPDATE TO authenticated
  USING (public.team_is_member(agency_id) AND (created_by = auth.uid() OR auth.uid() = reviewer_id OR public.marketing_can_review(agency_id)))
  WITH CHECK (public.team_is_member(agency_id));

CREATE POLICY "Author deletes own insight" ON public.marketing_insights
  FOR DELETE TO authenticated USING (created_by = auth.uid() AND public.team_is_member(agency_id));

CREATE OR REPLACE FUNCTION public.marketing_insight_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $fn$
BEGIN
  NEW.updated_at := now();
  IF NEW.reviewer_id IS NOT NULL AND NEW.reviewer_id = NEW.created_by THEN
    RAISE EXCEPTION 'The reviewer must be someone other than the author';
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status AND NEW.status IN ('Approved','Revision Required') THEN
    IF NOT (public.marketing_can_review(NEW.agency_id) OR auth.uid() = NEW.reviewer_id) THEN
      RAISE EXCEPTION 'Only the reviewer or a manager can record this decision';
    END IF;
    IF auth.uid() = NEW.created_by THEN RAISE EXCEPTION 'You cannot approve your own submission'; END IF;
  END IF;
  RETURN NEW;
END $fn$;

CREATE TRIGGER marketing_insight_guard BEFORE INSERT OR UPDATE ON public.marketing_insights
  FOR EACH ROW EXECUTE FUNCTION public.marketing_insight_guard();

CREATE OR REPLACE FUNCTION public.marketing_insight_audit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $fn$
DECLARE link text := '/my-marketing/insights?insight=' || NEW.id;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status = 'Submitted' THEN PERFORM public.team_notify(NEW.reviewer_id, NEW.agency_id, 'Insight submitted for review', NEW.observation, link); END IF;
    RETURN NEW;
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status = 'Submitted' THEN PERFORM public.team_notify(NEW.reviewer_id, NEW.agency_id, 'Insight submitted for review', NEW.observation, link); END IF;
    IF NEW.status = 'Approved' THEN PERFORM public.team_notify(NEW.created_by, NEW.agency_id, 'Insight approved', NEW.observation, link); END IF;
    IF NEW.status = 'Revision Required' THEN PERFORM public.team_notify(NEW.created_by, NEW.agency_id, 'Revisions requested on your insight', NEW.observation, link); END IF;
  END IF;
  RETURN NEW;
END $fn$;

CREATE TRIGGER marketing_insight_audit AFTER INSERT OR UPDATE ON public.marketing_insights
  FOR EACH ROW EXECUTE FUNCTION public.marketing_insight_audit();

CREATE TRIGGER log_insights AFTER INSERT OR DELETE OR UPDATE ON public.marketing_insights
  FOR EACH ROW EXECUTE FUNCTION public.log_team_change();

-- ---------- marketing_report_submissions ----------

CREATE TABLE public.marketing_report_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id uuid NOT NULL REFERENCES public.agencies(id) ON DELETE CASCADE,
  client_id text NOT NULL,
  title text NOT NULL,
  platform text NOT NULL DEFAULT 'Meta Ads',
  period_from date,
  period_to date,
  summary text NOT NULL DEFAULT '',
  metrics jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'Draft',
  created_by uuid NOT NULL,
  reviewer_id uuid,
  feedback text NOT NULL DEFAULT '',
  task_id uuid REFERENCES public.team_tasks(id) ON DELETE SET NULL,
  shared_with_brand boolean NOT NULL DEFAULT false,
  shared_by uuid,
  shared_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.marketing_report_submissions TO authenticated;
GRANT ALL ON public.marketing_report_submissions TO service_role;

ALTER TABLE public.marketing_report_submissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members see allowed client reports" ON public.marketing_report_submissions
  FOR SELECT TO authenticated USING (public.marketing_can_see_client(agency_id, client_id));

CREATE POLICY "Members create own reports" ON public.marketing_report_submissions
  FOR INSERT TO authenticated WITH CHECK (public.team_is_member(agency_id) AND created_by = auth.uid());

CREATE POLICY "Author reviewer or manager edits reports" ON public.marketing_report_submissions
  FOR UPDATE TO authenticated
  USING (public.team_is_member(agency_id) AND (created_by = auth.uid() OR auth.uid() = reviewer_id OR public.marketing_can_review(agency_id)))
  WITH CHECK (public.team_is_member(agency_id));

CREATE POLICY "Author deletes own report" ON public.marketing_report_submissions
  FOR DELETE TO authenticated USING (created_by = auth.uid() AND public.team_is_member(agency_id));

CREATE OR REPLACE FUNCTION public.marketing_report_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $fn$
BEGIN
  NEW.updated_at := now();
  IF NEW.reviewer_id IS NOT NULL AND NEW.reviewer_id = NEW.created_by THEN
    RAISE EXCEPTION 'The reviewer must be someone other than the author';
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status AND NEW.status IN ('Approved','Revision Required') THEN
    IF NOT (public.marketing_can_review(NEW.agency_id) OR auth.uid() = NEW.reviewer_id) THEN
      RAISE EXCEPTION 'Only the reviewer or a manager can record this decision';
    END IF;
    IF auth.uid() = NEW.created_by THEN RAISE EXCEPTION 'You cannot approve your own submission'; END IF;
  END IF;
  IF NEW.shared_with_brand AND NOT OLD.shared_with_brand THEN
    IF NEW.status <> 'Approved' THEN RAISE EXCEPTION 'Only an approved report can be shared with the brand'; END IF;
    IF NOT (public.marketing_can_share(NEW.agency_id) OR auth.uid() = NEW.reviewer_id) THEN RAISE EXCEPTION 'You do not have permission to share reports with the brand'; END IF;
    NEW.shared_by := auth.uid();
    NEW.shared_at := now();
  END IF;
  IF NOT NEW.shared_with_brand THEN NEW.shared_by := NULL; NEW.shared_at := NULL; END IF;
  RETURN NEW;
END $fn$;

CREATE TRIGGER marketing_report_guard BEFORE INSERT OR UPDATE ON public.marketing_report_submissions
  FOR EACH ROW EXECUTE FUNCTION public.marketing_report_guard();

CREATE OR REPLACE FUNCTION public.marketing_report_audit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $fn$
DECLARE link text := '/my-marketing/reviews?report=' || NEW.id;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status = 'Submitted' THEN PERFORM public.team_notify(NEW.reviewer_id, NEW.agency_id, 'Report submitted for review', NEW.title, link); END IF;
    RETURN NEW;
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status = 'Submitted' THEN PERFORM public.team_notify(NEW.reviewer_id, NEW.agency_id, 'Report submitted for review', NEW.title, link); END IF;
    IF NEW.status = 'Approved' THEN PERFORM public.team_notify(NEW.created_by, NEW.agency_id, 'Report approved', NEW.title, link); END IF;
    IF NEW.status = 'Revision Required' THEN PERFORM public.team_notify(NEW.created_by, NEW.agency_id, 'Revisions requested on your report', NEW.title, link); END IF;
  END IF;
  IF NEW.shared_with_brand AND NOT OLD.shared_with_brand THEN
    PERFORM public.team_notify(NEW.created_by, NEW.agency_id, 'Report shared with the brand', NEW.title, link);
  END IF;
  RETURN NEW;
END $fn$;

CREATE TRIGGER marketing_report_audit AFTER INSERT OR UPDATE ON public.marketing_report_submissions
  FOR EACH ROW EXECUTE FUNCTION public.marketing_report_audit();

CREATE TRIGGER log_report_submissions AFTER INSERT OR DELETE OR UPDATE ON public.marketing_report_submissions
  FOR EACH ROW EXECUTE FUNCTION public.log_team_change();