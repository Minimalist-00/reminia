"use client";

import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { BetaBadge } from '@/components/BetaBadge';
import { Input } from '@/components/Input';
import { SocialAuth } from '@/components/SocialAuth';
import { toast } from 'sonner';
import { supabase } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import React, { useState, useEffect } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { PasswordResetModal } from '@/components/PasswordResetModal';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const { t, language, setLanguage, isReady } = useLanguage();

  useEffect(() => {
    router.prefetch?.('/');
  }, [router]);

  useEffect(() => {
    if (!isReady) return;

    const hash = window.location.hash;
    const search = window.location.search;
    const urlParams = new URLSearchParams(search);
    const code = urlParams.get('code');
    const error = urlParams.get('error');
    const errorDescription = urlParams.get('error_description');

    if (error) {
      toast.error(t('エラー'), { description: errorDescription || error });
    } else if (code || (hash && hash.includes('type=signup'))) {
      toast.success(t('認証が完了しました'), { description: t('ログインしています...') });
      setLoading(true);
    }
  }, [isReady, t]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      toast.error(t('エラー'), { description: error.message });
      setLoading(false);
    } else {
      toast.success(t('成功'), { description: t('ログインしました。') });
      router.push('/');
    }
  };

  const handlePasswordKeyDown = async (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Alt/Option キーが押されている場合の制御
    if (e.altKey) {
      // option + V (Alt + V) での貼り付けをサポート (Macのセキュア入力対策)
      if (e.code === 'KeyV' || e.key === 'v' || e.key === 'V' || e.key === '√') {
        e.preventDefault();
        try {
          const text = await navigator.clipboard.readText();
          setPassword(text);
        } catch (err) {
          console.error('Failed to read clipboard:', err);
        }
      } else {
        // それ以外の option+キー による特殊文字入力 (µ˚ƒøåßなど) をブロック
        e.preventDefault();
      }
    }
  };

  return (
    <div className="flex flex-col flex-1 p-6 items-center justify-center relative min-h-[80vh]">

      <div className="w-full max-w-sm flex flex-col animate-in fade-in slide-in-from-bottom-4">

        <div className="text-center flex flex-col gap-2 mb-8">
          <div className="w-16 h-16 mx-auto bg-green-100 dark:bg-green-900/30 text-[var(--primary)] rounded-full flex items-center justify-center mb-2 shadow-sm">
            <Icon name="login" size={32} />
          </div>
          <h1 className="text-2xl font-bold flex items-center justify-center">
            Reminia
            <BetaBadge className="translate-y-[2px]" />
          </h1>
          <h2 className="text-xl font-bold mt-2">{t('ログイン')}</h2>
          <p className="text-sm text-gray-500 mt-1">{t('人生の旅路で出会った人々との記憶を、自分だけで振り返るための心のアルバム')}</p>
        </div>

        <div className="flex flex-col gap-6">
          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <Input
              label={t('メールアドレス')}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
            />
            <div className="flex flex-col gap-1">
              <Input
                label={t('パスワード')}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={handlePasswordKeyDown}
                showTogglePassword
                required
                placeholder="••••••••"
              />
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1 mt-1">
                <p className="text-xs text-gray-500">{t('※パスワードは6文字以上で入力してください')}</p>
                <button
                  type="button"
                  onClick={() => setIsResetModalOpen(true)}
                  className="text-xs text-[var(--foreground)] font-bold transition-opacity hover:underline hover:opacity-80 self-end sm:self-auto"
                >
                  {t('パスワードを忘れた方はこちら')}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-4 mt-2">
              <Button type="submit" variant="primary" disabled={loading} className="w-full justify-center py-3 flex items-center gap-2">
                {loading && <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>}
                {loading ? t('ログイン中...') : t('ログイン')}
              </Button>
            </div>
          </form>

          <div className="flex items-center gap-4">
            <div className="h-px bg-gray-200 dark:bg-white/10 flex-1"></div>
            <span className="text-xs text-gray-500 font-medium">{t('または')}</span>
            <div className="h-px bg-gray-200 dark:bg-white/10 flex-1"></div>
          </div>

          <SocialAuth mode="login" />
        </div>

        <div className="flex flex-col items-center gap-6 mt-10">
          <div className="text-center text-sm text-gray-500 dark:text-gray-400">
            {t('まだアカウントを作っていない？')}{' '}
            <Link href="/signup" className="text-[var(--foreground)] font-bold transition-opacity hover:underline hover:opacity-80">
              {t('会員登録')}
            </Link>
          </div>

          {/* 言語切り替えトグル */}
          <div className="flex justify-center animate-in fade-in">
            <div className="flex items-center gap-1 bg-white/50 dark:bg-black/50 backdrop-blur-md rounded-full p-1 border border-gray-200 dark:border-white/10 shadow-sm">
              <button
                type="button"
                onClick={() => setLanguage('ja')}
                className={`px-4 py-1.5 text-xs font-semibold rounded-full transition-all duration-200 ${language === 'ja' ? 'bg-white dark:bg-neutral-800 shadow-sm text-gray-900 dark:text-white' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'}`}
              >
                JP
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-4 py-1.5 text-xs font-semibold rounded-full transition-all duration-200 ${language === 'en' ? 'bg-white dark:bg-neutral-800 shadow-sm text-gray-900 dark:text-white' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'}`}
              >
                EN
              </button>
            </div>
          </div>
        </div>

      </div>

      <PasswordResetModal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        initialEmail={email}
      />
    </div>
  );
}
