"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon } from '@/components/Icon';
import { useLanguage } from '@/contexts/LanguageContext';
import { useProfile } from '@/hooks/useProfile';

export const AppNavigation: React.FC = () => {
  const pathname = usePathname();
  const { t } = useLanguage();
  const { profile } = useProfile();

  // ログイン画面などの認証前ページではナビゲーションを表示しない
  if (['/login', '/signup', '/update-password'].includes(pathname)) {
    return null;
  }

  const navItems = [
    {
      id: 'people',
      href: '/',
      icon: 'groups',
      label: t('人一覧'),
      match: (path: string) => path === '/' || (path.startsWith('/person/') && !path.startsWith('/person/bulk-add')),
    },
    {
      id: 'memories',
      href: '/memories',
      icon: 'photo_album',
      label: t('思い出'),
      match: (path: string) => path.startsWith('/memories') || path.startsWith('/memory/'),
    },
    {
      id: 'settings',
      href: '/settings',
      icon: 'settings',
      label: 'You', // YouTubeライクに 'You' を表示
      match: (path: string) => path.startsWith('/settings'),
    }
  ];

  return (
    <>
      {/* モバイル用ボトムナビゲーション (md未満) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--background)] border-t border-black/5 dark:border-white/5 pb-safe">
        <div className="flex items-center justify-around h-16 px-4">
          {navItems.map((item) => {
            const isActive = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center w-full h-full gap-1 transition-colors ${
                  isActive ? 'text-[var(--foreground)] dark:text-white' : 'text-[var(--foreground)]/50 dark:text-white/50 hover:text-[var(--foreground)]/80 dark:hover:text-white/80'
                }`}
              >
                <div className="flex items-center justify-center w-12 h-8">
                  {item.id === 'settings' && profile?.avatar_url ? (
                    <img src={profile.avatar_url} alt="You" className={`w-6 h-6 rounded-full object-cover ${isActive ? 'ring-2 ring-[var(--foreground)] dark:ring-white' : ''}`} />
                  ) : (
                    <Icon name={item.icon} size={24} />
                  )}
                </div>
                <span className="text-[10px] font-bold">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* PC用サイドバー (md以上) */}
      <div className="hidden md:flex fixed top-0 left-0 bottom-0 w-[88px] z-40 bg-[var(--background)] border-r border-black/5 dark:border-white/5 flex-col items-center py-6">
        <Link href="/" className="mb-8 hover:opacity-80 transition-opacity">
          <img src="/icon.png" alt="Reminia Logo" className="w-10 h-10 rounded-xl shadow-sm" />
        </Link>
        <div className="flex flex-col gap-4 w-full px-4">
          {navItems.map((item) => {
            const isActive = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center py-3 rounded-2xl gap-1.5 transition-all ${
                  isActive 
                    ? 'text-[var(--foreground)] dark:text-white bg-[var(--foreground)]/5 dark:bg-white/10' 
                    : 'text-[var(--foreground)]/50 dark:text-white/50 hover:bg-[var(--foreground)]/5 dark:hover:bg-white/10 hover:text-[var(--foreground)] dark:hover:text-white/80'
                }`}
                title={item.label}
              >
                {item.id === 'settings' && profile?.avatar_url ? (
                  <img src={profile.avatar_url} alt="You" className={`w-7 h-7 rounded-full object-cover ${isActive ? 'ring-2 ring-[var(--foreground)] dark:ring-white' : ''}`} />
                ) : (
                  <Icon name={item.icon} size={28} />
                )}
                <span className="text-[11px] font-bold">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </>
  );
};
