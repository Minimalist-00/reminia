-- Alter happened_at to text to support vague dates like "2024年夏"
ALTER TABLE public.memories ALTER COLUMN happened_at TYPE text USING happened_at::text;
