-- Add user_id to memories table (people already has user_id)
ALTER TABLE public.memories ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

-- Enable RLS on existing tables
ALTER TABLE public.people ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memories ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "Users can view their own people data." ON public.people;
DROP POLICY IF EXISTS "Users can insert their own people data." ON public.people;
DROP POLICY IF EXISTS "Users can update their own people data." ON public.people;
DROP POLICY IF EXISTS "Users can delete their own people data." ON public.people;

DROP POLICY IF EXISTS "Users can view their own memories." ON public.memories;
DROP POLICY IF EXISTS "Users can insert their own memories." ON public.memories;
DROP POLICY IF EXISTS "Users can update their own memories." ON public.memories;
DROP POLICY IF EXISTS "Users can delete their own memories." ON public.memories;

-- Policies for people
CREATE POLICY "Users can view their own people data."
  ON public.people FOR SELECT
  USING ( auth.uid()::text = user_id::text );

CREATE POLICY "Users can insert their own people data."
  ON public.people FOR INSERT
  WITH CHECK ( auth.uid()::text = user_id::text );

CREATE POLICY "Users can update their own people data."
  ON public.people FOR UPDATE
  USING ( auth.uid()::text = user_id::text );

CREATE POLICY "Users can delete their own people data."
  ON public.people FOR DELETE
  USING ( auth.uid()::text = user_id::text );

-- Policies for memories
CREATE POLICY "Users can view their own memories."
  ON public.memories FOR SELECT
  USING ( auth.uid() = user_id );

CREATE POLICY "Users can insert their own memories."
  ON public.memories FOR INSERT
  WITH CHECK ( auth.uid() = user_id );

CREATE POLICY "Users can update their own memories."
  ON public.memories FOR UPDATE
  USING ( auth.uid() = user_id );

CREATE POLICY "Users can delete their own memories."
  ON public.memories FOR DELETE
  USING ( auth.uid() = user_id );
