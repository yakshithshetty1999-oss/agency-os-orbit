-- ============================================================
-- Part 3G: Brand OS Foundation - Central Brand Entity
-- ============================================================
-- Creates the brands table linking to clients and agencies (organizations)
-- Supports multiple brands per client, organization-owned brands, and archive functionality

CREATE TABLE public.brands (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id uuid NOT NULL REFERENCES public.agencies(id) ON DELETE CASCADE,
  client_id text, -- References client identifier (text-based like existing client system)
  name text NOT NULL,
  category text, -- Industry/category e.g., "Technology", "Fashion", "Food & Beverage"
  website text,
  description text,
  logo_url text,
  status text NOT NULL DEFAULT 'Active', -- Active, Archived, Onboarding, Paused
  is_organization_brand boolean NOT NULL DEFAULT false, -- Brand owned by agency itself (not a client)
  brand_workspace_id text REFERENCES public.brand_workspaces(id) ON DELETE SET NULL, -- Optional link to Brand OS workspace
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb, -- Extensible field for additional brand data
  created_by uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  archived_by uuid
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.brands TO authenticated;
GRANT ALL ON public.brands TO service_role;

ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;

-- Helper functions for brand permissions
CREATE OR REPLACE FUNCTION public.brand_is_member(_agency uuid, _brand uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.brands b
    WHERE b.id = _brand AND b.agency_id = _agency
    AND EXISTS (SELECT 1 FROM public.agency_members m WHERE m.agency_id = _agency AND m.user_id = auth.uid())
  )
$$;

CREATE OR REPLACE FUNCTION public.brand_can_manage(_agency uuid, _brand uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.brands b
    WHERE b.id = _brand AND b.agency_id = _agency
    AND (
      EXISTS (SELECT 1 FROM public.agency_members m JOIN public.agency_roles r ON r.id = m.role_id
              WHERE m.agency_id = _agency AND m.user_id = auth.uid() AND 'clients.all' = ANY(r.permissions))
      OR b.created_by = auth.uid()
    )
  )
$$;

CREATE OR REPLACE FUNCTION public.brand_can_archive(_agency uuid, _brand uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.brands b
    WHERE b.id = _brand AND b.agency_id = _agency
    AND EXISTS (SELECT 1 FROM public.agency_members m JOIN public.agency_roles r ON r.id = m.role_id
                WHERE m.agency_id = _agency AND m.user_id = auth.uid() AND 'clients.all' = ANY(r.permissions))
  )
$$;

GRANT EXECUTE ON FUNCTION public.brand_is_member(uuid, uuid), public.brand_can_manage(uuid, uuid), public.brand_can_archive(uuid, uuid) TO authenticated;

-- RLS Policies
CREATE POLICY "Members see agency brands" ON public.brands FOR SELECT TO authenticated
  USING (public.brand_is_member(agency_id, id));

CREATE POLICY "Members create brands" ON public.brands FOR INSERT TO authenticated
  WITH CHECK (
    agency_id IN (SELECT agency_id FROM public.agency_members WHERE user_id = auth.uid())
    AND created_by = auth.uid()
  );

CREATE POLICY "Managers update brands" ON public.brands FOR UPDATE TO authenticated
  USING (public.brand_can_manage(agency_id, id))
  WITH CHECK (public.brand_is_member(agency_id, id));

CREATE POLICY "Managers archive brands" ON public.brands FOR UPDATE TO authenticated
  USING (public.brand_can_archive(agency_id, id) AND status = 'Archived')
  WITH CHECK (public.brand_can_archive(agency_id, id));

-- Indexes
CREATE INDEX brands_agency_idx ON public.brands(agency_id);
CREATE INDEX brands_client_idx ON public.brands(client_id);
CREATE INDEX brands_status_idx ON public.brands(status);
CREATE INDEX brands_workspace_idx ON public.brands(brand_workspace_id);
CREATE INDEX brands_org_brand_idx ON public.brands(is_organization_brand);

-- Trigger to update updated_at
CREATE OR REPLACE FUNCTION public.brand_updated_at()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.updated_at := now();
  IF NEW.status = 'Archived' AND OLD.status <> 'Archived' THEN
    NEW.archived_at := now();
    NEW.archived_by := auth.uid();
  ELSIF NEW.status <> 'Archived' AND OLD.status = 'Archived' THEN
    NEW.archived_at := NULL;
    NEW.archived_by := NULL;
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER brand_updated_at BEFORE UPDATE ON public.brands
  FOR EACH ROW EXECUTE FUNCTION public.brand_updated_at();

-- Activity logging for brand changes
CREATE OR REPLACE FUNCTION public.log_brand_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  r record;
  j jsonb;
  lbl text;
  act text;
  detail text := '';
  category text := 'brand';
  entity uuid;
  path text := '';
BEGIN
  IF TG_OP = 'DELETE' THEN r := OLD; act := 'deleted';
  ELSIF TG_OP = 'INSERT' THEN r := NEW; act := 'created';
  ELSE r := NEW; act := 'changed'; END IF;
  j := to_jsonb(r);
  entity := j->>'id';
  lbl := 'Brand: ' || coalesce(j->>'name', 'Unknown');
  IF TG_OP = 'UPDATE' THEN
    IF OLD.status IS DISTINCT FROM NEW.status THEN
      detail := 'Status ' || OLD.status || ' → ' || NEW.status;
    END IF;
    IF OLD.name IS DISTINCT FROM NEW.name THEN
      detail := coalesce(detail || '; ', '') || 'Name changed';
    END IF;
    IF OLD.client_id IS DISTINCT FROM NEW.client_id THEN
      detail := coalesce(detail || '; ', '') || 'Client reassigned';
    END IF;
  END IF;
  path := '/brands/' || entity;

  -- Log to agency_activity_log for audit trail
  INSERT INTO public.agency_activity_log (agency_id, actor_id, action, target, detail)
  VALUES ((j->>'agency_id')::uuid, auth.uid(), act, lbl, detail);

  -- Also write to central activity_events
  PERFORM public.activity_write_event(jsonb_build_object(
    'agency_id', (j->>'agency_id')::uuid,
    'product_scope', 'agency_os',
    'actor_id', auth.uid(),
    'category', category,
    'event_type', 'brands.' || act,
    'title', lbl,
    'description', detail,
    'entity_type', 'brand',
    'entity_id', entity::text,
    'client_id', j->>'client_id',
    'source_module', 'brands',
    'path', path,
    'status', 'Succeeded',
    'metadata', jsonb_build_object('operation', TG_OP),
    'is_audit', false,
    'dedupe_key', 'trigger:brands:' || entity || ':' || TG_OP || ':' || txid_current() || ':' || clock_timestamp()
  ));
  RETURN NULL;
END $$;

CREATE TRIGGER log_brand_change AFTER INSERT OR UPDATE OR DELETE ON public.brands
  FOR EACH ROW EXECUTE FUNCTION public.log_brand_change();

-- Add brand permissions to agency_roles if not present (handled via clients.all permission)
-- The 'clients.all' permission will control brand management access

COMMENT ON TABLE public.brands IS 'Central Brand entity linking clients, agencies, and optional Brand OS workspaces';
COMMENT ON COLUMN public.brands.client_id IS 'References client identifier (text-based, matches existing client system)';
COMMENT ON COLUMN public.brands.is_organization_brand IS 'True when brand is owned by the agency itself, not a client';
COMMENT ON COLUMN public.brands.brand_workspace_id IS 'Optional link to Brand OS workspace for cross-product integration';
COMMENT ON COLUMN public.brands.metadata IS 'Extensible JSON for additional brand attributes (colors, guidelines, etc.)';