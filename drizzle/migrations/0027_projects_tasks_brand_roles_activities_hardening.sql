
DROP POLICY IF EXISTS "Update projects" ON public.team_projects;
CREATE POLICY "Update projects" ON public.team_projects FOR UPDATE TO authenticated
  USING (public.team_is_member(agency_id) AND (public.team_has_perm(agency_id, 'projects.manage') OR owner_id = auth.uid()))
  WITH CHECK (public.team_is_member(agency_id));

CREATE OR REPLACE FUNCTION public.team_project_lock_agency() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.agency_id IS DISTINCT FROM OLD.agency_id THEN RAISE EXCEPTION 'A project cannot be moved to another agency'; END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS team_project_lock_agency ON public.team_projects;
CREATE TRIGGER team_project_lock_agency BEFORE UPDATE ON public.team_projects FOR EACH ROW EXECUTE FUNCTION public.team_project_lock_agency();

CREATE OR REPLACE FUNCTION public.team_task_guard()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE is_rev boolean;
BEGIN
  NEW.updated_at := now();
  IF NEW.reviewer_id IS NOT NULL AND NEW.reviewer_id = NEW.assignee_id THEN RAISE EXCEPTION 'The reviewer must be someone other than the assignee'; END IF;
  IF NEW.reviewer_id IS NOT NULL AND NEW.reviewer_id = NEW.created_by
     AND (TG_OP = 'INSERT' OR NEW.reviewer_id IS DISTINCT FROM OLD.reviewer_id)
     AND NOT public.team_has_perm(NEW.agency_id, 'tasks.review') THEN
    RAISE EXCEPTION 'The task creator cannot be its reviewer';
  END IF;
  IF TG_OP = 'INSERT' THEN
    IF NEW.status IN ('Approved','Revision Required','Completed') THEN NEW.status := 'To Do'; END IF;
    NEW.approval_status := 'Pending';
    NEW.completed_at := NULL;
    NEW.version := 1;
  END IF;
  IF TG_OP = 'UPDATE' THEN
    -- Review authority comes from the reviewer recorded before this change, never one set in the same update.
    is_rev := (public.team_has_perm(NEW.agency_id, 'tasks.review')
               OR (auth.uid() = OLD.reviewer_id AND auth.uid() IS DISTINCT FROM OLD.created_by))
              AND auth.uid() IS DISTINCT FROM NEW.assignee_id;
    IF NEW.approval_status IS DISTINCT FROM OLD.approval_status AND NEW.approval_status IN ('Approved','Changes requested','Rejected') AND NOT is_rev THEN RAISE EXCEPTION 'Only the reviewer or a manager (not the assignee) can record a review decision'; END IF;
    IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status IN ('Approved','Revision Required') AND NOT is_rev THEN RAISE EXCEPTION 'Only the reviewer or a manager (not the assignee) can approve or request revisions'; END IF;
    IF NEW.status = 'Completed' AND OLD.status <> 'Completed' AND OLD.reviewer_id IS NOT NULL AND OLD.approval_status <> 'Approved' THEN RAISE EXCEPTION 'This task needs reviewer approval before it can be completed'; END IF;
    IF (NEW.assignee_id IS DISTINCT FROM OLD.assignee_id OR NEW.reviewer_id IS DISTINCT FROM OLD.reviewer_id) AND NOT (public.team_has_perm(NEW.agency_id, 'tasks.create_any') OR auth.uid() = OLD.created_by) THEN RAISE EXCEPTION 'You cannot reassign this task'; END IF;
    IF NEW.status = 'Review' AND OLD.status <> 'Review' THEN NEW.version := OLD.version + 1; NEW.approval_status := 'Pending'; END IF;
    IF NEW.status = 'Completed' AND OLD.status <> 'Completed' THEN NEW.completed_at := now(); END IF;
    IF NEW.status <> 'Completed' THEN NEW.completed_at := NULL; END IF;
  END IF;
  RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.brand_member_role_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE is_owner boolean;
BEGIN
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;
  is_owner := EXISTS (SELECT 1 FROM public.brand_workspaces WHERE id = NEW.workspace_id AND owner_id = auth.uid())
           OR EXISTS (SELECT 1 FROM public.brand_members WHERE workspace_id = NEW.workspace_id AND user_id = auth.uid() AND role = 'Brand Owner');
  IF TG_OP = 'UPDATE' THEN
    IF NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.workspace_id IS DISTINCT FROM OLD.workspace_id THEN RAISE EXCEPTION 'A membership cannot be moved'; END IF;
    IF OLD.user_id = auth.uid() AND NEW.role IS DISTINCT FROM OLD.role AND NOT is_owner THEN RAISE EXCEPTION 'You cannot change your own role'; END IF;
  END IF;
  IF NEW.role = 'Brand Owner' AND (TG_OP = 'INSERT' OR OLD.role IS DISTINCT FROM 'Brand Owner') AND NOT is_owner THEN
    RAISE EXCEPTION 'Only a Brand Owner can grant owner access';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS brand_member_role_guard ON public.brand_members;
CREATE TRIGGER brand_member_role_guard BEFORE INSERT OR UPDATE ON public.brand_members FOR EACH ROW EXECUTE FUNCTION public.brand_member_role_guard();

CREATE OR REPLACE FUNCTION public.crm_activity_assign_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;
  IF NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.agency_id IS DISTINCT FROM OLD.agency_id THEN
    RAISE EXCEPTION 'An activity cannot be moved to another owner or agency';
  END IF;
  IF NEW.assigned_to IS DISTINCT FROM OLD.assigned_to AND NEW.agency_id IS NOT NULL
     AND NOT public.team_has_perm(NEW.agency_id, 'team.manage') THEN
    RAISE EXCEPTION 'Only a manager can reassign this activity';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS crm_activity_assign_guard ON public.crm_activities;
CREATE TRIGGER crm_activity_assign_guard BEFORE UPDATE ON public.crm_activities FOR EACH ROW EXECUTE FUNCTION public.crm_activity_assign_guard();

REVOKE EXECUTE ON FUNCTION public.brand_member_role_guard() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.crm_activity_assign_guard() FROM public, anon, authenticated;
