-- ============================================================
-- 致命的なデータ漏洩の修正: 全ユーザーへのアクセスを許可するポリシーを削除
-- ============================================================

-- people テーブルから過剰な権限を持つポリシーを削除
DROP POLICY IF EXISTS "Enable read access for all users" ON public.people;
DROP POLICY IF EXISTS "Enable insert access for all users" ON public.people;
DROP POLICY IF EXISTS "Enable update access for all users" ON public.people;
DROP POLICY IF EXISTS "Enable delete access for all users" ON public.people;

-- memories テーブルから過剰な権限を持つポリシーを削除
DROP POLICY IF EXISTS "Enable read access for all users" ON public.memories;
DROP POLICY IF EXISTS "Enable insert access for all users" ON public.memories;
DROP POLICY IF EXISTS "Enable update access for all users" ON public.memories;
DROP POLICY IF EXISTS "Enable delete access for all users" ON public.memories;
