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
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session) {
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
            router.refresh();
          }
        } else {
          // intentがない場合でも、現在login/signupページにいるならリダイレクトする
          if (pathname === '/login' || pathname === '/signup') {
            router.push('/');
            router.refresh();
          }
        }
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [t, router, pathname]);

  return null;
}
