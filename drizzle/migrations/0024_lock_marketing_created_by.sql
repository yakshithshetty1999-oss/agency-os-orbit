CREATE OR REPLACE FUNCTION public.marketing_lock_creator()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.created_by IS DISTINCT FROM OLD.created_by THEN
    RAISE EXCEPTION 'The creator of this item cannot be changed.';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER a_marketing_insight_lock_creator BEFORE UPDATE ON public.marketing_insights
FOR EACH ROW EXECUTE FUNCTION public.marketing_lock_creator();
CREATE TRIGGER a_marketing_report_lock_creator BEFORE UPDATE ON public.marketing_report_submissions
FOR EACH ROW EXECUTE FUNCTION public.marketing_lock_creator();