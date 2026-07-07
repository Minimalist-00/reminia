-- タグ名の変更 (相関サブクエリエイリアス修正版、user_idチェックあり)
CREATE OR REPLACE FUNCTION rename_tag(old_tag TEXT, new_tag TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
BEGIN
  UPDATE people p
  SET tags = ARRAY(
    SELECT DISTINCT unnest(array_replace(p.tags, old_tag, new_tag))
  )
  WHERE old_tag = ANY(p.tags) AND p.user_id = auth.uid();
END;
$$;

-- タグの削除 (user_idチェックあり)
CREATE OR REPLACE FUNCTION delete_tag(tag_to_delete TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
BEGIN
  UPDATE people p
  SET tags = array_remove(p.tags, tag_to_delete)
  WHERE tag_to_delete = ANY(p.tags) AND p.user_id = auth.uid();
END;
$$;
