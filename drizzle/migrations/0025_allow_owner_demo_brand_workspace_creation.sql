GRANT INSERT ON public.brand_workspaces TO authenticated;

CREATE POLICY "Owners create demo brand workspaces"
ON public.brand_workspaces
FOR INSERT TO authenticated
WITH CHECK (owner_id = (select auth.uid()) AND is_demo = true);