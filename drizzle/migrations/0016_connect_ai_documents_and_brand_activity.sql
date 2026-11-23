CREATE TABLE public.brand_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id text NOT NULL REFERENCES public.brand_workspaces(id) ON DELETE CASCADE,
  agency_id text NOT NULL,
  author_name text NOT NULL DEFAULT '',
  body text NOT NULL,
  attachments text[] NOT NULL DEFAULT '{}',
  read boolean NOT NULL DEFAULT false,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.brand_messages TO authenticated;
GRANT ALL ON public.brand_messages TO service_role;
ALTER TABLE public.brand_messages ENABLE ROW LEVEL SECURITY;
CREATE INDEX brand_messages_workspace_agency_time ON public.brand_messages (workspace_id, agency_id, created_at);
CREATE POLICY "Brand members read messages" ON public.brand_messages FOR SELECT TO authenticated USING (public.brand_is_member(workspace_id));
CREATE POLICY "Brand members post messages" ON public.brand_messages FOR INSERT TO authenticated WITH CHECK (created_by = auth.uid() AND public.brand_is_member(workspace_id));
CREATE POLICY "Brand members update read state" ON public.brand_messages FOR UPDATE TO authenticated USING (public.brand_is_member(workspace_id)) WITH CHECK (public.brand_is_member(workspace_id));

CREATE TABLE public.brand_meetings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id text NOT NULL REFERENCES public.brand_workspaces(id) ON DELETE CASCADE,
  agency_id text NOT NULL,
  title text NOT NULL,
  starts_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'Scheduled',
  description text NOT NULL DEFAULT '',
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.brand_meetings TO authenticated;
GRANT ALL ON public.brand_meetings TO service_role;
ALTER TABLE public.brand_meetings ENABLE ROW LEVEL SECURITY;
CREATE INDEX brand_meetings_workspace_time ON public.brand_meetings (workspace_id, starts_at DESC);
CREATE POLICY "Brand members read meetings" ON public.brand_meetings FOR SELECT TO authenticated USING (public.brand_is_member(workspace_id));
CREATE POLICY "Brand members create meetings" ON public.brand_meetings FOR INSERT TO authenticated WITH CHECK (created_by = auth.uid() AND public.brand_is_member(workspace_id));
CREATE POLICY "Brand members update meetings" ON public.brand_meetings FOR UPDATE TO authenticated USING (public.brand_is_member(workspace_id)) WITH CHECK (public.brand_is_member(workspace_id));

CREATE OR REPLACE FUNCTION public.activity_brand_message_event()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.activity_write_event(jsonb_build_object(
    'brand_workspace_id', NEW.workspace_id, 'product_scope', 'brand_os', 'actor_id', NEW.created_by,
    'category', 'messages', 'event_type', 'brand_message.created', 'title', 'Agency message sent',
    'description', 'Open the original agency conversation', 'entity_type', 'brand_message', 'entity_id', NEW.id::text,
    'source_module', 'brand_messages', 'path', '/brand/communication/messages?agency=' || NEW.agency_id,
    'status', 'Succeeded', 'metadata', jsonb_build_object('agency_id', NEW.agency_id, 'attachment_count', COALESCE(array_length(NEW.attachments, 1), 0)),
    'dedupe_key', 'brand_message:' || NEW.id || ':created', 'occurred_at', NEW.created_at
  ));
  RETURN NEW;
END $$;
CREATE TRIGGER activity_brand_message_event AFTER INSERT ON public.brand_messages FOR EACH ROW EXECUTE FUNCTION public.activity_brand_message_event();

CREATE OR REPLACE FUNCTION public.activity_brand_meeting_event()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE event_name text;
BEGIN
  event_name := CASE WHEN TG_OP = 'INSERT' THEN 'meeting.created'
    WHEN NEW.status IS DISTINCT FROM OLD.status AND NEW.status = 'Completed' THEN 'meeting.completed'
    WHEN NEW.status IS DISTINCT FROM OLD.status AND NEW.status = 'Cancelled' THEN 'meeting.cancelled'
    WHEN NEW.starts_at IS DISTINCT FROM OLD.starts_at THEN 'meeting.rescheduled' ELSE 'meeting.updated' END;
  PERFORM public.activity_write_event(jsonb_build_object(
    'brand_workspace_id', NEW.workspace_id, 'product_scope', 'brand_os', 'actor_id', NEW.created_by,
    'category', 'meetings', 'event_type', event_name, 'title', 'Meeting: ' || NEW.title,
    'description', replace(event_name, '.', ' '), 'entity_type', 'brand_meeting', 'entity_id', NEW.id::text,
    'source_module', 'brand_meetings', 'path', '/brand/meetings?meeting=' || NEW.id,
    'status', NEW.status, 'metadata', jsonb_build_object('agency_id', NEW.agency_id, 'starts_at', NEW.starts_at),
    'previous_value', CASE WHEN TG_OP = 'UPDATE' THEN jsonb_build_object('starts_at', OLD.starts_at, 'status', OLD.status) END,
    'new_value', jsonb_build_object('starts_at', NEW.starts_at, 'status', NEW.status),
    'dedupe_key', 'brand_meeting:' || NEW.id || ':' || event_name || ':' || txid_current() || ':' || clock_timestamp(),
    'occurred_at', CASE WHEN TG_OP = 'INSERT' THEN NEW.created_at ELSE now() END
  ));
  RETURN NEW;
END $$;
CREATE TRIGGER activity_brand_meeting_event AFTER INSERT OR UPDATE ON public.brand_meetings FOR EACH ROW EXECUTE FUNCTION public.activity_brand_meeting_event();

CREATE OR REPLACE FUNCTION public.activity_assistant_message_event()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE t record; agency uuid; brand text;
BEGIN
  SELECT user_id, workspace_id INTO t FROM public.assistant_threads WHERE id = NEW.thread_id;
  IF t.workspace_id = 'agency-os' THEN
    SELECT m.agency_id INTO agency FROM public.agency_members m WHERE m.user_id = t.user_id ORDER BY m.created_at DESC LIMIT 1;
  ELSIF EXISTS (SELECT 1 FROM public.brand_workspaces w WHERE w.id = t.workspace_id) THEN
    brand := t.workspace_id;
  END IF;
  IF agency IS NULL AND brand IS NULL THEN RETURN NEW; END IF;
  PERFORM public.activity_write_event(jsonb_build_object(
    'agency_id', agency, 'brand_workspace_id', brand, 'product_scope', CASE WHEN agency IS NOT NULL THEN 'agency_os' ELSE 'brand_os' END,
    'actor_id', NEW.user_id, 'category', 'ai',
    'event_type', CASE WHEN NEW.role = 'user' THEN 'ai.prompt_submitted' ELSE 'ai.response_generated' END,
    'title', CASE WHEN NEW.role = 'user' THEN 'AI prompt submitted' ELSE 'AI response generated' END,
    'description', 'Open the original AI conversation', 'entity_type', 'assistant_message', 'entity_id', NEW.id::text,
    'conversation_id', NEW.thread_id, 'source_module', 'assistant',
    'path', CASE WHEN agency IS NOT NULL THEN '/ai?t=' || NEW.thread_id ELSE '/brand/ai-assistant?chat=' || NEW.thread_id END,
    'status', 'Succeeded', 'metadata', jsonb_build_object('message_role', NEW.role),
    'dedupe_key', 'assistant_message:' || NEW.id || ':' || NEW.role, 'occurred_at', NEW.created_at
  ));
  RETURN NEW;
END $$;
CREATE TRIGGER activity_assistant_message_event AFTER INSERT ON public.assistant_messages FOR EACH ROW EXECUTE FUNCTION public.activity_assistant_message_event();

CREATE OR REPLACE FUNCTION public.activity_assistant_thread_event()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE agency uuid; brand text; event_name text;
BEGIN
  IF NEW.workspace_id = 'agency-os' THEN
    SELECT m.agency_id INTO agency FROM public.agency_members m WHERE m.user_id = NEW.user_id ORDER BY m.created_at DESC LIMIT 1;
  ELSIF EXISTS (SELECT 1 FROM public.brand_workspaces w WHERE w.id = NEW.workspace_id) THEN brand := NEW.workspace_id; END IF;
  IF agency IS NULL AND brand IS NULL THEN RETURN NEW; END IF;
  event_name := CASE WHEN TG_OP = 'INSERT' THEN 'ai.conversation_created' ELSE 'ai.conversation_renamed' END;
  PERFORM public.activity_write_event(jsonb_build_object(
    'agency_id', agency, 'brand_workspace_id', brand, 'product_scope', CASE WHEN agency IS NOT NULL THEN 'agency_os' ELSE 'brand_os' END,
    'actor_id', NEW.user_id, 'category', 'ai', 'event_type', event_name,
    'title', CASE WHEN TG_OP = 'INSERT' THEN 'AI conversation created' ELSE 'AI conversation renamed' END,
    'description', NEW.title, 'entity_type', 'assistant_thread', 'entity_id', NEW.id::text,
    'conversation_id', NEW.id, 'source_module', 'assistant',
    'path', CASE WHEN agency IS NOT NULL THEN '/ai?t=' || NEW.id ELSE '/brand/ai-assistant?chat=' || NEW.id END,
    'status', 'Succeeded', 'previous_value', CASE WHEN TG_OP = 'UPDATE' THEN jsonb_build_object('title', OLD.title) END,
    'new_value', jsonb_build_object('title', NEW.title),
    'dedupe_key', 'assistant_thread:' || NEW.id || ':' || event_name || ':' || txid_current() || ':' || clock_timestamp(),
    'occurred_at', CASE WHEN TG_OP = 'INSERT' THEN NEW.created_at ELSE now() END
  ));
  RETURN NEW;
END $$;
CREATE TRIGGER activity_assistant_thread_event AFTER INSERT OR UPDATE OF title ON public.assistant_threads FOR EACH ROW EXECUTE FUNCTION public.activity_assistant_thread_event();

CREATE OR REPLACE FUNCTION public.activity_document_event()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE agency uuid; brand text; event_name text;
BEGIN
  IF NEW.workspace_id = 'agency-os' THEN
    SELECT m.agency_id INTO agency FROM public.agency_members m WHERE m.user_id = NEW.user_id ORDER BY m.created_at DESC LIMIT 1;
  ELSIF EXISTS (SELECT 1 FROM public.brand_workspaces w WHERE w.id = NEW.workspace_id) THEN brand := NEW.workspace_id; END IF;
  IF agency IS NULL AND brand IS NULL THEN RETURN NEW; END IF;
  event_name := CASE WHEN TG_OP = 'INSERT' THEN 'document.uploaded' WHEN NEW.status = 'indexed' AND OLD.status IS DISTINCT FROM NEW.status THEN 'document.indexed' WHEN NEW.status = 'error' AND OLD.status IS DISTINCT FROM NEW.status THEN 'document.failed' ELSE 'document.updated' END;
  PERFORM public.activity_write_event(jsonb_build_object(
    'agency_id', agency, 'brand_workspace_id', brand, 'product_scope', CASE WHEN agency IS NOT NULL THEN 'agency_os' ELSE 'brand_os' END,
    'actor_id', NEW.user_id, 'category', 'documents', 'event_type', event_name, 'title', 'Document: ' || NEW.file_name,
    'description', replace(event_name, '.', ' '), 'entity_type', 'kb_document', 'entity_id', NEW.id::text,
    'source_module', 'knowledge', 'path', CASE WHEN agency IS NOT NULL THEN '/knowledge' ELSE '/brand/knowledge' END,
    'status', NEW.status, 'metadata', jsonb_build_object('format', NEW.format, 'category', NEW.category, 'version', NEW.version),
    'dedupe_key', 'document:' || NEW.id || ':' || event_name || ':' || txid_current() || ':' || clock_timestamp(),
    'occurred_at', CASE WHEN TG_OP = 'INSERT' THEN NEW.created_at ELSE now() END
  ));
  RETURN NEW;
END $$;
CREATE TRIGGER activity_document_event AFTER INSERT OR UPDATE ON public.kb_documents FOR EACH ROW EXECUTE FUNCTION public.activity_document_event();

CREATE OR REPLACE FUNCTION public.activity_import_event()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE agency uuid; event_name text;
BEGIN
  SELECT m.agency_id INTO agency FROM public.agency_members m WHERE m.user_id = NEW.user_id ORDER BY m.created_at DESC LIMIT 1;
  IF agency IS NULL THEN RETURN NEW; END IF;
  event_name := CASE WHEN TG_OP = 'INSERT' THEN 'import.started' WHEN NEW.status = 'Completed' AND OLD.status IS DISTINCT FROM NEW.status THEN 'import.completed' WHEN NEW.status = 'Failed' AND OLD.status IS DISTINCT FROM NEW.status THEN 'import.failed' ELSE 'import.updated' END;
  PERFORM public.activity_write_event(jsonb_build_object(
    'agency_id', agency, 'product_scope', 'agency_os', 'actor_id', NEW.user_id, 'category', 'automation',
    'event_type', event_name, 'title', 'CRM import: ' || NEW.name, 'description', replace(event_name, '.', ' '),
    'entity_type', 'import_session', 'entity_id', NEW.id::text, 'source_module', 'imports', 'path', '/import?session=' || NEW.id,
    'status', NEW.status, 'metadata', jsonb_build_object('created_count', NEW.created_count, 'updated_count', NEW.updated_count, 'skipped_count', NEW.skipped_count, 'error_count', NEW.error_count),
    'dedupe_key', 'import:' || NEW.id || ':' || event_name || ':' || txid_current() || ':' || clock_timestamp(),
    'occurred_at', CASE WHEN TG_OP = 'INSERT' THEN NEW.created_at ELSE now() END
  ));
  RETURN NEW;
END $$;
CREATE TRIGGER activity_import_event AFTER INSERT OR UPDATE ON public.import_sessions FOR EACH ROW EXECUTE FUNCTION public.activity_import_event();

-- Backfill existing real AI messages as references only; no prompt or response bodies are copied.
INSERT INTO public.activity_events (agency_id, brand_workspace_id, product_scope, actor_id, actor_role, category, event_type, title, description, entity_type, entity_id, conversation_id, source_module, path, status, metadata, dedupe_key, occurred_at)
SELECT x.agency_id, x.brand_workspace_id, x.product_scope, am.user_id, coalesce(ar.name, br.role, ''), 'ai',
  CASE WHEN am.role = 'user' THEN 'ai.prompt_submitted' ELSE 'ai.response_generated' END,
  CASE WHEN am.role = 'user' THEN 'AI prompt submitted' ELSE 'AI response generated' END,
  'Open the original AI conversation', 'assistant_message', am.id::text, am.thread_id, 'assistant',
  CASE WHEN x.agency_id IS NOT NULL THEN '/ai?t=' || am.thread_id ELSE '/brand/ai-assistant?chat=' || am.thread_id END,
  'Succeeded', jsonb_build_object('message_role', am.role), 'assistant_message:' || am.id || ':' || am.role, am.created_at
FROM public.assistant_messages am
JOIN public.assistant_threads at ON at.id = am.thread_id
CROSS JOIN LATERAL (
  SELECT (CASE WHEN at.workspace_id = 'agency-os' THEN (SELECT m.agency_id FROM public.agency_members m WHERE m.user_id = at.user_id ORDER BY m.created_at DESC LIMIT 1) END) AS agency_id,
    (CASE WHEN at.workspace_id <> 'agency-os' AND EXISTS (SELECT 1 FROM public.brand_workspaces w WHERE w.id = at.workspace_id) THEN at.workspace_id END) AS brand_workspace_id,
    (CASE WHEN at.workspace_id = 'agency-os' THEN 'agency_os' ELSE 'brand_os' END) AS product_scope
) x
LEFT JOIN public.agency_members amem ON amem.agency_id = x.agency_id AND amem.user_id = am.user_id
LEFT JOIN public.agency_roles ar ON ar.id = amem.role_id
LEFT JOIN public.brand_members br ON br.workspace_id = x.brand_workspace_id AND br.user_id = am.user_id
WHERE x.agency_id IS NOT NULL OR x.brand_workspace_id IS NOT NULL
ON CONFLICT (dedupe_key) DO NOTHING;