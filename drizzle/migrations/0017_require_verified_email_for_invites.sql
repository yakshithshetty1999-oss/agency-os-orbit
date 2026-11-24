CREATE OR REPLACE FUNCTION public.team_accept_invites(_display_name text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE n int := 0; i record; verified_email text;
BEGIN
  SELECT lower(u.email) INTO verified_email FROM auth.users u
  WHERE u.id = auth.uid() AND u.email_confirmed_at IS NOT NULL AND u.email IS NOT NULL;
  IF verified_email IS NULL THEN RETURN 0; END IF;
  FOR i IN SELECT * FROM agency_invites WHERE lower(email) = verified_email LOOP
    IF NOT EXISTS (SELECT 1 FROM agency_members WHERE user_id = auth.uid()) THEN
      INSERT INTO agency_members(agency_id, user_id, role_id, display_name, email, department) VALUES (i.agency_id, auth.uid(), i.role_id, _display_name, verified_email, i.department);
      INSERT INTO team_notifications(user_id, agency_id, title, body) SELECT m.user_id, i.agency_id, 'New team member', _display_name || ' joined the agency' FROM agency_members m JOIN agency_roles r ON r.id = m.role_id WHERE m.agency_id = i.agency_id AND 'team.manage' = ANY(r.permissions) AND m.user_id <> auth.uid();
      n := n + 1;
    END IF;
    DELETE FROM agency_invites WHERE id = i.id;
  END LOOP;
  RETURN n;
END $function$;