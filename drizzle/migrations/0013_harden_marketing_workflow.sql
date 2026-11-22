-- ============================================================
-- My Marketing Workspace: lock submitted work and reviewer reassignment
-- ============================================================

CREATE OR REPLACE FUNCTION public.marketing_insight_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $fn$
DECLARE
  is_author boolean := auth.uid() = NEW.created_by;
  is_reviewer boolean := auth.uid() = NEW.reviewer_id OR auth.uid() = OLD.reviewer_id;
  can_review boolean := public.marketing_can_review(NEW.agency_id);
  content_changed boolean := NEW.client_id <> OLD.client_id
    OR NEW.channel <> OLD.channel
    OR NEW.campaign <> OLD.campaign
    OR NEW.observation <> OLD.observation
    OR NEW.kpi_affected <> OLD.kpi_affected
    OR NEW.evidence <> OLD.evidence
    OR NEW.recommendation <> OLD.recommendation
    OR NEW.expected_outcome <> OLD.expected_outcome
    OR NEW.priority <> OLD.priority
    OR NEW.attachment <> OLD.attachment
    OR COALESCE(NEW.task_id, '00000000-0000-0000-0000-000000000000'::uuid) <> COALESCE(OLD.task_id, '00000000-0000-0000-0000-000000000000'::uuid);
BEGIN
  NEW.updated_at := now();

  IF NEW.reviewer_id IS NOT NULL AND NEW.reviewer_id = NEW.created_by THEN
    RAISE EXCEPTION 'The reviewer must be someone other than the author';
  END IF;

  IF TG_OP = 'UPDATE' THEN
    -- Submitted work is frozen for its author until a decision is recorded.
    IF OLD.status = 'Submitted' AND is_author AND NOT (is_reviewer OR can_review) THEN
      IF content_changed THEN
        RAISE EXCEPTION 'Submitted content is locked. Ask the reviewer to request changes.';
      END IF;
      IF NEW.status IS DISTINCT FROM OLD.status THEN
        RAISE EXCEPTION 'Only the reviewer or a manager can change a submitted insight.';
      END IF;
    END IF;

    -- Only a manager may move the review to someone else; the author may pick one while drafting.
    IF NEW.reviewer_id IS DISTINCT FROM OLD.reviewer_id
      AND NOT can_review
      AND NOT (OLD.status = 'Draft' AND is_author) THEN
      RAISE EXCEPTION 'Only a manager can reassign the reviewer.';
    END IF;

    IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status IN ('Approved','Revision Required') THEN
      IF NOT (can_review OR auth.uid() = NEW.reviewer_id) THEN
        RAISE EXCEPTION 'Only the reviewer or a manager can record this decision';
      END IF;
      IF auth.uid() = NEW.created_by THEN
        RAISE EXCEPTION 'You cannot approve your own submission';
      END IF;
    END IF;

    -- A recorded decision can only be reopened by the reviewer or a manager.
    IF OLD.status IN ('Approved','Revision Required')
      AND NEW.status IS DISTINCT FROM OLD.status
      AND NOT (can_review OR is_reviewer) THEN
      RAISE EXCEPTION 'Only the reviewer or a manager can reopen this decision.';
    END IF;
  END IF;

  RETURN NEW;
END $fn$;

CREATE OR REPLACE FUNCTION public.marketing_report_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $fn$
DECLARE
  is_author boolean := auth.uid() = NEW.created_by;
  is_reviewer boolean := auth.uid() = NEW.reviewer_id OR auth.uid() = OLD.reviewer_id;
  can_review boolean := public.marketing_can_review(NEW.agency_id);
  content_changed boolean := NEW.client_id <> OLD.client_id
    OR NEW.title <> OLD.title
    OR NEW.platform <> OLD.platform
    OR COALESCE(NEW.period_from, DATE '1900-01-01') <> COALESCE(OLD.period_from, DATE '1900-01-01')
    OR COALESCE(NEW.period_to, DATE '1900-01-01') <> COALESCE(OLD.period_to, DATE '1900-01-01')
    OR NEW.summary <> OLD.summary
    OR NEW.metrics <> OLD.metrics
    OR COALESCE(NEW.task_id, '00000000-0000-0000-0000-000000000000'::uuid) <> COALESCE(OLD.task_id, '00000000-0000-0000-0000-000000000000'::uuid);
BEGIN
  NEW.updated_at := now();

  IF NEW.reviewer_id IS NOT NULL AND NEW.reviewer_id = NEW.created_by THEN
    RAISE EXCEPTION 'The reviewer must be someone other than the author';
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF OLD.status = 'Submitted' AND is_author AND NOT (is_reviewer OR can_review) THEN
      IF content_changed THEN
        RAISE EXCEPTION 'Submitted content is locked. Ask the reviewer to request changes.';
      END IF;
      IF NEW.status IS DISTINCT FROM OLD.status THEN
        RAISE EXCEPTION 'Only the reviewer or a manager can change a submitted report.';
      END IF;
    END IF;

    IF NEW.reviewer_id IS DISTINCT FROM OLD.reviewer_id
      AND NOT can_review
      AND NOT (OLD.status = 'Draft' AND is_author) THEN
      RAISE EXCEPTION 'Only a manager can reassign the reviewer.';
    END IF;

    IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status IN ('Approved','Revision Required') THEN
      IF NOT (can_review OR auth.uid() = NEW.reviewer_id) THEN
        RAISE EXCEPTION 'Only the reviewer or a manager can record this decision';
      END IF;
      IF auth.uid() = NEW.created_by THEN
        RAISE EXCEPTION 'You cannot approve your own submission';
      END IF;
    END IF;

    IF OLD.status IN ('Approved','Revision Required')
      AND NEW.status IS DISTINCT FROM OLD.status
      AND NOT (can_review OR is_reviewer) THEN
      RAISE EXCEPTION 'Only the reviewer or a manager can reopen this decision.';
    END IF;
  END IF;

  -- Sharing is the brand hand-off: approved only, and stamped with who and when.
  IF NEW.shared_with_brand AND NOT OLD.shared_with_brand THEN
    IF NEW.status <> 'Approved' THEN
      RAISE EXCEPTION 'Only an approved report can be shared with the brand';
    END IF;
    IF NOT (public.marketing_can_share(NEW.agency_id) OR auth.uid() = NEW.reviewer_id) THEN
      RAISE EXCEPTION 'You do not have permission to share reports with the brand';
    END IF;
    NEW.shared_by := auth.uid();
    NEW.shared_at := now();
  END IF;
  IF NOT NEW.shared_with_brand THEN
    NEW.shared_by := NULL;
    NEW.shared_at := NULL;
  END IF;

  RETURN NEW;
END $fn$;
