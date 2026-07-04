-- Add new columns for birth date precision
ALTER TABLE public.people
ADD COLUMN IF NOT EXISTS birth_date date,
ADD COLUMN IF NOT EXISTS birth_month_day varchar(5),
ADD COLUMN IF NOT EXISTS age_difference integer;
