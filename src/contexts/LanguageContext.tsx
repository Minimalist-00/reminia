"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '@/utils/supabase/client';
import enTranslations from '@/locales/en.json';
import { useProfile } from '@/hooks/useProfile';

type Language = 'ja' | 'en';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (text: string, count?: number) => string;
  isReady: boolean;
}

const LanguageContext = createContext<LanguageContextType>({
  language: 'en',
  setLanguage: () => {},
  t: (text) => text,
  isReady: false,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>('en');
  const [isReady, setIsReady] = useState(false);

  const { profile } = useProfile();

  useEffect(() => {
    // 1. ローカルストレージから取得
    const storedLang = localStorage.getItem('reminia_language') as Language;
    let initialLang: Language = 'en';
    if (storedLang === 'ja' || storedLang === 'en') {
      initialLang = storedLang;
    } else if (typeof navigator !== 'undefined') {
      // ユーザーが明示的に設定していない場合はブラウザの言語を使用
      const browserLang = navigator.language;
      if (browserLang && browserLang.toLowerCase().startsWith('ja')) {
        initialLang = 'ja';
      }
    }
    
    // プロファイルがロードされていて、DBに言語設定がある場合はそちらを優先して同期
    if (profile?.language) {
      if (profile.language !== language) {
        localStorage.setItem('reminia_language', profile.language);
        document.cookie = `reminia_language=${profile.language}; path=/; max-age=31536000`;
        setLanguageState(profile.language as Language);
      }
      setIsReady(true);
    } else {
      // プロファイルがない（またはロード中）場合はローカルの値をセット
      if (language !== initialLang) {
        setLanguageState(initialLang);
      }
      // もしDBから言語設定が存在しないゲストユーザー等の場合、isReadyをtrueにする
      if (profile === null || storedLang) {
         setIsReady(true);
      }
    }
  }, [profile?.language]);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('reminia_language', lang);
  }, []);

  const t = useCallback((text: string, count?: number): string => {
    if (language === 'en') {
      const translations: Record<string, string> = enTranslations;
      let translated = translations[text] || text;
      
      if (count !== undefined) {
        if (text === '人') {
          translated = count <= 1 ? 'person' : 'people';
        } else if (text === '件') {
          translated = count <= 1 ? 'memory' : 'memories';
        }
      }
      return translated;
    }
    return text;
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, isReady }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => useContext(LanguageContext);
