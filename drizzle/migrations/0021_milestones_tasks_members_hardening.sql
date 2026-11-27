DROP POLICY IF EXISTS "Write milestones" ON public.team_milestones;
CREATE POLICY "Write milestones" ON public.team_milestones FOR ALL TO authenticated
USING (public.team_has_perm(agency_id, 'projects.manage') OR (EXISTS (SELECT 1 FROM public.agency_members m WHERE m.agency_id = team_milestones.agency_id AND m.user_id = auth.uid()) AND EXISTS (SELECT 1 FROM public.team_projects p WHERE p.id = team_milestones.project_id AND p.agency_id = team_milestones.agency_id AND p.owner_id = auth.uid())))
WITH CHECK (public.team_has_perm(agency_id, 'projects.manage') OR (EXISTS (SELECT 1 FROM public.agency_members m WHERE m.agency_id = team_milestones.agency_id AND m.user_id = auth.uid()) AND EXISTS (SELECT 1 FROM public.team_projects p WHERE p.id = team_milestones.project_id AND p.agency_id = team_milestones.agency_id AND p.owner_id = auth.uid())));

CREATE OR REPLACE FUNCTION public.team_task_guard()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE is_rev boolean;
BEGIN
  NEW.updated_at := now();
  IF NEW.reviewer_id IS NOT NULL AND NEW.reviewer_id = NEW.assignee_id THEN RAISE EXCEPTION 'The reviewer must be someone other than the assignee'; END IF;
  IF TG_OP = 'INSERT' THEN
    IF NEW.status IN ('Approved','Revision Required','Completed') THEN NEW.status := 'To Do'; END IF;
    NEW.approval_status := 'Pending';
    NEW.completed_at := NULL;
    NEW.version := 1;
  END IF;
  IF TG_OP = 'UPDATE' THEN
    is_rev := (auth.uid() = NEW.reviewer_id OR public.team_has_perm(NEW.agency_id, 'tasks.review')) AND auth.uid() IS DISTINCT FROM NEW.assignee_id;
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

CREATE OR REPLACE FUNCTION public.team_member_self_guard()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.agency_id IS DISTINCT FROM OLD.agency_id THEN
    RAISE EXCEPTION 'A membership cannot be moved to another account or agency.';
  END IF;
  IF OLD.user_id = auth.uid() AND (NEW.role_id IS DISTINCT FROM OLD.role_id OR NEW.client_ids IS DISTINCT FROM OLD.client_ids) THEN
    RAISE EXCEPTION 'You cannot change your own role or client access. Ask another manager.';
  END IF;
  RETURN NEW;
END $function$;