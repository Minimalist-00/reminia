"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/utils/supabase/client';
import { Input } from '@/components/Input';
import { Icon } from '@/components/Icon';
import { toast } from 'sonner';
import { useLanguage } from '@/contexts/LanguageContext';
import { PageContainer } from '@/components/PageContainer';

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
      
      const currentTheme = (data && data.theme) 
        ? data.theme 
        : (document.documentElement.classList.contains('dark') ? 'dark' : 'light');

      setTheme(currentTheme);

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
  }, []);

  const handleSave = async () => {
    if (!userId) return;
    setSaving(true);
    const { error } = await supabase
      .from('profiles')
      .upsert({
        id: userId,
        birth_date: birthDate || null,
        theme,
        language,
      });
      
    if (error) {
      toast.error(t('エラー'), { description: error.message });
    } else {
      toast.success(t('保存しました'), { description: t('設定を更新しました') });
      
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
    if (newTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const headerProps = {
    title: "Timeless Encounters",
    onTitleClick: () => router.push('/'),
    headerLeftElement: (
      <div className="flex items-center justify-center w-10 h-10 -ml-2">
        <img src="/icon.png" alt="Timeless Encounters Logo" className="w-8 h-8 rounded-lg shadow-sm" />
      </div>
    ),
    headerRightElement: (
      <div className="btn-icon btn-icon-settings -mr-2 opacity-40 cursor-default pointer-events-none">
        <Icon name="settings" size={24} />
      </div>
    ),
  };

  if (loading) {
    return (
      <PageContainer isWide={true} {...headerProps}>
        <div className="settings-page-title">
          <Icon name="settings" size={26} className="settings-page-title-icon" />
          <h1 className="settings-page-title-text">{t('設定')}</h1>
        </div>
        <div className="flex-1 flex items-center justify-center h-[calc(100vh-180px)]">
          <div className="opacity-40 text-base">{t('読み込み中...')}</div>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer isWide={true} {...headerProps}>
      {/* ページタイトル */}
      <div className="settings-page-title">
        <Icon name="settings" size={26} className="settings-page-title-icon" />
        <h1 className="settings-page-title-text">{t('設定')}</h1>
      </div>

      <div className="settings-content">

        {/* プロフィールカード */}
        <div className="settings-card">
          <h2 className="settings-card-title">{t('プロフィール')}</h2>
          <div className="settings-card-divider" />
          <div className="settings-field-group">
            <label className="settings-field-label">{t('生年月日')}</label>
            <div className="settings-input">
              <Input
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* アプリ設定カード */}
        <div className="settings-card">
          <h2 className="settings-card-title">{t('アプリ設定')}</h2>
          <div className="settings-card-divider" />

          <div className="settings-field-group">
            <label className="settings-field-label">{t('テーマ')}</label>
            <select
              className="settings-select"
              value={theme}
              onChange={handleThemeChange}
            >
              <option value="light">{t('ライトモード')}</option>
              <option value="dark">{t('ダークモード')}</option>
            </select>
          </div>

          <div className="settings-field-group">
            <label className="settings-field-label">{t('言語')}</label>
            <select
              className="settings-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value as 'ja' | 'en')}
            >
              <option value="ja">{t('日本語')}</option>
              <option value="en">{t('English')}</option>
            </select>
          </div>
        </div>

        {/* ボタン群 */}
        <div className="settings-actions">
          <button
            className="settings-btn-save"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? t('保存中...') : t('設定を保存')}
          </button>

          <button
            className="settings-btn-logout"
            onClick={handleLogout}
          >
            {t('ログアウト')}
          </button>
        </div>

      </div>
    </PageContainer>
  );
}
