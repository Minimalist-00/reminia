"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '@/utils/supabase/client';
import enTranslations from '@/locales/en.json';

type Language = 'ja' | 'en';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (text: string, count?: number) => string;
  isReady: boolean;
}

const LanguageContext = createContext<LanguageContextType>({
  language: 'ja',
  setLanguage: () => {},
  t: (text) => text,
  isReady: false,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>('ja');
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    // 1. ローカルストレージから取得
    const storedLang = localStorage.getItem('reminia_language') as Language;
    let initialLang: Language = 'ja';
    if (storedLang === 'ja' || storedLang === 'en') {
      initialLang = storedLang;
    } else if (typeof navigator !== 'undefined') {
      // ユーザーが明示的に設定していない場合はブラウザの言語を使用
      const browserLang = navigator.language;
      if (browserLang && !browserLang.toLowerCase().startsWith('ja')) {
        initialLang = 'en';
      }
    }
    setLanguageState(initialLang);

    // 2. ログイン状態を確認し、DBから最新の言語を取得して同期
    const fetchLanguageFromDB = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          setIsReady(true);
          return;
        }

        const { data } = await supabase
          .from('profiles')
          .select('language')
          .eq('id', session.user.id)
          .maybeSingle();

        if (data && data.language) {
          if (data.language !== storedLang) {
            localStorage.setItem('reminia_language', data.language);
            setLanguageState(data.language as Language);
          }
        }
      } catch (e) {
        console.error('Error fetching language from DB:', e);
      } finally {
        setIsReady(true);
      }
    };

    fetchLanguageFromDB();
  }, []);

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
