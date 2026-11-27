CREATE OR REPLACE FUNCTION public.activity_write_event(_payload jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE r public.activity_events;
BEGIN
  r := jsonb_populate_record(null::public.activity_events, _payload);
  r.id := coalesce(r.id, gen_random_uuid());
  r.correlation_id := coalesce(r.correlation_id, gen_random_uuid());
  r.metadata := coalesce(r.metadata, '{}'::jsonb);
  r.is_audit := coalesce(r.is_audit, false);
  r.actor_id := coalesce(r.actor_id, auth.uid());
  r.actor_role := coalesce(r.actor_role, '');
  r.description := coalesce(r.description, '');
  r.entity_type := coalesce(r.entity_type, '');
  r.entity_id := coalesce(r.entity_id, '');
  r.source_module := coalesce(r.source_module, '');
  r.path := coalesce(r.path, '');
  r.status := coalesce(r.status, 'Succeeded');
  r.occurred_at := coalesce(r.occurred_at, now());
  r.dedupe_key := coalesce(r.dedupe_key, r.id::text);
  INSERT INTO public.activity_events SELECT r.* ON CONFLICT (dedupe_key) DO NOTHING;
END $function$;