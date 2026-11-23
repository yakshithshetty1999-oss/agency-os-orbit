CREATE TABLE public.brand_workspaces (
  id text PRIMARY KEY,
  name text NOT NULL,
  owner_id uuid NOT NULL,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.brand_workspaces TO authenticated;
GRANT ALL ON public.brand_workspaces TO service_role;
ALTER TABLE public.brand_workspaces ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.brand_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id text NOT NULL REFERENCES public.brand_workspaces(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  role text NOT NULL,
  display_name text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, user_id)
);
GRANT SELECT ON public.brand_members TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.brand_members TO authenticated;
GRANT ALL ON public.brand_members TO service_role;
ALTER TABLE public.brand_members ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.brand_is_member(_workspace text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.brand_members WHERE workspace_id = _workspace AND user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.brand_workspaces WHERE id = _workspace AND owner_id = auth.uid())
$$;

CREATE OR REPLACE FUNCTION public.brand_can_manage(_workspace text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.brand_workspaces WHERE id = _workspace AND owner_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.brand_members WHERE workspace_id = _workspace AND user_id = auth.uid() AND role IN ('Brand Owner', 'Brand Admin'))
$$;

CREATE POLICY "Members see brand workspaces" ON public.brand_workspaces FOR SELECT TO authenticated
  USING (public.brand_is_member(id));
CREATE POLICY "Members see brand memberships" ON public.brand_members FOR SELECT TO authenticated
  USING (public.brand_is_member(workspace_id));
CREATE POLICY "Owners manage brand memberships" ON public.brand_members FOR ALL TO authenticated
  USING (public.brand_can_manage(workspace_id)) WITH CHECK (public.brand_can_manage(workspace_id));

INSERT INTO public.brand_workspaces (id, name, owner_id, is_demo)
SELECT 'evolving-apes', 'Evolving Apes', a.created_by, true FROM public.agencies a ORDER BY a.created_at LIMIT 1
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.brand_members (workspace_id, user_id, role, display_name)
SELECT w.id, w.owner_id, 'Brand Owner', coalesce((SELECT m.display_name FROM public.agency_members m WHERE m.user_id = w.owner_id ORDER BY m.created_at LIMIT 1), 'Brand Owner')
FROM public.brand_workspaces w ON CONFLICT (workspace_id, user_id) DO NOTHING;

CREATE TABLE public.activity_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id uuid REFERENCES public.agencies(id) ON DELETE CASCADE,
  brand_workspace_id text REFERENCES public.brand_workspaces(id) ON DELETE CASCADE,
  product_scope text NOT NULL,
  actor_id uuid DEFAULT auth.uid(),
  actor_role text NOT NULL DEFAULT '',
  category text NOT NULL,
  event_type text NOT NULL,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  entity_type text NOT NULL DEFAULT '',
  entity_id text NOT NULL DEFAULT '',
  client_id text,
  project_id uuid,
  task_id uuid,
  conversation_id uuid,
  source_module text NOT NULL DEFAULT '',
  path text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'Succeeded',
  correlation_id uuid NOT NULL DEFAULT gen_random_uuid(),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  previous_value jsonb,
  new_value jsonb,
  is_audit boolean NOT NULL DEFAULT false,
  dedupe_key text NOT NULL UNIQUE,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  CHECK (
    (product_scope = 'agency_os' AND agency_id IS NOT NULL AND brand_workspace_id IS NULL)
    OR (product_scope = 'brand_os' AND brand_workspace_id IS NOT NULL AND agency_id IS NULL)
  )
);
GRANT SELECT, INSERT ON public.activity_events TO authenticated;
GRANT ALL ON public.activity_events TO service_role;
ALTER TABLE public.activity_events ENABLE ROW LEVEL SECURITY;

CREATE INDEX activity_events_agency_time ON public.activity_events (agency_id, occurred_at DESC);
CREATE INDEX activity_events_brand_time ON public.activity_events (brand_workspace_id, occurred_at DESC);
CREATE INDEX activity_events_client_time ON public.activity_events (client_id, occurred_at DESC);
CREATE INDEX activity_events_project_time ON public.activity_events (project_id, occurred_at DESC);
CREATE INDEX activity_events_task_time ON public.activity_events (task_id, occurred_at DESC);
CREATE INDEX activity_events_conversation_time ON public.activity_events (conversation_id, occurred_at DESC);
CREATE INDEX activity_events_category_time ON public.activity_events (category, occurred_at DESC);

CREATE OR REPLACE FUNCTION public.activity_event_set_actor_role()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.actor_id IS NULL THEN NEW.actor_id := auth.uid(); END IF;
  IF NEW.product_scope = 'agency_os' THEN
    SELECT r.name INTO NEW.actor_role FROM public.agency_members m JOIN public.agency_roles r ON r.id = m.role_id
      WHERE m.agency_id = NEW.agency_id AND m.user_id = NEW.actor_id;
  ELSE
    SELECT COALESCE(NULLIF(m.role, ''), 'Brand Owner') INTO NEW.actor_role FROM public.brand_members m
      WHERE m.workspace_id = NEW.brand_workspace_id AND m.user_id = NEW.actor_id;
    IF NEW.actor_role IS NULL AND EXISTS (SELECT 1 FROM public.brand_workspaces w WHERE w.id = NEW.brand_workspace_id AND w.owner_id = NEW.actor_id) THEN
      NEW.actor_role := 'Brand Owner';
    END IF;
  END IF;
  NEW.actor_role := COALESCE(NEW.actor_role, '');
  RETURN NEW;
END $$;
CREATE TRIGGER activity_event_set_actor_role BEFORE INSERT ON public.activity_events
  FOR EACH ROW EXECUTE FUNCTION public.activity_event_set_actor_role();

CREATE POLICY "Read permitted activity events" ON public.activity_events FOR SELECT TO authenticated USING (
  (
    product_scope = 'agency_os' AND public.team_is_member(agency_id)
    AND (NOT is_audit OR public.team_has_perm(agency_id, 'team.manage'))
    AND (
      public.team_has_perm(agency_id, 'team.manage') OR actor_id = auth.uid()
      OR (task_id IS NOT NULL AND public.team_can_see_task(task_id))
      OR (project_id IS NOT NULL AND public.team_can_see_project(project_id))
      OR (client_id IS NOT NULL AND public.marketing_can_see_client(agency_id, client_id))
      OR (entity_type = 'team_message' AND EXISTS (
        SELECT 1 FROM public.team_messages tm WHERE tm.id::text = entity_id AND tm.agency_id = activity_events.agency_id
      ))
    )
  ) OR (
    product_scope = 'brand_os' AND public.brand_is_member(brand_workspace_id)
    AND (public.brand_can_manage(brand_workspace_id) OR (actor_id = auth.uid() AND NOT is_audit))
  )
);

CREATE POLICY "Add own supplementary activity" ON public.activity_events FOR INSERT TO authenticated WITH CHECK (
  actor_id = auth.uid() AND NOT is_audit
  AND event_type IN ('page.viewed', 'interaction.clicked', 'report.exported', 'assistant.opened')
  AND (
    (product_scope = 'agency_os' AND public.team_is_member(agency_id))
    OR (product_scope = 'brand_os' AND public.brand_is_member(brand_workspace_id))
  )
);

CREATE OR REPLACE FUNCTION public.activity_write_event(_payload jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.activity_events
  SELECT * FROM jsonb_populate_record(null::public.activity_events, _payload)
  ON CONFLICT (dedupe_key) DO NOTHING;
END $$;
REVOKE EXECUTE ON FUNCTION public.activity_write_event(jsonb) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.log_team_change() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  r record;
  j jsonb;
  lbl text;
  act text;
  detail text := '';
  category text := 'team';
  entity uuid;
  client text;
  project uuid;
  task uuid;
  path text := '';
BEGIN
  IF TG_OP = 'DELETE' THEN r := OLD; act := 'deleted'; ELSIF TG_OP = 'INSERT' THEN r := NEW; act := 'created'; ELSE r := NEW; act := 'changed'; END IF;
  j := to_jsonb(r);
  entity := (j->>'id')::uuid;
  lbl := CASE TG_TABLE_NAME
    WHEN 'team_tasks' THEN 'Task: ' || (j->>'title')
    WHEN 'team_projects' THEN 'Project: ' || (j->>'name')
    WHEN 'agency_members' THEN 'Member: ' || (j->>'display_name')
    WHEN 'agency_roles' THEN 'Role: ' || (j->>'name')
    WHEN 'marketing_insights' THEN 'Marketing insight'
    WHEN 'marketing_report_submissions' THEN 'Marketing report: ' || (j->>'title')
    ELSE TG_TABLE_NAME END;
  IF TG_TABLE_NAME = 'team_tasks' THEN
    task := entity; project := nullif(j->>'project_id', '')::uuid; client := j->>'client_id'; path := '/team-tasks?task=' || entity;
    IF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN detail := 'Status ' || OLD.status || ' → ' || NEW.status; END IF;
  ELSIF TG_TABLE_NAME = 'team_projects' THEN
    project := entity; client := j->>'client_id'; path := '/team-projects';
  ELSIF TG_TABLE_NAME IN ('marketing_insights', 'marketing_report_submissions') THEN
    category := 'marketing'; client := j->>'client_id'; task := nullif(j->>'task_id', '')::uuid;
    path := CASE WHEN TG_TABLE_NAME = 'marketing_insights' THEN '/my-marketing/insights?insight=' || entity ELSE '/my-marketing/reviews?report=' || entity END;
    IF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN detail := 'Status ' || OLD.status || ' → ' || NEW.status; END IF;
  ELSIF TG_TABLE_NAME = 'agency_roles' THEN
    category := 'security'; path := '/team/roles';
  ELSIF TG_TABLE_NAME = 'agency_members' THEN
    path := '/team/members';
  END IF;

  INSERT INTO public.agency_activity_log (agency_id, actor_id, action, target, detail)
  VALUES ((j->>'agency_id')::uuid, auth.uid(), act, lbl, detail);

  PERFORM public.activity_write_event(jsonb_build_object(
    'agency_id', (j->>'agency_id')::uuid,
    'product_scope', 'agency_os',
    'actor_id', auth.uid(),
    'category', category,
    'event_type', TG_TABLE_NAME || '.' || act,
    'title', lbl,
    'description', detail,
    'entity_type', TG_TABLE_NAME,
    'entity_id', entity::text,
    'client_id', client,
    'project_id', project,
    'task_id', task,
    'source_module', TG_TABLE_NAME,
    'path', path,
    'status', 'Succeeded',
    'metadata', jsonb_build_object('operation', TG_OP),
    'is_audit', TG_TABLE_NAME IN ('agency_roles', 'agency_members'),
    'dedupe_key', 'trigger:' || TG_TABLE_NAME || ':' || entity || ':' || TG_OP || ':' || txid_current() || ':' || clock_timestamp()
  ));
  RETURN NULL;
END $$;

INSERT INTO public.activity_events (
  agency_id, product_scope, actor_id, actor_role, category, event_type, title, description,
  entity_type, entity_id, source_module, path, status, metadata, is_audit, dedupe_key, occurred_at
)
SELECT
  l.agency_id, 'agency_os', l.actor_id, coalesce(r.name, ''),
  CASE WHEN l.action IN ('viewed', 'clicked') THEN 'system' ELSE 'team' END,
  'legacy.' || l.action, l.target, l.detail, 'legacy_activity', l.id::text,
  'agency_activity_log', l.path, 'Succeeded', '{}'::jsonb,
  l.action NOT IN ('viewed', 'clicked') AND (l.target LIKE 'Role:%' OR l.target LIKE 'Member:%'),
  'agency_activity:' || l.id, l.created_at
FROM public.agency_activity_log l
LEFT JOIN public.agency_members m ON m.agency_id = l.agency_id AND m.user_id = l.actor_id
LEFT JOIN public.agency_roles r ON r.id = m.role_id
ON CONFLICT (dedupe_key) DO NOTHING;

ALTER PUBLICATION supabase_realtime ADD TABLE public.activity_events;