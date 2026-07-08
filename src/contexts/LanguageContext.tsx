"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '@/utils/supabase/client';
import enTranslations from '@/locales/en.json';

type Language = 'ja' | 'en';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (text: string, count?: number) => string;
}

const LanguageContext = createContext<LanguageContextType>({
  language: 'ja',
  setLanguage: () => {},
  t: (text) => text,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>('ja');

  useEffect(() => {
    // 1. ローカルストレージから取得
    const storedLang = localStorage.getItem('timeless_language') as Language;
    if (storedLang === 'ja' || storedLang === 'en') {
      setLanguageState(storedLang);
    } else if (typeof navigator !== 'undefined') {
      // ユーザーが明示的に設定していない場合はブラウザの言語を使用
      const browserLang = navigator.language;
      if (browserLang && !browserLang.toLowerCase().startsWith('ja')) {
        setLanguageState('en');
      }
    }

    // 2. ログイン状態を確認し、DBから最新の言語を取得して同期
    const fetchLanguageFromDB = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const { data } = await supabase
        .from('profiles')
        .select('language')
        .eq('id', session.user.id)
        .maybeSingle();

      if (data && data.language) {
        if (data.language !== storedLang) {
          localStorage.setItem('timeless_language', data.language);
          setLanguageState(data.language as Language);
        }
      }
    };

    fetchLanguageFromDB();
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('timeless_language', lang);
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
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => useContext(LanguageContext);
