DROP POLICY demo_tenant_read ON public.brand_members;
CREATE POLICY demo_tenant_read
ON public.brand_members
FOR SELECT
TO authenticated
USING (
  (SELECT public.demo_agency_for_user()) IS NULL
  OR (
    user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.demo_accounts da
      WHERE da.user_id = (SELECT auth.uid())
        AND da.slug = 'owner'
    )
    AND EXISTS (
      SELECT 1
      FROM public.brand_workspaces w
      WHERE w.id = brand_members.workspace_id
        AND w.is_demo
    )
  )
);

DROP POLICY demo_tenant_read ON public.brand_workspaces;
CREATE POLICY demo_tenant_read
ON public.brand_workspaces
FOR SELECT
TO authenticated
USING (
  (SELECT public.demo_agency_for_user()) IS NULL
  OR (
    is_demo
    AND EXISTS (
      SELECT 1
      FROM public.demo_accounts da
      WHERE da.user_id = (SELECT auth.uid())
        AND da.slug = 'owner'
    )
  )
);

DELETE FROM public.brand_members bm
USING public.demo_accounts da, public.brand_workspaces bw
WHERE bm.user_id = da.user_id
  AND bm.workspace_id = bw.id
  AND bw.is_demo
  AND da.slug <> 'owner';