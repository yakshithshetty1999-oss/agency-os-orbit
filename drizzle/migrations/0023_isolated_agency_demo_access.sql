INSERT INTO public.agencies(id,name,created_by) VALUES ('d3e00000-0000-4000-8000-000000000001','Orbit Demo Agency','6da354c7-2551-46f0-b773-8c0869b91239');
CREATE TABLE public.demo_environments (agency_id uuid PRIMARY KEY REFERENCES public.agencies(id), provisioned_by uuid NOT NULL, enabled boolean NOT NULL DEFAULT false);
GRANT SELECT ON public.demo_environments TO authenticated;
GRANT ALL ON public.demo_environments TO service_role;
ALTER TABLE public.demo_environments ENABLE ROW LEVEL SECURITY;
CREATE POLICY demo_environment_owner ON public.demo_environments FOR SELECT TO authenticated USING (provisioned_by=(select auth.uid()));
INSERT INTO public.demo_environments(agency_id,provisioned_by) VALUES ('d3e00000-0000-4000-8000-000000000001','6da354c7-2551-46f0-b773-8c0869b91239');
CREATE TABLE public.demo_accounts(user_id uuid PRIMARY KEY, agency_id uuid NOT NULL REFERENCES public.demo_environments(agency_id), slug text NOT NULL UNIQUE CHECK(slug IN ('owner','admin','manager','marketer','designer','seo')));
GRANT SELECT ON public.demo_accounts TO authenticated;
GRANT ALL ON public.demo_accounts TO service_role;
ALTER TABLE public.demo_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_demo_registration ON public.demo_accounts FOR SELECT TO authenticated USING(user_id=(select auth.uid()));
CREATE INDEX demo_accounts_agency_idx ON public.demo_accounts(agency_id);
INSERT INTO public.agency_roles(agency_id,name,permissions,is_system) VALUES
('d3e00000-0000-4000-8000-000000000001','Agency Owner',ARRAY['team.manage','projects.manage','tasks.create_any','tasks.view_all','tasks.review','announce','dashboard.view','clients.all','reports.view_all','insights.approve','brand.share_report'],true),
('d3e00000-0000-4000-8000-000000000001','Admin',ARRAY['team.manage','projects.manage','tasks.create_any','tasks.view_all','tasks.review','announce','dashboard.view','clients.all','reports.view_all','insights.approve'],true),
('d3e00000-0000-4000-8000-000000000001','Manager',ARRAY['projects.manage','tasks.create_any','tasks.view_all','tasks.review','announce','dashboard.view','reports.view_all','insights.approve'],true),
('d3e00000-0000-4000-8000-000000000001','Performance Marketer','{}',true),
('d3e00000-0000-4000-8000-000000000001','Designer','{}',true),
('d3e00000-0000-4000-8000-000000000001','SEO Specialist','{}',true);
CREATE FUNCTION public.demo_agency_for_user() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT agency_id FROM public.demo_accounts WHERE user_id=(select auth.uid()) $$;
REVOKE ALL ON FUNCTION public.demo_agency_for_user() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.demo_agency_for_user() TO authenticated,service_role;
DO $$ DECLARE t record; expr text; BEGIN
 FOR t IN SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename NOT IN ('demo_accounts','demo_environments') LOOP
  IF t.tablename='agencies' THEN expr:='id = (select public.demo_agency_for_user())';
  ELSIF t.tablename LIKE 'brand_%' THEN expr:='false';
  ELSIF EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name=t.tablename AND column_name='agency_id') THEN expr:='agency_id::text = (select public.demo_agency_for_user())::text';
  ELSIF t.tablename='profiles' THEN expr:='id = (select auth.uid())';
  ELSE expr:='false'; END IF;
  EXECUTE format('CREATE POLICY demo_tenant_boundary ON public.%I AS RESTRICTIVE FOR ALL TO authenticated USING ((select public.demo_agency_for_user()) IS NULL OR (%s)) WITH CHECK ((select public.demo_agency_for_user()) IS NULL OR (%s))',t.tablename,expr,expr);
  EXECUTE format('CREATE POLICY demo_no_destructive_actions ON public.%I AS RESTRICTIVE FOR DELETE TO authenticated USING ((select public.demo_agency_for_user()) IS NULL)',t.tablename);
 END LOOP;
END $$;
CREATE POLICY demo_no_private_storage ON storage.objects AS RESTRICTIVE FOR ALL TO authenticated USING ((select public.demo_agency_for_user()) IS NULL) WITH CHECK ((select public.demo_agency_for_user()) IS NULL);
CREATE FUNCTION public.demo_membership_boundary() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE a uuid; BEGIN
 SELECT agency_id INTO a FROM demo_accounts WHERE user_id=NEW.user_id;
 IF a IS NOT NULL AND NEW.agency_id<>a THEN RAISE EXCEPTION 'Demo accounts cannot join real agencies'; END IF;
 IF EXISTS(SELECT 1 FROM demo_environments WHERE agency_id=NEW.agency_id) AND a IS DISTINCT FROM NEW.agency_id THEN RAISE EXCEPTION 'Only registered demo accounts can join the demo agency'; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.demo_membership_boundary() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER demo_membership_boundary BEFORE INSERT OR UPDATE ON public.agency_members FOR EACH ROW EXECUTE FUNCTION public.demo_membership_boundary();