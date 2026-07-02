"use client";

import React, { useEffect } from 'react';
import { supabase } from '@/utils/supabase/client';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // 1. まずローカルストレージから即座に適用（ちらつき防止）
    const storedTheme = localStorage.getItem('timeless_theme');
    if (storedTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else if (storedTheme === 'light') {
      document.documentElement.classList.remove('dark');
    }

    // 2. ログイン状態を確認し、DBから最新のテーマを取得して同期
    const fetchThemeFromDB = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const { data } = await supabase
        .from('profiles')
        .select('theme')
        .eq('id', session.user.id)
        .maybeSingle();

      if (data && data.theme) {
        if (data.theme !== storedTheme) {
          localStorage.setItem('timeless_theme', data.theme);
          if (data.theme === 'dark') {
            document.documentElement.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
          }
        }
      }
    };

    fetchThemeFromDB();
  }, []);

  return <>{children}</>;
}
