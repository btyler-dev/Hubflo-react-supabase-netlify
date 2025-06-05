set check_function_bodies = off;

CREATE OR REPLACE FUNCTION public.create_org_on_user_creation()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$DECLARE
  org_name text := 'Firstname Corp';
  new_org_id uuid;
BEGIN
  -- Create the organization
  INSERT INTO public.organizations (name) VALUES (org_name) RETURNING id INTO new_org_id;

  -- Link the organization to the user's profile
  UPDATE public.profiles SET organization_id = new_org_id WHERE id = NEW.id;

  RETURN NEW;

EXCEPTION 
    WHEN OTHERS THEN
      DELETE FROM public.profiles WHERE id = NEW.id;
      -- Include the specific error in the message
      RAISE EXCEPTION 'Failed to create organization: % - %', SQLERRM, SQLSTATE;
END;$function$
;

CREATE OR REPLACE FUNCTION public.increment_org_usage(org_id uuid, inc_files integer, inc_storage double precision)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
  EXECUTE format(
    'UPDATE organizations SET files_count = COALESCE(files_count, 0) + $1, storage_usage_mb = COALESCE(storage_usage_mb, 0) + $2 WHERE id = $3'
  ) USING inc_files, inc_storage, org_id;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.increment_organization_counter(org_id uuid, counter_name text, increment_by integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
  EXECUTE format(
    'UPDATE organizations SET %I = COALESCE(%I, 0) + $1 WHERE id = $2',
    counter_name, counter_name
  ) USING increment_by, org_id;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.reset_monthly_conversations()
 RETURNS void
 LANGUAGE plpgsql
AS $function$
BEGIN
    UPDATE organizations
    SET conversations_this_month = 0,
        conversations_reset_date = timezone('utc'::text, now())
    WHERE conversations_reset_date < date_trunc('month', timezone('utc'::text, now()));
END;
$function$
;

CREATE OR REPLACE FUNCTION public.update_subscription_status()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    -- Update the updated_at timestamp
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$function$
;


