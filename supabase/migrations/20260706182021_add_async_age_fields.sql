ALTER TABLE public.people
ADD COLUMN IF NOT EXISTS age_raw text,
ADD COLUMN IF NOT EXISTS age_at_encounter integer,
ADD COLUMN IF NOT EXISTS age_updated_at timestamptz,
ADD COLUMN IF NOT EXISTS age_memo text;
