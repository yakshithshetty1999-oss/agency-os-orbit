CREATE TABLE public.agency_activity_log (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), agency_id uuid NOT NULL REFERENCES public.agencies(id) ON DELETE CASCADE, actor_id uuid DEFAULT auth.uid(), action text NOT NULL, target text NOT NULL DEFAULT '', path text NOT NULL DEFAULT '', detail text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX agency_activity_log_agency_time ON public.agency_activity_log (agency_id, created_at DESC);
GRANT SELECT, INSERT ON public.agency_activity_log TO authenticated;
GRANT ALL ON public.agency_activity_log TO service_role;
ALTER TABLE public.agency_activity_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members log own activity" ON public.agency_activity_log FOR INSERT TO authenticated WITH CHECK (actor_id = auth.uid() AND public.team_is_member(agency_id) AND action IN ('viewed','clicked'));
CREATE POLICY "Managers read all logs, members own" ON public.agency_activity_log FOR SELECT TO authenticated USING (public.team_has_perm(agency_id, 'team.manage') OR (actor_id = auth.uid() AND public.team_is_member(agency_id)));

CREATE OR REPLACE FUNCTION public.log_team_change() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record; lbl text; act text;
BEGIN
  IF TG_OP = 'DELETE' THEN r := OLD; act := 'deleted'; ELSIF TG_OP = 'INSERT' THEN r := NEW; act := 'created'; ELSE r := NEW; act := 'changed'; END IF;
  lbl := CASE TG_TABLE_NAME WHEN 'team_tasks' THEN 'Task: ' || (to_jsonb(r)->>'title') WHEN 'team_projects' THEN 'Project: ' || (to_jsonb(r)->>'name') WHEN 'agency_members' THEN 'Member: ' || (to_jsonb(r)->>'display_name') WHEN 'agency_roles' THEN 'Role: ' || (to_jsonb(r)->>'name') ELSE TG_TABLE_NAME END;
  INSERT INTO agency_activity_log (agency_id, actor_id, action, target, detail)
  VALUES ((to_jsonb(r)->>'agency_id')::uuid, auth.uid(), act, lbl,
    CASE WHEN TG_TABLE_NAME = 'team_tasks' AND TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN 'Status ' || OLD.status || ' → ' || NEW.status ELSE '' END);
  RETURN NULL;
EXCEPTION WHEN others THEN RETURN NULL;
END $$;
CREATE TRIGGER log_tasks AFTER INSERT OR UPDATE OR DELETE ON public.team_tasks FOR EACH ROW EXECUTE FUNCTION public.log_team_change();
CREATE TRIGGER log_projects AFTER INSERT OR UPDATE OR DELETE ON public.team_projects FOR EACH ROW EXECUTE FUNCTION public.log_team_change();
CREATE TRIGGER log_members AFTER INSERT OR UPDATE OR DELETE ON public.agency_members FOR EACH ROW EXECUTE FUNCTION public.log_team_change();
CREATE TRIGGER log_roles AFTER INSERT OR UPDATE OR DELETE ON public.agency_roles FOR EACH ROW EXECUTE FUNCTION public.log_team_change();