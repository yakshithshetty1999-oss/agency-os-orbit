DROP POLICY IF EXISTS demo_tenant_boundary ON public.brand_members;
DROP POLICY IF EXISTS demo_tenant_boundary ON public.brand_workspaces;

CREATE POLICY demo_tenant_read ON public.brand_members AS RESTRICTIVE FOR SELECT TO public
  USING ((SELECT public.demo_agency_for_user()) IS NULL
    OR (user_id = (SELECT auth.uid()) AND EXISTS (SELECT 1 FROM public.brand_workspaces w WHERE w.id = workspace_id AND w.is_demo)));
CREATE POLICY demo_tenant_insert ON public.brand_members AS RESTRICTIVE FOR INSERT TO public
  WITH CHECK ((SELECT public.demo_agency_for_user()) IS NULL);
CREATE POLICY demo_tenant_update ON public.brand_members AS RESTRICTIVE FOR UPDATE TO public
  USING ((SELECT public.demo_agency_for_user()) IS NULL) WITH CHECK ((SELECT public.demo_agency_for_user()) IS NULL);

CREATE POLICY demo_tenant_read ON public.brand_workspaces AS RESTRICTIVE FOR SELECT TO public
  USING ((SELECT public.demo_agency_for_user()) IS NULL OR is_demo);
CREATE POLICY demo_tenant_insert ON public.brand_workspaces AS RESTRICTIVE FOR INSERT TO public
  WITH CHECK ((SELECT public.demo_agency_for_user()) IS NULL);
CREATE POLICY demo_tenant_update ON public.brand_workspaces AS RESTRICTIVE FOR UPDATE TO public
  USING ((SELECT public.demo_agency_for_user()) IS NULL) WITH CHECK ((SELECT public.demo_agency_for_user()) IS NULL);