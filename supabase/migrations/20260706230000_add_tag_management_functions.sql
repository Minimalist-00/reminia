-- タグ名の変更 (一括リネーム)
CREATE OR REPLACE FUNCTION rename_tag(old_tag TEXT, new_tag TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
BEGIN
  UPDATE people
  SET tags = array_replace(tags, old_tag, new_tag)
  WHERE old_tag = ANY(tags) AND user_id = auth.uid();
END;
$$;

-- タグの削除 (一括削除)
CREATE OR REPLACE FUNCTION delete_tag(tag_to_delete TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
BEGIN
  UPDATE people
  SET tags = array_remove(tags, tag_to_delete)
  WHERE tag_to_delete = ANY(tags) AND user_id = auth.uid();
END;
$$;
