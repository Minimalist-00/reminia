-- Remove the default 'ja' value from the language column
ALTER TABLE public.profiles ALTER COLUMN language DROP DEFAULT;

-- Reset existing 'ja' languages to NULL so they can fall back to browser default
-- (Users with 'en' will keep their setting, and Japanese users will fall back to 'ja' based on browser lang)
UPDATE public.profiles SET language = NULL WHERE language = 'ja';
