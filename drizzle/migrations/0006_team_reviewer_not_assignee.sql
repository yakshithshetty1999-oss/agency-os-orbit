CREATE OR REPLACE FUNCTION public.team_reviewer_check() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.reviewer_id IS NOT NULL AND NEW.reviewer_id = NEW.assignee_id THEN RAISE EXCEPTION 'The reviewer must be someone other than the assignee'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER team_reviewer_check BEFORE INSERT OR UPDATE ON public.team_tasks FOR EACH ROW EXECUTE FUNCTION public.team_reviewer_check();