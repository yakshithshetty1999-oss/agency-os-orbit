DROP POLICY IF EXISTS "Read own or permitted agency activities" ON public.crm_activities;
CREATE POLICY "Read own or permitted agency activities" ON public.crm_activities FOR SELECT TO authenticated
USING ((agency_id IS NULL AND user_id = auth.uid()) OR (agency_id IS NOT NULL AND public.team_is_member(agency_id) AND (user_id = auth.uid() OR assigned_to = auth.uid() OR public.team_has_perm(agency_id, 'team.manage') OR client_id IS NULL OR public.marketing_can_see_client(agency_id, client_id))));
DROP POLICY IF EXISTS "Update own or permitted agency activities" ON public.crm_activities;
CREATE POLICY "Update own or permitted agency activities" ON public.crm_activities FOR UPDATE TO authenticated
USING ((agency_id IS NULL AND user_id = auth.uid()) OR (agency_id IS NOT NULL AND public.team_is_member(agency_id) AND (user_id = auth.uid() OR assigned_to = auth.uid() OR public.team_has_perm(agency_id, 'team.manage'))))
WITH CHECK ((agency_id IS NULL AND user_id = auth.uid()) OR (agency_id IS NOT NULL AND public.team_is_member(agency_id)));
DROP POLICY IF EXISTS "Delete own activities" ON public.crm_activities;
CREATE POLICY "Delete own activities" ON public.crm_activities FOR DELETE TO authenticated
USING (user_id = auth.uid() AND (agency_id IS NULL OR public.team_is_member(agency_id)));

DROP POLICY IF EXISTS "Own contacts" ON public.crm_contacts;
CREATE POLICY "Own contacts" ON public.crm_contacts FOR ALL TO authenticated
USING (user_id = auth.uid() AND (agency_id IS NULL OR public.team_is_member(agency_id)))
WITH CHECK (user_id = auth.uid() AND (agency_id IS NULL OR public.team_is_member(agency_id)));

DROP POLICY IF EXISTS "Own leads" ON public.crm_leads;
CREATE POLICY "Own leads" ON public.crm_leads FOR ALL TO authenticated
USING (user_id = auth.uid() AND (agency_id IS NULL OR public.team_is_member(agency_id)))
WITH CHECK (user_id = auth.uid() AND (agency_id IS NULL OR public.team_is_member(agency_id)));