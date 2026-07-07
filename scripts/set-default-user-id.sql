ALTER TABLE public.people ALTER COLUMN user_id SET DEFAULT auth.uid();
ALTER TABLE public.memories ALTER COLUMN user_id SET DEFAULT auth.uid();
