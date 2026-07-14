-- Create delete_current_user RPC function
CREATE OR REPLACE FUNCTION public.delete_current_user()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  current_user_id uuid;
BEGIN
  -- Get currently authenticated user ID
  current_user_id := auth.uid();
  
  -- Prevent unauthenticated users from executing
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Delete all user data explicitly to prevent dependency issues
  DELETE FROM public.feedback WHERE user_id = current_user_id;
  DELETE FROM public.memories WHERE user_id = current_user_id;
  DELETE FROM public.people WHERE user_id = current_user_id;
  DELETE FROM public.profiles WHERE id = current_user_id;
  
  -- Finally delete user in auth.users
  DELETE FROM auth.users WHERE id = current_user_id;
END;
$$;
