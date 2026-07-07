-- ============================================================
-- 1. people テーブルのポリシーを uuid 直接比較に統一
--    (旧: auth.uid()::text = user_id::text → 新: auth.uid() = user_id)
-- ============================================================

DROP POLICY IF EXISTS "Users can view their own people data." ON public.people;
DROP POLICY IF EXISTS "Users can insert their own people data." ON public.people;

CREATE POLICY "Users can view their own people data."
  ON public.people FOR SELECT
  USING ( auth.uid() = user_id );

CREATE POLICY "Users can insert their own people data."
  ON public.people FOR INSERT
  WITH CHECK ( auth.uid() = user_id );

-- ============================================================
-- 2. feedback_images Storage ポリシーを修正
--    パス形式: {user_id}/{filename}
--    ユーザーは自分のフォルダ以外へのアクセスを禁止する
-- ============================================================

-- 旧ポリシーを削除
DROP POLICY IF EXISTS "Users can upload feedback images" ON storage.objects;
DROP POLICY IF EXISTS "Users can view feedback images" ON storage.objects;

-- INSERT: 自分の user_id フォルダ配下のみアップロード可能
CREATE POLICY "Users can upload feedback images"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'feedback_images'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- SELECT: 自分の user_id フォルダ配下のみ閲覧可能
--   管理者は Supabase Dashboard（サービスロール）から全件参照可能
CREATE POLICY "Users can view their own feedback images"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'feedback_images'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- DELETE: 自分の user_id フォルダ配下のみ削除可能
CREATE POLICY "Users can delete their own feedback images"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'feedback_images'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
