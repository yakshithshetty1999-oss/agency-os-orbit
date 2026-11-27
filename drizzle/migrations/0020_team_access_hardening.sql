DROP POLICY IF EXISTS "Delete tasks" ON public.team_tasks;
CREATE POLICY "Delete tasks" ON public.team_tasks FOR DELETE TO authenticated
USING (public.team_is_member(agency_id) AND (public.team_has_perm(agency_id, 'tasks.create_any') OR created_by = auth.uid()));

DROP POLICY IF EXISTS "Delete own messages" ON public.team_messages;
CREATE POLICY "Delete own messages" ON public.team_messages FOR DELETE TO authenticated
USING (author_id = auth.uid() AND public.team_is_member(agency_id));

DROP POLICY IF EXISTS "Write leave" ON public.team_leave;
CREATE POLICY "Write leave" ON public.team_leave FOR ALL TO authenticated
USING (public.team_is_member(agency_id) AND (user_id = auth.uid() OR public.team_has_perm(agency_id, 'team.manage')))
WITH CHECK (public.team_is_member(agency_id) AND (user_id = auth.uid() OR public.team_has_perm(agency_id, 'team.manage')));

DROP POLICY IF EXISTS "Members create own insights" ON public.marketing_insights;
CREATE POLICY "Members create own insights" ON public.marketing_insights FOR INSERT TO authenticated
WITH CHECK (public.team_is_member(agency_id) AND created_by = auth.uid() AND status IN ('Draft','Submitted'));

DROP POLICY IF EXISTS "Members create own reports" ON public.marketing_report_submissions;
CREATE POLICY "Members create own reports" ON public.marketing_report_submissions FOR INSERT TO authenticated
WITH CHECK (public.team_is_member(agency_id) AND created_by = auth.uid() AND status IN ('Draft','Submitted') AND shared_with_brand = false);

CREATE OR REPLACE FUNCTION public.team_member_self_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF OLD.user_id = auth.uid() AND (NEW.role_id IS DISTINCT FROM OLD.role_id OR NEW.client_ids IS DISTINCT FROM OLD.client_ids OR NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.agency_id IS DISTINCT FROM OLD.agency_id) THEN
    RAISE EXCEPTION 'You cannot change your own role or client access. Ask another manager.';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS team_member_self_guard ON public.agency_members;
CREATE TRIGGER team_member_self_guard BEFORE UPDATE ON public.agency_members FOR EACH ROW EXECUTE FUNCTION public.team_member_self_guard();

CREATE OR REPLACE FUNCTION public.team_role_self_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND EXISTS (SELECT 1 FROM public.agency_members WHERE role_id = OLD.id AND user_id = auth.uid())
     AND (TG_OP = 'DELETE' OR NEW.permissions IS DISTINCT FROM OLD.permissions OR NEW.agency_id IS DISTINCT FROM OLD.agency_id) THEN
    RAISE EXCEPTION 'You cannot change the permissions of a role you hold. Ask another manager.';
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS team_role_self_guard ON public.agency_roles;
CREATE TRIGGER team_role_self_guard BEFORE UPDATE OR DELETE ON public.agency_roles FOR EACH ROW EXECUTE FUNCTION public.team_role_self_guard();
REVOKE EXECUTE ON FUNCTION public.team_member_self_guard() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.team_role_self_guard() FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.team_task_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE is_rev boolean;
BEGIN
  NEW.updated_at := now();
  IF NEW.reviewer_id IS NOT NULL AND NEW.reviewer_id = NEW.assignee_id THEN RAISE EXCEPTION 'The reviewer must be someone other than the assignee'; END IF;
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
END $$;