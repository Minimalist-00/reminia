"use client";

import { useEffect, useRef } from 'react';
import { supabase } from '@/utils/supabase/client';
import { toast } from 'sonner';
import { useLanguage } from '@/contexts/LanguageContext';
import { useRouter, usePathname } from 'next/navigation';

export function AuthListener() {
  const { t } = useLanguage();
  const router = useRouter();
  const pathname = usePathname();
  const processedRef = useRef(false);

  useEffect(() => {
    router.prefetch?.('/');

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session) {
        
        // ログイン時にプロフィール設定を取得して同期する（非ブロッキング）
        (async () => {
          try {
            const { data } = await supabase
              .from('profiles')
              .select('theme, language')
              .eq('id', session.user.id)
              .maybeSingle();

            if (data) {
              if (data.theme) {
                localStorage.setItem('reminia_theme', data.theme);
                document.cookie = `reminia_theme=${data.theme}; path=/; max-age=31536000`;
                if (data.theme === 'dark') {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.remove('dark');
                }
              }
              if (data.language) {
                localStorage.setItem('reminia_language', data.language);
                document.cookie = `reminia_language=${data.language}; path=/; max-age=31536000`;
              }
            }
          } catch (e) {
            console.error('Error syncing profile settings on login:', e);
          }
        })();

        if (processedRef.current) return;
        
        const intent = typeof window !== 'undefined' ? window.localStorage.getItem('oauth_intent') : null;
        
        if (intent) {
          processedRef.current = true;
          const isOAuth = session.user.app_metadata?.provider !== 'email';
          
          if (isOAuth) {
            const isNewUser = Date.now() - new Date(session.user.created_at).getTime() < 15000;
            
            if (isNewUser) {
              toast.success(t('登録完了'), { description: t('新しいアカウントを作成しました。Reminiaへようこそ！') });
            } else {
              toast.success(t('成功'), { description: t('ログインしました。') });
            }
          }
          
          if (typeof window !== 'undefined') {
            window.localStorage.removeItem('oauth_intent');
          }

          if (pathname === '/login' || pathname === '/signup') {
            router.push('/');
          }
        } else {
          // intentがない場合でも、現在login/signupページにいるならリダイレクトする
          if (pathname === '/login' || pathname === '/signup') {
            processedRef.current = true;
            router.push('/');
          }
        }
      } else if (event === 'SIGNED_OUT') {
        processedRef.current = false;
        // ログアウト時にCookieをクリア
        document.cookie = 'reminia_theme=; path=/; max-age=0';
        document.cookie = 'reminia_language=; path=/; max-age=0';
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [t, router, pathname]);

  return null;
}
