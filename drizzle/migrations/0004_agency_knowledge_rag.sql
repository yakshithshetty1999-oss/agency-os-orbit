CREATE EXTENSION IF NOT EXISTS vector;
CREATE TABLE public.kb_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  workspace_id text NOT NULL DEFAULT 'agency-os',
  file_name text NOT NULL,
  format text NOT NULL,
  size_bytes bigint NOT NULL DEFAULT 0,
  category text NOT NULL DEFAULT 'General',
  collection text,
  version int NOT NULL DEFAULT 1,
  family_id uuid NOT NULL DEFAULT gen_random_uuid(),
  is_current boolean NOT NULL DEFAULT true,
  uploaded_by text NOT NULL DEFAULT '',
  storage_path text,
  status text NOT NULL DEFAULT 'uploading',
  page_count int,
  chunk_count int NOT NULL DEFAULT 0,
  ocr boolean NOT NULL DEFAULT false,
  error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  indexed_at timestamptz
);
CREATE TABLE public.kb_chunks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL REFERENCES public.kb_documents(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  workspace_id text NOT NULL DEFAULT 'agency-os',
  chunk_index int NOT NULL,
  page int,
  section text,
  content text NOT NULL,
  embedding vector(3072) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.ai_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  workspace_id text NOT NULL DEFAULT 'agency-os',
  feature text NOT NULL,
  model text NOT NULL,
  input_tokens int NOT NULL DEFAULT 0,
  output_tokens int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.kb_documents, public.kb_chunks, public.ai_usage TO authenticated;
GRANT ALL ON public.kb_documents, public.kb_chunks, public.ai_usage TO service_role;
ALTER TABLE public.kb_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kb_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own kb documents" ON public.kb_documents FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Own kb chunks" ON public.kb_chunks FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.kb_documents d WHERE d.id = document_id AND d.user_id = auth.uid()));
CREATE POLICY "Own ai usage" ON public.ai_usage FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE INDEX kb_chunks_doc_idx ON public.kb_chunks (document_id);
CREATE INDEX kb_chunks_embedding_idx ON public.kb_chunks USING hnsw ((embedding::halfvec(3072)) halfvec_cosine_ops);
CREATE OR REPLACE FUNCTION public.match_kb_chunks(query_embedding vector(3072), match_count int DEFAULT 6, p_workspace text DEFAULT 'agency-os')
RETURNS TABLE (id uuid, document_id uuid, file_name text, category text, page int, section text, content text, similarity float)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public
AS $$
  SELECT c.id, c.document_id, d.file_name, d.category, c.page, c.section, c.content,
         1 - (c.embedding::halfvec(3072) <=> query_embedding::halfvec(3072)) AS similarity
  FROM public.kb_chunks c JOIN public.kb_documents d ON d.id = c.document_id
  WHERE c.user_id = auth.uid() AND c.workspace_id = p_workspace AND d.is_current AND d.status = 'indexed'
  ORDER BY c.embedding::halfvec(3072) <=> query_embedding::halfvec(3072)
  LIMIT least(match_count, 20);
$$;
GRANT EXECUTE ON FUNCTION public.match_kb_chunks(vector, int, text) TO authenticated;
CREATE POLICY "Own knowledge files select" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'agency-knowledge' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Own knowledge files insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'agency-knowledge' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Own knowledge files delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'agency-knowledge' AND (storage.foldername(name))[1] = auth.uid()::text);