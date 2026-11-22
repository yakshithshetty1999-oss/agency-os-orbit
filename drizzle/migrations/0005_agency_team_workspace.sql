CREATE TABLE public.agencies (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, created_by uuid NOT NULL DEFAULT auth.uid(), created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.agency_roles (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), agency_id uuid NOT NULL REFERENCES public.agencies(id) ON DELETE CASCADE, name text NOT NULL, permissions text[] NOT NULL DEFAULT '{}', is_system boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (agency_id, name));
CREATE TABLE public.agency_members (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), agency_id uuid NOT NULL REFERENCES public.agencies(id) ON DELETE CASCADE, user_id uuid NOT NULL, role_id uuid NOT NULL REFERENCES public.agency_roles(id), display_name text NOT NULL DEFAULT '', email text NOT NULL DEFAULT '', department text NOT NULL DEFAULT 'General', capacity_hours int NOT NULL DEFAULT 40, client_ids text[] NOT NULL DEFAULT '{}', created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (agency_id, user_id));
CREATE TABLE public.agency_invites (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), agency_id uuid NOT NULL REFERENCES public.agencies(id) ON DELETE CASCADE, email text NOT NULL, role_id uuid NOT NULL REFERENCES public.agency_roles(id) ON DELETE CASCADE, department text NOT NULL DEFAULT 'General', invited_by uuid NOT NULL DEFAULT auth.uid(), created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (agency_id, email));
CREATE TABLE public.team_projects (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), agency_id uuid NOT NULL REFERENCES public.agencies(id) ON DELETE CASCADE, name text NOT NULL, description text NOT NULL DEFAULT '', client_id text, owner_id uuid NOT NULL, member_ids uuid[] NOT NULL DEFAULT '{}', deadline date, deliverables text NOT NULL DEFAULT '', status text NOT NULL DEFAULT 'Planning', created_by uuid NOT NULL DEFAULT auth.uid(), created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.team_milestones (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), project_id uuid NOT NULL REFERENCES public.team_projects(id) ON DELETE CASCADE, agency_id uuid NOT NULL REFERENCES public.agencies(id) ON DELETE CASCADE, title text NOT NULL, due date, done boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.team_tasks (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), agency_id uuid NOT NULL REFERENCES public.agencies(id) ON DELETE CASCADE, project_id uuid REFERENCES public.team_projects(id) ON DELETE SET NULL, client_id text, title text NOT NULL, description text NOT NULL DEFAULT '', assignee_id uuid, reviewer_id uuid, created_by uuid NOT NULL DEFAULT auth.uid(), priority text NOT NULL DEFAULT 'Medium', start_date date, deadline date, status text NOT NULL DEFAULT 'To Do', approval_status text NOT NULL DEFAULT 'Not submitted', checklist jsonb NOT NULL DEFAULT '[]', version int NOT NULL DEFAULT 0, estimate_hours numeric NOT NULL DEFAULT 0, shared_with_brand boolean NOT NULL DEFAULT false, completed_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.team_messages (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), agency_id uuid NOT NULL REFERENCES public.agencies(id) ON DELETE CASCADE, kind text NOT NULL DEFAULT 'comment', task_id uuid REFERENCES public.team_tasks(id) ON DELETE CASCADE, project_id uuid REFERENCES public.team_projects(id) ON DELETE CASCADE, author_id uuid NOT NULL DEFAULT auth.uid(), title text, body text NOT NULL, mentions uuid[] NOT NULL DEFAULT '{}', created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.team_task_files (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), task_id uuid NOT NULL REFERENCES public.team_tasks(id) ON DELETE CASCADE, agency_id uuid NOT NULL REFERENCES public.agencies(id) ON DELETE CASCADE, uploaded_by uuid NOT NULL DEFAULT auth.uid(), kind text NOT NULL DEFAULT 'deliverable', file_name text NOT NULL, storage_path text NOT NULL, version int NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.team_task_activity (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), task_id uuid NOT NULL REFERENCES public.team_tasks(id) ON DELETE CASCADE, agency_id uuid NOT NULL, actor_id uuid, action text NOT NULL, detail text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.team_notifications (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, agency_id uuid NOT NULL, title text NOT NULL, body text NOT NULL DEFAULT '', link text, read boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.team_leave (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), agency_id uuid NOT NULL REFERENCES public.agencies(id) ON DELETE CASCADE, user_id uuid NOT NULL DEFAULT auth.uid(), start_date date NOT NULL, end_date date NOT NULL, kind text NOT NULL DEFAULT 'Leave', note text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now());

GRANT SELECT, INSERT, UPDATE, DELETE ON public.agencies, public.agency_roles, public.agency_members, public.agency_invites, public.team_projects, public.team_milestones, public.team_tasks, public.team_messages, public.team_task_files, public.team_leave TO authenticated;
GRANT SELECT ON public.team_task_activity TO authenticated;
GRANT SELECT, UPDATE, DELETE ON public.team_notifications TO authenticated;
GRANT ALL ON public.agencies, public.agency_roles, public.agency_members, public.agency_invites, public.team_projects, public.team_milestones, public.team_tasks, public.team_messages, public.team_task_files, public.team_task_activity, public.team_notifications, public.team_leave TO service_role;

ALTER TABLE public.agencies ENABLE ROW LEVEL SECURITY; ALTER TABLE public.agency_roles ENABLE ROW LEVEL SECURITY; ALTER TABLE public.agency_members ENABLE ROW LEVEL SECURITY; ALTER TABLE public.agency_invites ENABLE ROW LEVEL SECURITY; ALTER TABLE public.team_projects ENABLE ROW LEVEL SECURITY; ALTER TABLE public.team_milestones ENABLE ROW LEVEL SECURITY; ALTER TABLE public.team_tasks ENABLE ROW LEVEL SECURITY; ALTER TABLE public.team_messages ENABLE ROW LEVEL SECURITY; ALTER TABLE public.team_task_files ENABLE ROW LEVEL SECURITY; ALTER TABLE public.team_task_activity ENABLE ROW LEVEL SECURITY; ALTER TABLE public.team_notifications ENABLE ROW LEVEL SECURITY; ALTER TABLE public.team_leave ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.team_is_member(_agency uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS (SELECT 1 FROM agency_members WHERE agency_id = _agency AND user_id = auth.uid()) $$;
CREATE OR REPLACE FUNCTION public.team_has_perm(_agency uuid, _perm text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS (SELECT 1 FROM agency_members m JOIN agency_roles r ON r.id = m.role_id WHERE m.agency_id = _agency AND m.user_id = auth.uid() AND _perm = ANY(r.permissions)) $$;
CREATE OR REPLACE FUNCTION public.team_can_see_project(_project uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS (SELECT 1 FROM team_projects p WHERE p.id = _project AND public.team_is_member(p.agency_id) AND (public.team_has_perm(p.agency_id, 'tasks.view_all') OR p.owner_id = auth.uid() OR auth.uid() = ANY(p.member_ids) OR EXISTS (SELECT 1 FROM team_tasks t WHERE t.project_id = p.id AND auth.uid() IN (t.assignee_id, t.reviewer_id, t.created_by)))) $$;
CREATE OR REPLACE FUNCTION public.team_can_see_task(_task uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS (SELECT 1 FROM team_tasks t WHERE t.id = _task AND public.team_is_member(t.agency_id) AND (public.team_has_perm(t.agency_id, 'tasks.view_all') OR auth.uid() IN (t.assignee_id, t.reviewer_id, t.created_by))) $$;
GRANT EXECUTE ON FUNCTION public.team_is_member(uuid), public.team_has_perm(uuid, text), public.team_can_see_project(uuid), public.team_can_see_task(uuid) TO authenticated;

CREATE POLICY "Members read agency" ON public.agencies FOR SELECT TO authenticated USING (public.team_is_member(id));
CREATE POLICY "Managers update agency" ON public.agencies FOR UPDATE TO authenticated USING (public.team_has_perm(id, 'team.manage')) WITH CHECK (public.team_has_perm(id, 'team.manage'));
CREATE POLICY "Members read roles" ON public.agency_roles FOR SELECT TO authenticated USING (public.team_is_member(agency_id));
CREATE POLICY "Managers write roles" ON public.agency_roles FOR ALL TO authenticated USING (public.team_has_perm(agency_id, 'team.manage') AND NOT is_system) WITH CHECK (public.team_has_perm(agency_id, 'team.manage') AND NOT is_system);
CREATE POLICY "Members read members" ON public.agency_members FOR SELECT TO authenticated USING (public.team_is_member(agency_id));
CREATE POLICY "Managers write members" ON public.agency_members FOR UPDATE TO authenticated USING (public.team_has_perm(agency_id, 'team.manage')) WITH CHECK (public.team_has_perm(agency_id, 'team.manage'));
CREATE POLICY "Managers remove members" ON public.agency_members FOR DELETE TO authenticated USING (public.team_has_perm(agency_id, 'team.manage') AND user_id <> auth.uid());
CREATE POLICY "Invites visible" ON public.agency_invites FOR SELECT TO authenticated USING (public.team_has_perm(agency_id, 'team.manage') OR lower(email) = lower(auth.jwt() ->> 'email'));
CREATE POLICY "Managers write invites" ON public.agency_invites FOR ALL TO authenticated USING (public.team_has_perm(agency_id, 'team.manage')) WITH CHECK (public.team_has_perm(agency_id, 'team.manage'));
CREATE POLICY "See projects" ON public.team_projects FOR SELECT TO authenticated USING (public.team_can_see_project(id));
CREATE POLICY "Create projects" ON public.team_projects FOR INSERT TO authenticated WITH CHECK (public.team_has_perm(agency_id, 'projects.manage') AND created_by = auth.uid());
CREATE POLICY "Update projects" ON public.team_projects FOR UPDATE TO authenticated USING (public.team_has_perm(agency_id, 'projects.manage') OR owner_id = auth.uid()) WITH CHECK (public.team_is_member(agency_id));
CREATE POLICY "Delete projects" ON public.team_projects FOR DELETE TO authenticated USING (public.team_has_perm(agency_id, 'projects.manage'));
CREATE POLICY "See milestones" ON public.team_milestones FOR SELECT TO authenticated USING (public.team_can_see_project(project_id));
CREATE POLICY "Write milestones" ON public.team_milestones FOR ALL TO authenticated USING (public.team_has_perm(agency_id, 'projects.manage') OR EXISTS (SELECT 1 FROM public.team_projects p WHERE p.id = project_id AND p.owner_id = auth.uid())) WITH CHECK (public.team_has_perm(agency_id, 'projects.manage') OR EXISTS (SELECT 1 FROM public.team_projects p WHERE p.id = project_id AND p.owner_id = auth.uid()));
CREATE POLICY "See tasks" ON public.team_tasks FOR SELECT TO authenticated USING (public.team_is_member(agency_id) AND (public.team_has_perm(agency_id, 'tasks.view_all') OR auth.uid() IN (assignee_id, reviewer_id, created_by)));
CREATE POLICY "Create tasks" ON public.team_tasks FOR INSERT TO authenticated WITH CHECK (public.team_is_member(agency_id) AND created_by = auth.uid() AND (public.team_has_perm(agency_id, 'tasks.create_any') OR assignee_id = auth.uid()));
CREATE POLICY "Update tasks" ON public.team_tasks FOR UPDATE TO authenticated USING (public.team_is_member(agency_id) AND (public.team_has_perm(agency_id, 'tasks.create_any') OR auth.uid() IN (assignee_id, reviewer_id, created_by))) WITH CHECK (public.team_is_member(agency_id));
CREATE POLICY "Delete tasks" ON public.team_tasks FOR DELETE TO authenticated USING (public.team_has_perm(agency_id, 'tasks.create_any') OR created_by = auth.uid());
CREATE POLICY "See messages" ON public.team_messages FOR SELECT TO authenticated USING (public.team_is_member(agency_id) AND (task_id IS NULL OR public.team_can_see_task(task_id)) AND (project_id IS NULL OR public.team_can_see_project(project_id)));
CREATE POLICY "Post messages" ON public.team_messages FOR INSERT TO authenticated WITH CHECK (author_id = auth.uid() AND public.team_is_member(agency_id) AND (task_id IS NULL OR public.team_can_see_task(task_id)) AND (project_id IS NULL OR public.team_can_see_project(project_id)) AND (kind <> 'announcement' OR public.team_has_perm(agency_id, 'announce')));
CREATE POLICY "Delete own messages" ON public.team_messages FOR DELETE TO authenticated USING (author_id = auth.uid());
CREATE POLICY "See files" ON public.team_task_files FOR SELECT TO authenticated USING (public.team_can_see_task(task_id));
CREATE POLICY "Add files" ON public.team_task_files FOR INSERT TO authenticated WITH CHECK (uploaded_by = auth.uid() AND public.team_can_see_task(task_id));
CREATE POLICY "See activity" ON public.team_task_activity FOR SELECT TO authenticated USING (public.team_can_see_task(task_id));
CREATE POLICY "Own notifications" ON public.team_notifications FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Own notifications update" ON public.team_notifications FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Own notifications delete" ON public.team_notifications FOR DELETE TO authenticated USING (user_id = auth.uid());
CREATE POLICY "See leave" ON public.team_leave FOR SELECT TO authenticated USING (public.team_is_member(agency_id));
CREATE POLICY "Write leave" ON public.team_leave FOR ALL TO authenticated USING (user_id = auth.uid() OR public.team_has_perm(agency_id, 'team.manage')) WITH CHECK (public.team_is_member(agency_id) AND (user_id = auth.uid() OR public.team_has_perm(agency_id, 'team.manage')));

CREATE OR REPLACE FUNCTION public.team_create_agency(_name text, _display_name text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE a uuid; owner_role uuid; all_p text[] := ARRAY['team.manage','projects.manage','tasks.create_any','tasks.view_all','tasks.review','announce','dashboard.view','clients.all'];
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  IF EXISTS (SELECT 1 FROM agency_members WHERE user_id = auth.uid()) THEN RAISE EXCEPTION 'You already belong to an agency'; END IF;
  INSERT INTO agencies(name) VALUES (_name) RETURNING id INTO a;
  INSERT INTO agency_roles(agency_id, name, permissions, is_system) VALUES (a, 'Agency Owner', all_p, true) RETURNING id INTO owner_role;
  INSERT INTO agency_roles(agency_id, name, permissions, is_system) VALUES
    (a, 'Operations Manager', all_p, true),
    (a, 'Department Manager', ARRAY['projects.manage','tasks.create_any','tasks.view_all','tasks.review','announce','dashboard.view'], true),
    (a, 'Account Manager', ARRAY['projects.manage','tasks.create_any','tasks.view_all','tasks.review'], true),
    (a, 'Performance Marketer', '{}', true), (a, 'Creative Strategist', '{}', true), (a, 'Designer', '{}', true),
    (a, 'Video Editor', '{}', true), (a, 'SEO Executive', '{}', true), (a, 'Freelancer / External Collaborator', '{}', true);
  INSERT INTO agency_members(agency_id, user_id, role_id, display_name, email, department) VALUES (a, auth.uid(), owner_role, _display_name, coalesce(auth.jwt() ->> 'email',''), 'Leadership');
  RETURN a;
END $$;
CREATE OR REPLACE FUNCTION public.team_accept_invites(_display_name text) RETURNS int LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n int := 0; i record;
BEGIN
  FOR i IN SELECT * FROM agency_invites WHERE lower(email) = lower(auth.jwt() ->> 'email') LOOP
    IF NOT EXISTS (SELECT 1 FROM agency_members WHERE user_id = auth.uid()) THEN
      INSERT INTO agency_members(agency_id, user_id, role_id, display_name, email, department) VALUES (i.agency_id, auth.uid(), i.role_id, _display_name, auth.jwt() ->> 'email', i.department);
      INSERT INTO team_notifications(user_id, agency_id, title, body) SELECT m.user_id, i.agency_id, 'New team member', _display_name || ' joined the agency' FROM agency_members m JOIN agency_roles r ON r.id = m.role_id WHERE m.agency_id = i.agency_id AND 'team.manage' = ANY(r.permissions) AND m.user_id <> auth.uid();
      n := n + 1;
    END IF;
    DELETE FROM agency_invites WHERE id = i.id;
  END LOOP;
  RETURN n;
END $$;
GRANT EXECUTE ON FUNCTION public.team_create_agency(text, text), public.team_accept_invites(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.team_notify(_user uuid, _agency uuid, _title text, _body text, _link text) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  INSERT INTO team_notifications(user_id, agency_id, title, body, link) SELECT _user, _agency, _title, _body, _link WHERE _user IS NOT NULL AND _user IS DISTINCT FROM auth.uid() $$;
REVOKE EXECUTE ON FUNCTION public.team_notify(uuid, uuid, text, text, text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.team_task_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE is_rev boolean;
BEGIN
  NEW.updated_at := now();
  IF TG_OP = 'UPDATE' THEN
    is_rev := auth.uid() = NEW.reviewer_id OR public.team_has_perm(NEW.agency_id, 'tasks.review');
    IF NEW.approval_status IS DISTINCT FROM OLD.approval_status AND NEW.approval_status IN ('Approved','Changes requested','Rejected') AND NOT is_rev THEN RAISE EXCEPTION 'Only the reviewer or a manager can record a review decision'; END IF;
    IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status IN ('Approved','Revision Required') AND NOT is_rev THEN RAISE EXCEPTION 'Only the reviewer or a manager can approve or request revisions'; END IF;
    IF NEW.status = 'Completed' AND OLD.status <> 'Completed' AND OLD.reviewer_id IS NOT NULL AND OLD.approval_status <> 'Approved' THEN RAISE EXCEPTION 'This task needs reviewer approval before it can be completed'; END IF;
    IF (NEW.assignee_id IS DISTINCT FROM OLD.assignee_id OR NEW.reviewer_id IS DISTINCT FROM OLD.reviewer_id) AND NOT (public.team_has_perm(NEW.agency_id, 'tasks.create_any') OR auth.uid() = OLD.created_by) THEN RAISE EXCEPTION 'You cannot reassign this task'; END IF;
    IF NEW.status = 'Review' AND OLD.status <> 'Review' THEN NEW.version := OLD.version + 1; NEW.approval_status := 'Pending'; END IF;
    IF NEW.status = 'Completed' AND OLD.status <> 'Completed' THEN NEW.completed_at := now(); END IF;
    IF NEW.status <> 'Completed' THEN NEW.completed_at := NULL; END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER team_task_guard BEFORE INSERT OR UPDATE ON public.team_tasks FOR EACH ROW EXECUTE FUNCTION public.team_task_guard();

CREATE OR REPLACE FUNCTION public.team_task_audit() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE link text := '/team-tasks?task=' || NEW.id;
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO team_task_activity(task_id, agency_id, actor_id, action, detail) VALUES (NEW.id, NEW.agency_id, auth.uid(), 'created', NEW.title);
    PERFORM public.team_notify(NEW.assignee_id, NEW.agency_id, 'New task assigned', NEW.title, link);
    RETURN NEW;
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO team_task_activity(task_id, agency_id, actor_id, action, detail) VALUES (NEW.id, NEW.agency_id, auth.uid(), 'status', OLD.status || ' → ' || NEW.status);
    IF NEW.status = 'Review' THEN PERFORM public.team_notify(NEW.reviewer_id, NEW.agency_id, 'Review requested (v' || NEW.version || ')', NEW.title, link); END IF;
    IF NEW.status IN ('Approved','Revision Required','Blocked','Cancelled','Completed') THEN PERFORM public.team_notify(NEW.assignee_id, NEW.agency_id, 'Task ' || lower(NEW.status), NEW.title, link); END IF;
  END IF;
  IF NEW.approval_status IS DISTINCT FROM OLD.approval_status THEN INSERT INTO team_task_activity(task_id, agency_id, actor_id, action, detail) VALUES (NEW.id, NEW.agency_id, auth.uid(), 'review', NEW.approval_status || ' (v' || NEW.version || ')'); END IF;
  IF NEW.assignee_id IS DISTINCT FROM OLD.assignee_id THEN
    INSERT INTO team_task_activity(task_id, agency_id, actor_id, action, detail) VALUES (NEW.id, NEW.agency_id, auth.uid(), 'assigned', coalesce((SELECT display_name FROM agency_members WHERE user_id = NEW.assignee_id AND agency_id = NEW.agency_id), 'Unassigned'));
    PERFORM public.team_notify(NEW.assignee_id, NEW.agency_id, 'New task assigned', NEW.title, link);
  END IF;
  IF NEW.reviewer_id IS DISTINCT FROM OLD.reviewer_id THEN INSERT INTO team_task_activity(task_id, agency_id, actor_id, action, detail) VALUES (NEW.id, NEW.agency_id, auth.uid(), 'reviewer', coalesce((SELECT display_name FROM agency_members WHERE user_id = NEW.reviewer_id AND agency_id = NEW.agency_id), 'None')); END IF;
  IF NEW.deadline IS DISTINCT FROM OLD.deadline OR NEW.priority IS DISTINCT FROM OLD.priority THEN INSERT INTO team_task_activity(task_id, agency_id, actor_id, action, detail) VALUES (NEW.id, NEW.agency_id, auth.uid(), 'updated', 'Priority ' || NEW.priority || ', deadline ' || coalesce(NEW.deadline::text, 'none')); END IF;
  IF NEW.shared_with_brand AND NOT OLD.shared_with_brand THEN INSERT INTO team_task_activity(task_id, agency_id, actor_id, action, detail) VALUES (NEW.id, NEW.agency_id, auth.uid(), 'shared', 'Approved deliverable shared with the client'); END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER team_task_audit AFTER INSERT OR UPDATE ON public.team_tasks FOR EACH ROW EXECUTE FUNCTION public.team_task_audit();

CREATE OR REPLACE FUNCTION public.team_message_notify() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE u uuid; t record; who text;
BEGIN
  SELECT display_name INTO who FROM agency_members WHERE user_id = NEW.author_id AND agency_id = NEW.agency_id;
  FOREACH u IN ARRAY NEW.mentions LOOP
    IF EXISTS (SELECT 1 FROM agency_members WHERE user_id = u AND agency_id = NEW.agency_id) THEN
      PERFORM public.team_notify(u, NEW.agency_id, coalesce(who,'Someone') || ' mentioned you', left(NEW.body, 140), CASE WHEN NEW.task_id IS NOT NULL THEN '/team-tasks?task=' || NEW.task_id WHEN NEW.project_id IS NOT NULL THEN '/team-projects' ELSE '/workspace' END);
    END IF;
  END LOOP;
  IF NEW.task_id IS NOT NULL THEN
    SELECT * INTO t FROM team_tasks WHERE id = NEW.task_id;
    INSERT INTO team_task_activity(task_id, agency_id, actor_id, action, detail) VALUES (NEW.task_id, NEW.agency_id, NEW.author_id, NEW.kind, left(NEW.body, 200));
    IF NOT (t.assignee_id = ANY(NEW.mentions)) THEN PERFORM public.team_notify(t.assignee_id, NEW.agency_id, 'New ' || NEW.kind || ' on your task', t.title, '/team-tasks?task=' || t.id); END IF;
  END IF;
  IF NEW.kind = 'announcement' THEN
    INSERT INTO team_notifications(user_id, agency_id, title, body, link) SELECT user_id, NEW.agency_id, 'Announcement: ' || coalesce(NEW.title,''), left(NEW.body,140), '/workspace' FROM agency_members WHERE agency_id = NEW.agency_id AND user_id <> NEW.author_id;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER team_message_notify AFTER INSERT ON public.team_messages FOR EACH ROW EXECUTE FUNCTION public.team_message_notify();

CREATE OR REPLACE FUNCTION public.team_file_audit() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN INSERT INTO team_task_activity(task_id, agency_id, actor_id, action, detail) VALUES (NEW.task_id, NEW.agency_id, NEW.uploaded_by, 'file', NEW.kind || ': ' || NEW.file_name || ' (v' || NEW.version || ')'); RETURN NEW; END $$;
CREATE TRIGGER team_file_audit AFTER INSERT ON public.team_task_files FOR EACH ROW EXECUTE FUNCTION public.team_file_audit();

CREATE INDEX team_tasks_agency_idx ON public.team_tasks(agency_id, status);
CREATE INDEX team_tasks_assignee_idx ON public.team_tasks(assignee_id);
CREATE INDEX team_messages_task_idx ON public.team_messages(task_id);
CREATE INDEX team_notifications_user_idx ON public.team_notifications(user_id, read);

CREATE POLICY "Team files read" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'team-files' AND public.team_can_see_task(((storage.foldername(name))[2])::uuid));
CREATE POLICY "Team files upload" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'team-files' AND public.team_can_see_task(((storage.foldername(name))[2])::uuid));