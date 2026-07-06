"use client";

import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Input } from '@/components/Input';
import { toast } from 'sonner';
import { supabase } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';
import React, { useState, useEffect } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';

export default function UpdatePasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { t } = useLanguage();

  useEffect(() => {
    // ページロード時にユーザーセッションを確認
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error(t('エラー'), { description: t('ログインが必要です') });
        router.push('/login');
      }
    };
    checkSession();
  }, [router, t]);

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error(t('エラー'), { description: t('※パスワードは6文字以上で入力してください') });
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    
    if (error) {
      toast.error(t('エラー'), { description: t('パスワードの更新に失敗しました') });
      console.error(error);
    } else {
      toast.success(t('成功'), { description: t('パスワードを更新しました') });
      router.push('/settings');
      router.refresh();
    }
    setLoading(false);
  };

  const handlePasswordKeyDown = async (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.altKey) {
      if (e.code === 'KeyV' || e.key === 'v' || e.key === 'V' || e.key === '√') {
        e.preventDefault();
        try {
          const text = await navigator.clipboard.readText();
          setPassword(text);
        } catch (err) {
          console.error('Failed to read clipboard:', err);
        }
      } else {
        e.preventDefault();
      }
    }
  };

  return (
    <div className="flex flex-col flex-1 p-6 items-center justify-center relative min-h-[80vh]">
      <div className="w-full max-w-sm flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4">

        <div className="text-center flex flex-col gap-2">
          <div className="w-16 h-16 mx-auto bg-green-100 dark:bg-green-900/30 text-[var(--primary)] rounded-full flex items-center justify-center mb-2 shadow-sm">
            <Icon name="lock_reset" size={32} />
          </div>
          <h1 className="text-2xl font-bold">{t('パスワードの変更')}</h1>
          <p className="text-sm text-gray-500">{t('新しいパスワードを入力してください')}</p>
        </div>

        <form onSubmit={handleUpdatePassword} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <Input
              label={t('新しいパスワード')}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={handlePasswordKeyDown}
              showTogglePassword
              required
              placeholder="••••••••"
            />
            <p className="text-xs text-gray-500">{t('※パスワードは6文字以上で入力してください')}</p>
          </div>

          <div className="flex flex-col gap-3 mt-4">
            <Button type="submit" variant="primary" disabled={loading} className="w-full justify-center py-3">
              {loading ? t('更新中...') : t('パスワードを更新する')}
            </Button>
            <button
              type="button"
              onClick={() => router.push('/settings')}
              disabled={loading}
              className="w-full justify-center py-3 rounded-2xl font-bold transition-all bg-white dark:bg-neutral-800 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-white/10 hover:-translate-y-0.5 hover:shadow-md disabled:opacity-50 disabled:transform-none"
            >
              {t('キャンセル')}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
