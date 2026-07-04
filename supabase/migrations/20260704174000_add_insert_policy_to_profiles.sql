-- Enable users to insert their own profile in case it does not exist (for upsert)
CREATE POLICY "Users can insert their own profile."
  ON public.profiles FOR INSERT
  WITH CHECK ( auth.uid() = id );
