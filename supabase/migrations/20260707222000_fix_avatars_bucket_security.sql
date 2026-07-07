-- ============================================================
-- セキュリティの修正: avatars バケットの過剰なアクセス権限を制限
-- ============================================================

-- 既存の過剰な権限を持つポリシーを削除
DROP POLICY IF EXISTS "Avatar Delete" ON storage.objects;
DROP POLICY IF EXISTS "Avatar Insert" ON storage.objects;
DROP POLICY IF EXISTS "Avatar Select" ON storage.objects;
DROP POLICY IF EXISTS "Avatar Update" ON storage.objects;

-- 適切なアクセス権限を持つポリシーを再作成

-- INSERT: 認証済みユーザーのみアップロード可能
CREATE POLICY "Avatar Insert" 
  ON storage.objects FOR INSERT 
  WITH CHECK (
    bucket_id = 'avatars' 
    AND auth.role() = 'authenticated'
  );

-- SELECT: avatars は公開バケットの想定だが、念のためポリシーでも許可（誰でも閲覧可能）
CREATE POLICY "Avatar Select" 
  ON storage.objects FOR SELECT 
  USING (
    bucket_id = 'avatars'
  );

-- UPDATE: 自分がアップロードしたファイル（owner）のみ更新可能
CREATE POLICY "Avatar Update" 
  ON storage.objects FOR UPDATE 
  USING (
    bucket_id = 'avatars' 
    AND auth.uid() = owner
  );

-- DELETE: 自分がアップロードしたファイル（owner）のみ削除可能
CREATE POLICY "Avatar Delete" 
  ON storage.objects FOR DELETE 
  USING (
    bucket_id = 'avatars' 
    AND auth.uid() = owner
  );
