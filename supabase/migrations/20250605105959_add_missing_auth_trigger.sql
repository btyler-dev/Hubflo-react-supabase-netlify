-- Add missing trigger to automatically create user profile on signup
-- This trigger should have been present to call handle_new_user() function

-- Create trigger on auth.users table to execute after user creation
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
