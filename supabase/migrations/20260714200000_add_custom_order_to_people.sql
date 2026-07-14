ALTER TABLE public.people ADD COLUMN custom_order double precision;

UPDATE public.people
SET custom_order = EXTRACT(EPOCH FROM created_at)
WHERE custom_order IS NULL;

ALTER TABLE public.people ALTER COLUMN custom_order SET NOT NULL;
ALTER TABLE public.people ALTER COLUMN custom_order SET DEFAULT (EXTRACT(EPOCH FROM now()));
