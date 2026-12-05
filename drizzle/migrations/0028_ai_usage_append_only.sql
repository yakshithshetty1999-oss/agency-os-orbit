DROP POLICY IF EXISTS "Own ai usage" ON public.ai_usage;
CREATE POLICY "Read own ai usage" ON public.ai_usage FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Record own ai usage" ON public.ai_usage FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
REVOKE UPDATE, DELETE ON public.ai_usage FROM authenticated;
CREATE INDEX IF NOT EXISTS ai_usage_user_feature_created_idx ON public.ai_usage (user_id, feature, created_at);