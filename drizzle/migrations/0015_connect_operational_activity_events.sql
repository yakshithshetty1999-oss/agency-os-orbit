-- Correct the demo Brand owner to the primary (latest) agency owner.
UPDATE public.brand_workspaces w
SET owner_id = primary_owner.user_id, name = 'Evolving Apes'
FROM (SELECT m.user_id FROM public.agency_members m JOIN public.agency_roles r ON r.id = m.role_id WHERE r.name = 'Agency Owner' ORDER BY m.created_at DESC LIMIT 1) primary_owner
WHERE w.id = 'evolving-apes' AND w.is_demo;
INSERT INTO public.brand_members (workspace_id, user_id, role, display_name)
SELECT w.id, w.owner_id, 'Brand Owner', coalesce((SELECT m.display_name FROM public.agency_members m WHERE m.user_id = w.owner_id ORDER BY m.created_at DESC LIMIT 1), 'Brand Owner')
FROM public.brand_workspaces w WHERE w.id = 'evolving-apes'
ON CONFLICT (workspace_id, user_id) DO UPDATE SET role = EXCLUDED.role, display_name = EXCLUDED.display_name;
DELETE FROM public.brand_members m
WHERE m.workspace_id = 'evolving-apes' AND m.user_id <> (SELECT owner_id FROM public.brand_workspaces WHERE id = 'evolving-apes')
  AND NOT EXISTS (SELECT 1 FROM public.activity_events e WHERE e.brand_workspace_id = m.workspace_id AND e.actor_id = m.user_id);

CREATE TABLE public.agency_client_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id uuid NOT NULL REFERENCES public.agencies(id) ON DELETE CASCADE,
  client_id text NOT NULL,
  channel text NOT NULL,
  direction text NOT NULL DEFAULT 'sent',
  sender_name text NOT NULL DEFAULT '',
  body text NOT NULL,
  status text NOT NULL DEFAULT 'Closed',
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.agency_client_messages TO authenticated;
GRANT ALL ON public.agency_client_messages TO service_role;
ALTER TABLE public.agency_client_messages ENABLE ROW LEVEL SECURITY;
CREATE INDEX agency_client_messages_client_time ON public.agency_client_messages (agency_id, client_id, created_at DESC);

CREATE POLICY "Read assigned client messages" ON public.agency_client_messages FOR SELECT TO authenticated USING (
  public.team_is_member(agency_id) AND (public.team_has_perm(agency_id, 'clients.all') OR public.marketing_can_see_client(agency_id, client_id))
);
CREATE POLICY "Create assigned client messages" ON public.agency_client_messages FOR INSERT TO authenticated WITH CHECK (
  created_by = auth.uid() AND public.team_is_member(agency_id)
  AND (public.team_has_perm(agency_id, 'clients.all') OR public.marketing_can_see_client(agency_id, client_id))
);
CREATE POLICY "Update assigned client messages" ON public.agency_client_messages FOR UPDATE TO authenticated USING (
  public.team_is_member(agency_id) AND (public.team_has_perm(agency_id, 'clients.all') OR public.marketing_can_see_client(agency_id, client_id))
) WITH CHECK (
  public.team_is_member(agency_id) AND (public.team_has_perm(agency_id, 'clients.all') OR public.marketing_can_see_client(agency_id, client_id))
);

CREATE TABLE public.agency_meetings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id uuid NOT NULL REFERENCES public.agencies(id) ON DELETE CASCADE,
  client_id text,
  title text NOT NULL,
  kind text NOT NULL DEFAULT 'Internal',
  starts_at timestamptz NOT NULL,
  attendees text[] NOT NULL DEFAULT '{}',
  notes text NOT NULL DEFAULT '',
  follow_ups text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'Scheduled',
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.agency_meetings TO authenticated;
GRANT ALL ON public.agency_meetings TO service_role;
ALTER TABLE public.agency_meetings ENABLE ROW LEVEL SECURITY;
CREATE INDEX agency_meetings_agency_time ON public.agency_meetings (agency_id, starts_at DESC);

CREATE POLICY "Read permitted meetings" ON public.agency_meetings FOR SELECT TO authenticated USING (
  public.team_is_member(agency_id) AND (client_id IS NULL OR public.team_has_perm(agency_id, 'clients.all') OR public.marketing_can_see_client(agency_id, client_id))
);
CREATE POLICY "Create permitted meetings" ON public.agency_meetings FOR INSERT TO authenticated WITH CHECK (
  created_by = auth.uid() AND public.team_is_member(agency_id)
  AND (client_id IS NULL OR public.team_has_perm(agency_id, 'clients.all') OR public.marketing_can_see_client(agency_id, client_id))
);
CREATE POLICY "Update permitted meetings" ON public.agency_meetings FOR UPDATE TO authenticated USING (
  public.team_is_member(agency_id) AND (client_id IS NULL OR public.team_has_perm(agency_id, 'clients.all') OR public.marketing_can_see_client(agency_id, client_id))
) WITH CHECK (
  public.team_is_member(agency_id) AND (client_id IS NULL OR public.team_has_perm(agency_id, 'clients.all') OR public.marketing_can_see_client(agency_id, client_id))
);

ALTER TABLE public.crm_contacts ADD COLUMN agency_id uuid REFERENCES public.agencies(id) ON DELETE SET NULL;
ALTER TABLE public.crm_leads ADD COLUMN agency_id uuid REFERENCES public.agencies(id) ON DELETE SET NULL;
ALTER TABLE public.crm_activities ADD COLUMN agency_id uuid REFERENCES public.agencies(id) ON DELETE SET NULL;
ALTER TABLE public.crm_activities ADD COLUMN assigned_to uuid;
ALTER TABLE public.crm_activities ADD COLUMN status text NOT NULL DEFAULT 'Logged';
ALTER TABLE public.crm_activities ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();

CREATE OR REPLACE FUNCTION public.crm_set_agency_default()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.agency_id IS NULL THEN
    SELECT m.agency_id INTO NEW.agency_id FROM public.agency_members m WHERE m.user_id = auth.uid() ORDER BY m.created_at DESC LIMIT 1;
  END IF;
  IF TG_TABLE_NAME = 'crm_activities' THEN NEW.updated_at := now(); END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER crm_contact_agency_default BEFORE INSERT OR UPDATE ON public.crm_contacts FOR EACH ROW EXECUTE FUNCTION public.crm_set_agency_default();
CREATE TRIGGER crm_lead_agency_default BEFORE INSERT OR UPDATE ON public.crm_leads FOR EACH ROW EXECUTE FUNCTION public.crm_set_agency_default();
CREATE TRIGGER crm_activity_agency_default BEFORE INSERT OR UPDATE ON public.crm_activities FOR EACH ROW EXECUTE FUNCTION public.crm_set_agency_default();

DROP POLICY "Own activities" ON public.crm_activities;
CREATE POLICY "Read own or permitted agency activities" ON public.crm_activities FOR SELECT TO authenticated USING (
  user_id = auth.uid() OR (
    agency_id IS NOT NULL AND public.team_is_member(agency_id)
    AND (assigned_to = auth.uid() OR public.team_has_perm(agency_id, 'team.manage') OR client_id IS NULL OR public.marketing_can_see_client(agency_id, client_id))
  )
);
CREATE POLICY "Create own or permitted agency activities" ON public.crm_activities FOR INSERT TO authenticated WITH CHECK (
  user_id = auth.uid() AND (agency_id IS NULL OR (
    public.team_is_member(agency_id) AND (client_id IS NULL OR public.team_has_perm(agency_id, 'clients.all') OR public.marketing_can_see_client(agency_id, client_id))
  ))
);
CREATE POLICY "Update own or permitted agency activities" ON public.crm_activities FOR UPDATE TO authenticated USING (
  user_id = auth.uid() OR (agency_id IS NOT NULL AND public.team_is_member(agency_id) AND (assigned_to = auth.uid() OR public.team_has_perm(agency_id, 'team.manage')))
) WITH CHECK (
  agency_id IS NULL OR public.team_is_member(agency_id)
);
CREATE POLICY "Delete own activities" ON public.crm_activities FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.activity_log_team_message()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE t record;
BEGIN
  SELECT client_id INTO t FROM public.team_tasks WHERE id = NEW.task_id;
  PERFORM public.activity_write_event(jsonb_build_object(
    'agency_id', NEW.agency_id, 'product_scope', 'agency_os', 'actor_id', NEW.author_id,
    'category', 'messages', 'event_type', 'team_message.created',
    'title', CASE WHEN NEW.kind = 'announcement' THEN 'Team announcement: ' || COALESCE(NEW.title, 'Untitled') ELSE 'Team ' || NEW.kind END,
    'description', CASE WHEN array_length(NEW.mentions, 1) > 0 THEN 'Message with mentions posted' ELSE 'Message posted' END,
    'entity_type', 'team_message', 'entity_id', NEW.id::text,
    'client_id', t.client_id, 'project_id', NEW.project_id, 'task_id', NEW.task_id,
    'source_module', 'team_messages',
    'path', CASE WHEN NEW.task_id IS NOT NULL THEN '/team-tasks?task=' || NEW.task_id WHEN NEW.project_id IS NOT NULL THEN '/team-projects' ELSE '/workspace' END,
    'status', 'Succeeded',
    'metadata', jsonb_build_object('kind', NEW.kind, 'title', NEW.title, 'mentions', COALESCE(array_length(NEW.mentions, 1), 0)),
    'dedupe_key', 'team_message:' || NEW.id || ':created', 'occurred_at', NEW.created_at
  ));
  RETURN NEW;
END $$;
CREATE TRIGGER activity_log_team_message AFTER INSERT ON public.team_messages FOR EACH ROW EXECUTE FUNCTION public.activity_log_team_message();

CREATE OR REPLACE FUNCTION public.activity_log_task_history()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE t record;
BEGIN
  IF NEW.action IN ('comment', 'discussion', 'message') THEN RETURN NEW; END IF;
  SELECT title, client_id, project_id INTO t FROM public.team_tasks WHERE id = NEW.task_id;
  PERFORM public.activity_write_event(jsonb_build_object(
    'agency_id', NEW.agency_id, 'product_scope', 'agency_os', 'actor_id', NEW.actor_id,
    'category', CASE WHEN NEW.action IN ('review', 'shared') THEN 'documents' ELSE 'team' END,
    'event_type', 'task.' || NEW.action, 'title', 'Task ' || NEW.action || ': ' || COALESCE(t.title, 'Linked task'),
    'description', NEW.detail, 'entity_type', 'team_task_activity', 'entity_id', NEW.id::text,
    'client_id', t.client_id, 'project_id', t.project_id, 'task_id', NEW.task_id,
    'source_module', 'team_task_activity', 'path', '/team-tasks?task=' || NEW.task_id,
    'status', 'Succeeded', 'dedupe_key', 'team_task_activity:' || NEW.id, 'occurred_at', NEW.created_at
  ));
  RETURN NEW;
END $$;
CREATE TRIGGER activity_log_task_history AFTER INSERT ON public.team_task_activity FOR EACH ROW EXECUTE FUNCTION public.activity_log_task_history();

CREATE OR REPLACE FUNCTION public.activity_log_client_message()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER agency_client_message_updated BEFORE UPDATE ON public.agency_client_messages FOR EACH ROW EXECUTE FUNCTION public.activity_log_client_message();

CREATE OR REPLACE FUNCTION public.activity_client_message_event()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.activity_write_event(jsonb_build_object(
    'agency_id', NEW.agency_id, 'product_scope', 'agency_os', 'actor_id', COALESCE(NEW.created_by, auth.uid()),
    'category', 'messages', 'event_type', CASE WHEN TG_OP = 'INSERT' THEN 'client_message.created' ELSE 'client_message.status_changed' END,
    'title', NEW.channel || ' message ' || CASE WHEN TG_OP = 'INSERT' THEN 'logged' ELSE 'updated' END,
    'description', 'Message ' || NEW.status || ' · open the original communication thread',
    'entity_type', 'agency_client_message', 'entity_id', NEW.id::text, 'client_id', NEW.client_id,
    'source_module', 'communication', 'path', '/communication?client=' || NEW.client_id || '&message=' || NEW.id,
    'status', NEW.status,
    'metadata', jsonb_build_object('channel', NEW.channel, 'direction', NEW.direction, 'sender_name', NEW.sender_name),
    'previous_value', CASE WHEN TG_OP = 'UPDATE' THEN jsonb_build_object('status', OLD.status) END,
    'new_value', jsonb_build_object('status', NEW.status),
    'dedupe_key', 'client_message:' || NEW.id || ':' || TG_OP || ':' || txid_current() || ':' || clock_timestamp(),
    'occurred_at', CASE WHEN TG_OP = 'INSERT' THEN NEW.created_at ELSE now() END
  ));
  RETURN NEW;
END $$;
CREATE TRIGGER activity_client_message_event AFTER INSERT OR UPDATE ON public.agency_client_messages FOR EACH ROW EXECUTE FUNCTION public.activity_client_message_event();

CREATE OR REPLACE FUNCTION public.activity_meeting_event()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE event_name text;
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER agency_meeting_updated BEFORE UPDATE ON public.agency_meetings FOR EACH ROW EXECUTE FUNCTION public.activity_meeting_event();

CREATE OR REPLACE FUNCTION public.activity_meeting_history()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE event_name text;
BEGIN
  event_name := CASE
    WHEN TG_OP = 'INSERT' THEN 'meeting.created'
    WHEN NEW.status IS DISTINCT FROM OLD.status AND NEW.status = 'Completed' THEN 'meeting.completed'
    WHEN NEW.status IS DISTINCT FROM OLD.status AND NEW.status = 'Cancelled' THEN 'meeting.cancelled'
    WHEN NEW.starts_at IS DISTINCT FROM OLD.starts_at THEN 'meeting.rescheduled'
    ELSE 'meeting.updated' END;
  PERFORM public.activity_write_event(jsonb_build_object(
    'agency_id', NEW.agency_id, 'product_scope', 'agency_os', 'actor_id', COALESCE(NEW.created_by, auth.uid()),
    'category', 'meetings', 'event_type', event_name, 'title', 'Meeting: ' || NEW.title,
    'description', replace(event_name, '.', ' '), 'entity_type', 'agency_meeting', 'entity_id', NEW.id::text,
    'client_id', NEW.client_id, 'source_module', 'meetings', 'path', '/meetings?meeting=' || NEW.id,
    'status', NEW.status,
    'metadata', jsonb_build_object('starts_at', NEW.starts_at, 'attendees', to_jsonb(NEW.attendees), 'follow_up_count', COALESCE(array_length(NEW.follow_ups, 1), 0)),
    'previous_value', CASE WHEN TG_OP = 'UPDATE' THEN jsonb_build_object('starts_at', OLD.starts_at, 'status', OLD.status) END,
    'new_value', jsonb_build_object('starts_at', NEW.starts_at, 'status', NEW.status),
    'dedupe_key', 'meeting:' || NEW.id || ':' || event_name || ':' || txid_current() || ':' || clock_timestamp(),
    'occurred_at', CASE WHEN TG_OP = 'INSERT' THEN NEW.created_at ELSE now() END
  ));
  RETURN NEW;
END $$;
CREATE TRIGGER activity_meeting_history AFTER INSERT OR UPDATE ON public.agency_meetings FOR EACH ROW EXECUTE FUNCTION public.activity_meeting_history();

CREATE OR REPLACE FUNCTION public.activity_crm_history()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE j jsonb; agency uuid; category text; event_name text; title text; entity uuid; client text; occurred timestamptz;
BEGIN
  IF TG_OP = 'DELETE' THEN j := to_jsonb(OLD); ELSE j := to_jsonb(NEW); END IF;
  agency := nullif(j->>'agency_id', '')::uuid;
  IF agency IS NULL THEN RETURN COALESCE(NEW, OLD); END IF;
  entity := (j->>'id')::uuid; client := j->>'client_id';
  category := CASE WHEN TG_TABLE_NAME = 'crm_activities' AND COALESCE(j->>'kind', '') ILIKE '%follow%' THEN 'follow_ups' ELSE 'crm' END;
  event_name := lower(TG_OP) || '_' || TG_TABLE_NAME;
  title := CASE TG_TABLE_NAME WHEN 'crm_contacts' THEN 'CRM contact' WHEN 'crm_leads' THEN 'CRM lead' ELSE 'CRM ' || COALESCE(j->>'kind', 'activity') END || ' ' || lower(TG_OP);
  occurred := COALESCE(nullif(j->>'updated_at', '')::timestamptz, nullif(j->>'created_at', '')::timestamptz, now());
  PERFORM public.activity_write_event(jsonb_build_object(
    'agency_id', agency, 'product_scope', 'agency_os', 'actor_id', auth.uid(),
    'category', category, 'event_type', event_name, 'title', title,
    'description', COALESCE(j->>'summary', 'Open the original CRM record'),
    'entity_type', TG_TABLE_NAME, 'entity_id', entity::text, 'client_id', client,
    'source_module', 'crm', 'path', CASE WHEN TG_TABLE_NAME = 'crm_activities' THEN '/activities' WHEN TG_TABLE_NAME = 'crm_leads' THEN '/leads' ELSE '/contacts' END,
    'status', COALESCE(j->>'status', 'Succeeded'), 'metadata', jsonb_build_object('kind', j->>'kind'),
    'previous_value', CASE WHEN TG_OP = 'UPDATE' THEN jsonb_build_object('status', OLD.status) END,
    'new_value', CASE WHEN TG_TABLE_NAME = 'crm_activities' THEN jsonb_build_object('status', NEW.status) END,
    'dedupe_key', 'crm:' || TG_TABLE_NAME || ':' || entity || ':' || TG_OP || ':' || txid_current() || ':' || clock_timestamp(),
    'occurred_at', occurred
  ));
  RETURN COALESCE(NEW, OLD);
END $$;
CREATE TRIGGER activity_crm_contact_history AFTER INSERT OR UPDATE OR DELETE ON public.crm_contacts FOR EACH ROW EXECUTE FUNCTION public.activity_crm_history();
CREATE TRIGGER activity_crm_lead_history AFTER INSERT OR UPDATE OR DELETE ON public.crm_leads FOR EACH ROW EXECUTE FUNCTION public.activity_crm_history();
CREATE TRIGGER activity_crm_activity_history AFTER INSERT OR UPDATE OR DELETE ON public.crm_activities FOR EACH ROW EXECUTE FUNCTION public.activity_crm_history();

-- Detailed task history is the single central source for task events.
CREATE OR REPLACE FUNCTION public.log_team_change() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record; j jsonb; lbl text; act text; detail text := ''; category text := 'team'; entity uuid; client text; project uuid; task uuid; path text := '';
BEGIN
  IF TG_OP = 'DELETE' THEN r := OLD; act := 'deleted'; ELSIF TG_OP = 'INSERT' THEN r := NEW; act := 'created'; ELSE r := NEW; act := 'changed'; END IF;
  j := to_jsonb(r); entity := (j->>'id')::uuid;
  lbl := CASE TG_TABLE_NAME WHEN 'team_tasks' THEN 'Task: ' || (j->>'title') WHEN 'team_projects' THEN 'Project: ' || (j->>'name') WHEN 'agency_members' THEN 'Member: ' || (j->>'display_name') WHEN 'agency_roles' THEN 'Role: ' || (j->>'name') WHEN 'marketing_insights' THEN 'Marketing insight' WHEN 'marketing_report_submissions' THEN 'Marketing report: ' || (j->>'title') ELSE TG_TABLE_NAME END;
  IF TG_TABLE_NAME = 'team_tasks' THEN
    task := entity; project := nullif(j->>'project_id', '')::uuid; client := j->>'client_id'; path := '/team-tasks?task=' || entity;
    IF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN detail := 'Status ' || OLD.status || ' → ' || NEW.status; END IF;
  ELSIF TG_TABLE_NAME = 'team_projects' THEN project := entity; client := j->>'client_id'; path := '/team-projects';
  ELSIF TG_TABLE_NAME IN ('marketing_insights', 'marketing_report_submissions') THEN
    category := 'marketing'; client := j->>'client_id'; task := nullif(j->>'task_id', '')::uuid;
    path := CASE WHEN TG_TABLE_NAME = 'marketing_insights' THEN '/my-marketing/insights?insight=' || entity ELSE '/my-marketing/reviews?report=' || entity END;
    IF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN detail := 'Status ' || OLD.status || ' → ' || NEW.status; END IF;
  ELSIF TG_TABLE_NAME = 'agency_roles' THEN category := 'security'; path := '/team/roles';
  ELSIF TG_TABLE_NAME = 'agency_members' THEN path := '/team/members'; END IF;
  INSERT INTO public.agency_activity_log (agency_id, actor_id, action, target, detail) VALUES ((j->>'agency_id')::uuid, auth.uid(), act, lbl, detail);
  IF TG_TABLE_NAME <> 'team_tasks' THEN
    PERFORM public.activity_write_event(jsonb_build_object(
      'agency_id', (j->>'agency_id')::uuid, 'product_scope', 'agency_os', 'actor_id', auth.uid(),
      'category', category, 'event_type', TG_TABLE_NAME || '.' || act, 'title', lbl, 'description', detail,
      'entity_type', TG_TABLE_NAME, 'entity_id', entity::text, 'client_id', client, 'project_id', project, 'task_id', task,
      'source_module', TG_TABLE_NAME, 'path', path, 'status', 'Succeeded', 'metadata', jsonb_build_object('operation', TG_OP),
      'is_audit', TG_TABLE_NAME IN ('agency_roles', 'agency_members'),
      'dedupe_key', 'trigger:' || TG_TABLE_NAME || ':' || entity || ':' || TG_OP || ':' || txid_current() || ':' || clock_timestamp()
    ));
  END IF;
  RETURN NULL;
END $$;

-- Backfill real backend records, excluding seeded demo messages and anonymous seed history.
INSERT INTO public.activity_events (agency_id, product_scope, actor_id, actor_role, category, event_type, title, description, entity_type, entity_id, client_id, project_id, task_id, source_module, path, status, metadata, dedupe_key, occurred_at)
SELECT NEWEVENT.agency_id, 'agency_os', NEWEVENT.actor_id, coalesce(r.name, ''), NEWEVENT.category, NEWEVENT.event_type, NEWEVENT.title, NEWEVENT.description, NEWEVENT.entity_type, NEWEVENT.entity_id, NEWEVENT.client_id, NEWEVENT.project_id, NEWEVENT.task_id, NEWEVENT.source_module, NEWEVENT.path, 'Succeeded', NEWEVENT.metadata, NEWEVENT.dedupe_key, NEWEVENT.occurred_at
FROM (
  SELECT tm.agency_id, tm.author_id AS actor_id, 'messages' AS category, 'team_message.created' AS event_type,
    CASE WHEN tm.kind = 'announcement' THEN 'Team announcement: ' || COALESCE(tm.title, 'Untitled') ELSE 'Team ' || tm.kind END AS title,
    'Message posted' AS description, 'team_message' AS entity_type, tm.id::text AS entity_id,
    t.client_id, tm.project_id, tm.task_id, 'team_messages' AS source_module,
    CASE WHEN tm.task_id IS NOT NULL THEN '/team-tasks?task=' || tm.task_id WHEN tm.project_id IS NOT NULL THEN '/team-projects' ELSE '/workspace' END AS path,
    jsonb_build_object('kind', tm.kind, 'title', tm.title) AS metadata,
    'team_message:' || tm.id || ':created' AS dedupe_key, tm.created_at AS occurred_at
  FROM public.team_messages tm LEFT JOIN public.team_tasks t ON t.id = tm.task_id
  WHERE COALESCE(tm.title, '') NOT LIKE 'Demo ·%' AND COALESCE(tm.body, '') NOT LIKE 'Sample %'
) NEWEVENT
LEFT JOIN public.agency_members m ON m.agency_id = NEWEVENT.agency_id AND m.user_id = NEWEVENT.actor_id
LEFT JOIN public.agency_roles r ON r.id = m.role_id
ON CONFLICT (dedupe_key) DO NOTHING;

INSERT INTO public.activity_events (agency_id, product_scope, actor_id, actor_role, category, event_type, title, description, entity_type, entity_id, client_id, project_id, task_id, source_module, path, status, dedupe_key, occurred_at)
SELECT ta.agency_id, 'agency_os', ta.actor_id, coalesce(r.name, ''),
  CASE WHEN ta.action IN ('review', 'shared') THEN 'documents' ELSE 'team' END,
  'task.' || ta.action, 'Task ' || ta.action || ': ' || COALESCE(t.title, 'Linked task'), ta.detail,
  'team_task_activity', ta.id::text, t.client_id, t.project_id, ta.task_id, 'team_task_activity', '/team-tasks?task=' || ta.task_id,
  'Succeeded', 'team_task_activity:' || ta.id, ta.created_at
FROM public.team_task_activity ta
JOIN public.team_tasks t ON t.id = ta.task_id
LEFT JOIN public.agency_members m ON m.agency_id = ta.agency_id AND m.user_id = ta.actor_id
LEFT JOIN public.agency_roles r ON r.id = m.role_id
WHERE ta.actor_id IS NOT NULL AND ta.action NOT IN ('comment', 'discussion', 'message') AND t.title NOT LIKE 'Demo ·%'
ON CONFLICT (dedupe_key) DO NOTHING;