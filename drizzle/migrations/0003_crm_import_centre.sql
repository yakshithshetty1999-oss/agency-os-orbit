CREATE TABLE public.import_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  workspace_id text NOT NULL DEFAULT 'agency-os',
  name text NOT NULL DEFAULT 'Import',
  uploaded_by text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'processing',
  created_count int NOT NULL DEFAULT 0,
  updated_count int NOT NULL DEFAULT 0,
  skipped_count int NOT NULL DEFAULT 0,
  error_count int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);
CREATE TABLE public.import_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.import_sessions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  workspace_id text NOT NULL DEFAULT 'agency-os',
  file_name text NOT NULL,
  format text NOT NULL,
  size_bytes bigint NOT NULL DEFAULT 0,
  storage_path text,
  status text NOT NULL DEFAULT 'uploading',
  extraction_status text NOT NULL DEFAULT 'pending',
  classification text,
  confidence numeric,
  reporting_period text,
  client_id text,
  summary text,
  extraction jsonb NOT NULL DEFAULT '{}'::jsonb,
  mapping jsonb NOT NULL DEFAULT '{}'::jsonb,
  error text,
  records_found int NOT NULL DEFAULT 0,
  created_count int NOT NULL DEFAULT 0,
  updated_count int NOT NULL DEFAULT 0,
  skipped_count int NOT NULL DEFAULT 0,
  error_count int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  imported_at timestamptz
);
CREATE TABLE public.import_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  file_id uuid NOT NULL REFERENCES public.import_files(id) ON DELETE CASCADE,
  session_id uuid NOT NULL,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  entity text NOT NULL,
  row_key text NOT NULL,
  target_id text,
  action text NOT NULL,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  previous jsonb,
  message text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.crm_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  workspace_id text NOT NULL DEFAULT 'agency-os',
  name text NOT NULL,
  email text, phone text, role text, company text, client_id text, notes text,
  source_file_id uuid, source_session_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.crm_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  workspace_id text NOT NULL DEFAULT 'agency-os',
  name text NOT NULL,
  company text, email text, phone text, website text, source text,
  status text NOT NULL DEFAULT 'New',
  follow_up date, notes text,
  source_file_id uuid, source_session_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.crm_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  workspace_id text NOT NULL DEFAULT 'agency-os',
  client_id text, company text,
  kind text NOT NULL DEFAULT 'Note',
  summary text NOT NULL,
  occurred_on date,
  source_file_id uuid, source_session_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.import_sessions, public.import_files, public.import_records, public.crm_contacts, public.crm_leads, public.crm_activities TO authenticated;
GRANT ALL ON public.import_sessions, public.import_files, public.import_records, public.crm_contacts, public.crm_leads, public.crm_activities TO service_role;
ALTER TABLE public.import_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.import_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.import_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crm_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crm_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crm_activities ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own import sessions" ON public.import_sessions FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Own import files" ON public.import_files FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.import_sessions s WHERE s.id = session_id AND s.user_id = auth.uid()));
CREATE POLICY "Own import records" ON public.import_records FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.import_files f WHERE f.id = file_id AND f.user_id = auth.uid()));
CREATE POLICY "Own contacts" ON public.crm_contacts FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Own leads" ON public.crm_leads FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Own activities" ON public.crm_activities FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE INDEX ON public.import_files (session_id);
CREATE INDEX ON public.import_files (user_id, client_id);
CREATE INDEX ON public.import_records (file_id);
CREATE UNIQUE INDEX import_records_file_row ON public.import_records (file_id, row_key);
CREATE POLICY "Own crm imports select" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'crm-imports' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Own crm imports insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'crm-imports' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Own crm imports delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'crm-imports' AND (storage.foldername(name))[1] = auth.uid()::text);