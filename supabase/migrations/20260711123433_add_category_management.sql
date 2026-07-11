ALTER TABLE profiles ADD COLUMN IF NOT EXISTS category_order text[];

CREATE OR REPLACE FUNCTION rename_category(old_category TEXT, new_category TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
BEGIN
  UPDATE memories m
  SET categories = ARRAY(
    SELECT DISTINCT unnest(array_replace(m.categories, old_category, new_category))
  )
  WHERE old_category = ANY(m.categories) AND m.user_id = auth.uid();
END;
$$;

CREATE OR REPLACE FUNCTION delete_category(category_to_delete TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
BEGIN
  UPDATE memories m
  SET categories = array_remove(m.categories, category_to_delete)
  WHERE category_to_delete = ANY(m.categories) AND m.user_id = auth.uid();
END;
$$;
