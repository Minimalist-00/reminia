"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/utils/supabase/client';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { toast } from 'sonner';
import Link from 'next/link';
import { useLanguage } from '@/contexts/LanguageContext';

export default function SettingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [birthDate, setBirthDate] = useState('');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const { language, setLanguage, t } = useLanguage();
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push('/login');
        return;
      }
      
      setUserId(session.user.id);
      
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .maybeSingle();
        
      if (data && !error) {
        setBirthDate(data.birth_date || '');
        if (data.language) setLanguage(data.language as 'ja' | 'en');
      }
      
      // DBに値があればそれを優先し、なければ現在のUI状態(classList)に合わせる
      const currentTheme = (data && data.theme) 
        ? data.theme 
        : (document.documentElement.classList.contains('dark') ? 'dark' : 'light');

      setTheme(currentTheme);

      // 即座にテーマを適用
      if (currentTheme === 'dark') {
        document.documentElement.classList.add('dark');
        localStorage.setItem('timeless_theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('timeless_theme', 'light');
      }
      
      setLoading(false);
    };
    
    fetchProfile();
  }, [router]);

  const handleSave = async () => {
    if (!userId) return;
    setSaving(true);
    
    const { error } = await supabase
      .from('profiles')
      .update({
        birth_date: birthDate || null,
        theme,
        language,
      })
      .eq('id', userId);
      
    if (error) {
      toast.error(t('エラー'), { description: error.message });
    } else {
      toast.success(t('保存しました'), { description: t('設定を更新しました') });
      
      // 即座にテーマを適用
      if (theme === 'dark') {
        document.documentElement.classList.add('dark');
        localStorage.setItem('timeless_theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('timeless_theme', 'light');
      }
    }
    setSaving(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  };

  const handleThemeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newTheme = e.target.value as 'light' | 'dark';
    setTheme(newTheme);
    // 即座に見た目だけ適用（DB保存は「設定を保存」ボタン押下時）
    if (newTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col min-h-screen">
        <header className="sticky top-0 z-30 bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md border-b border-black/5 dark:border-white/5 px-4 py-3 flex items-center gap-3">
          <Link href="/" className="p-2 -ml-2 rounded-full hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
            <Icon name="arrow_back" size={24} />
          </Link>
          <h1 className="text-xl font-bold flex-1">{t('設定')}</h1>
        </header>
        <div className="flex-1 p-6 flex items-center justify-center h-[calc(100vh-60px)]">
          <div className="opacity-50 text-lg">{t('読み込み中...')}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md border-b border-black/5 dark:border-white/5 px-4 py-3 flex items-center gap-3">
        <Link href="/" className="p-2 -ml-2 rounded-full hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
          <Icon name="arrow_back" size={24} />
        </Link>
        <h1 className="text-xl font-bold flex-1">{t('設定')}</h1>
      </header>

      <div className="p-4 flex flex-col gap-6 animate-in fade-in">
        
        <div className="card-container no-hover p-5 flex flex-col gap-5">
          <h2 className="font-bold border-b border-gray-100 dark:border-gray-800 pb-2">{t('プロフィール')}</h2>
          
          <Input
            label={t('生年月日')}
            type="date"
            value={birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
          />
        </div>

        <div className="card-container no-hover p-5 flex flex-col gap-5">
          <h2 className="font-bold border-b border-gray-100 dark:border-gray-800 pb-2">{t('アプリ設定')}</h2>
          
          <div className="flex flex-col gap-2">
            <label className="text-sm font-bold ml-1">{t('テーマ')}</label>
            <select
              className="filter-select text-base px-3 py-3 w-full !bg-white/50 dark:!bg-black/20 rounded-xl"
              value={theme}
              onChange={handleThemeChange}
            >
              <option value="light">{t('ライトモード')}</option>
              <option value="dark">{t('ダークモード')}</option>
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-bold ml-1">{t('言語')}</label>
            <select
              className="filter-select text-base px-3 py-3 w-full !bg-white/50 dark:!bg-black/20 rounded-xl"
              value={language}
              onChange={(e) => setLanguage(e.target.value as 'ja' | 'en')}
            >
              <option value="ja">{t('日本語')}</option>
              <option value="en">{t('English')}</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-3 mt-4">
          <Button variant="primary" className="w-full py-4 text-lg justify-center" onClick={handleSave} disabled={saving}>
            {saving ? t('保存中...') : t('設定を保存')}
          </Button>
          
          <Button variant="danger" className="w-full py-4 text-lg justify-center mt-8" onClick={handleLogout}>
            {t('ログアウト')}
          </Button>
        </div>

      </div>
    </div>
  );
}
