"use client";

import React, { useEffect } from 'react';
import { useProfile } from '@/hooks/useProfile';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { profile } = useProfile();

  useEffect(() => {
    const updateThemeColor = (isDark: boolean) => {
      let metaThemeColor = document.querySelector('meta[name="theme-color"]');
      if (!metaThemeColor) {
        metaThemeColor = document.createElement('meta');
        metaThemeColor.setAttribute('name', 'theme-color');
        document.head.appendChild(metaThemeColor);
      }
      metaThemeColor.setAttribute('content', isDark ? '#0f0f0f' : '#ffffff');
    };

    // 1. プロファイルがある場合はそちらを優先、なければローカルストレージから適用
    const storedTheme = localStorage.getItem('reminia_theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    // プロファイルのテーマがある場合は優先
    const effectiveTheme = profile?.theme || storedTheme;
    const isDark = effectiveTheme === 'dark' || (!effectiveTheme && prefersDark);

    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    updateThemeColor(isDark);
    
    // プロファイルからテーマを取得した場合は localStorage 等も更新しておく
    if (profile?.theme && profile.theme !== storedTheme) {
      localStorage.setItem('reminia_theme', profile.theme);
      document.cookie = `reminia_theme=${profile.theme}; path=/; max-age=31536000`;
    }

    // 2. テーマ変更の監視（手動切り替え対応）
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.attributeName === 'class') {
          const isNowDark = document.documentElement.classList.contains('dark');
          updateThemeColor(isNowDark);
        }
      });
    });

    observer.observe(document.documentElement, { attributes: true });

    return () => observer.disconnect();
  }, []);

  return <>{children}</>;
}
