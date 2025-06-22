-- Update Facebook Events Webhook System to include fbclid tracking
-- This migration enhances the existing webhook system to include Facebook Click ID

-- Updated function to send Facebook events to Zapier webhook with fbclid support
CREATE OR REPLACE FUNCTION send_facebook_event_to_zapier(
  event_name text,
  user_email text,
  user_first_name text DEFAULT '',
  user_last_name text DEFAULT '',
  source_url text DEFAULT 'https://app.hubflo.ai',
  fbclid text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  webhook_payload jsonb;
  facebook_event_name text;
  current_timestamp_iso text;
  fbc_value text;
BEGIN
  -- Map internal event names to Facebook event names
  CASE event_name
    WHEN 'user_signup' THEN facebook_event_name := 'CompleteRegistration';
    WHEN 'onboarding_complete' THEN facebook_event_name := 'InitiateCheckout';
    WHEN 'subscription_active' THEN facebook_event_name := 'Purchase';
    ELSE facebook_event_name := event_name;
  END CASE;
  
  -- Generate ISO timestamp
  current_timestamp_iso := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"');
  
  -- Build base webhook payload
  webhook_payload := jsonb_build_object(
    'event-name', facebook_event_name,
    'timestamp', current_timestamp_iso,
    'source-url', source_url,
    'user-email', user_email,
    'user-first-name', COALESCE(user_first_name, ''),
    'user-last-name', COALESCE(user_last_name, '')
  );
  
  -- Add fbclid fields if available
  IF fbclid IS NOT NULL AND fbclid != '' THEN
    -- Format fbc value: fb.1.{timestamp}.{fbclid}
    fbc_value := 'fb.1.' || extract(epoch from now())::bigint || '.' || fbclid;
    
    webhook_payload := webhook_payload || jsonb_build_object(
      'fbclid', fbclid,
      'fbc', fbc_value
    );
    
    RAISE LOG 'Facebook event sent with fbclid: % for user %', facebook_event_name, user_email;
  ELSE
    RAISE LOG 'Facebook event sent without fbclid: % for user %', facebook_event_name, user_email;
  END IF;
  
  -- Send HTTP request to Zapier webhook (async, fire-and-forget)
  PERFORM
    net.http_post(
      url := 'https://hooks.zapier.com/hooks/catch/11430058/uo18ha6/',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'User-Agent', 'Supabase-Facebook-Events/1.1'
      ),
      body := webhook_payload
    );
    
EXCEPTION
  WHEN OTHERS THEN
    -- Don't fail the main transaction if webhook fails
    RAISE LOG 'Failed to send Facebook event webhook: %', SQLERRM;
END;
$$;

-- Updated trigger function for user signup (CompleteRegistration)
CREATE OR REPLACE FUNCTION trigger_user_signup_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  org_fbclid text;
BEGIN
  -- Get fbclid from the user's organization (if it exists and was just created)
  SELECT fbclid INTO org_fbclid
  FROM organizations 
  WHERE id = NEW.organization_id;
  
  -- Send CompleteRegistration event when new profile is created
  PERFORM send_facebook_event_to_zapier(
    'user_signup',
    NEW.email,
    NEW.first_name,
    NEW.last_name,
    'https://app.hubflo.ai/signup',
    org_fbclid
  );
  
  RETURN NEW;
END;
$$;

-- Updated trigger function for organization status changes
CREATE OR REPLACE FUNCTION trigger_organization_status_events()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  user_profile record;
  old_onboarding_meta jsonb;
  new_onboarding_meta jsonb;
  old_subscription_status text;
  new_subscription_status text;
BEGIN
  -- Get the user profile for this organization
  SELECT p.email, p.first_name, p.last_name
  INTO user_profile
  FROM profiles p
  WHERE p.organization_id = NEW.id
  LIMIT 1;
  
  -- Skip if no user found
  IF user_profile IS NULL THEN
    RETURN NEW;
  END IF;
  
  -- Extract onboarding status
  old_onboarding_meta := COALESCE(OLD.onboarding_meta, '{}'::jsonb);
  new_onboarding_meta := COALESCE(NEW.onboarding_meta, '{}'::jsonb);
  
  -- Extract subscription status
  old_subscription_status := COALESCE(OLD.subscription_status, '');
  new_subscription_status := COALESCE(NEW.subscription_status, '');
  
  -- Check for onboarding completion (InitiateCheckout event)
  IF (old_onboarding_meta->>'completed')::boolean IS DISTINCT FROM true
     AND (new_onboarding_meta->>'completed')::boolean = true THEN
    
    PERFORM send_facebook_event_to_zapier(
      'onboarding_complete',
      user_profile.email,
      user_profile.first_name,
      user_profile.last_name,
      'https://app.hubflo.ai/onboarding',
      NEW.fbclid
    );
  END IF;
  
  -- Check for subscription becoming active (Purchase event)
  IF old_subscription_status IS DISTINCT FROM 'active'
     AND new_subscription_status = 'active' THEN
    
    PERFORM send_facebook_event_to_zapier(
      'subscription_active',
      user_profile.email,
      user_profile.first_name,
      user_profile.last_name,
      'https://app.hubflo.ai/payment',
      NEW.fbclid
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Updated function to create organization on user creation with fbclid support
CREATE OR REPLACE FUNCTION create_org_on_user_creation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  org_name text := 'Firstname Corp';
  new_org_id uuid;
  captured_fbclid text;
  fbclid_timestamp bigint;
BEGIN
  -- Try to capture fbclid from user metadata or other sources
  -- For now, we'll set it to NULL and capture it from frontend later
  captured_fbclid := NULL;
  fbclid_timestamp := NULL;
  
  -- Create the organization with fbclid fields
  INSERT INTO public.organizations (
    name, 
    fbclid, 
    fbclid_timestamp
  ) 
  VALUES (
    org_name, 
    captured_fbclid, 
    fbclid_timestamp
  ) 
  RETURNING id INTO new_org_id;

  -- Link the organization to the user's profile
  UPDATE public.profiles SET organization_id = new_org_id WHERE id = NEW.id;

  RETURN NEW;

EXCEPTION 
    WHEN OTHERS THEN
      DELETE FROM public.profiles WHERE id = NEW.id;
      -- Include the specific error in the message
      RAISE EXCEPTION 'Failed to create organization: % - %', SQLERRM, SQLSTATE;
END;
$$;

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION send_facebook_event_to_zapier(text, text, text, text, text, text) TO postgres;
GRANT EXECUTE ON FUNCTION trigger_user_signup_event() TO postgres;
GRANT EXECUTE ON FUNCTION trigger_organization_status_events() TO postgres;
GRANT EXECUTE ON FUNCTION create_org_on_user_creation() TO postgres;

-- Add helpful comments
COMMENT ON FUNCTION send_facebook_event_to_zapier IS 'Sends Facebook events to Zapier webhook with user data and optional fbclid for conversion tracking';
COMMENT ON FUNCTION trigger_user_signup_event IS 'Triggers CompleteRegistration event when user signs up, includes fbclid if available';
COMMENT ON FUNCTION trigger_organization_status_events IS 'Triggers InitiateCheckout/Purchase events based on organization status changes, includes fbclid';
COMMENT ON FUNCTION create_org_on_user_creation IS 'Creates organization on user creation with fbclid tracking support'; 