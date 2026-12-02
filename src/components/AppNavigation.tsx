"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon } from '@/components/Icon';
import { useLanguage } from '@/contexts/LanguageContext';
import { useProfile } from '@/hooks/useProfile';
import { FeedbackModal } from '@/components/FeedbackModal';
import { TutorialModal } from '@/components/TutorialModal';

export const AppNavigation: React.FC = () => {
  const pathname = usePathname();
  const { t } = useLanguage();
  const { profile } = useProfile();
  
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [isTutorialModalOpen, setIsTutorialModalOpen] = useState(false);

  // ログイン画面やLPなどのページではナビゲーションを表示しない
  if (['/', '/login', '/signup', '/update-password'].includes(pathname)) {
    return null;
  }

  // 追加・編集系ページではモバイルのボトムナビゲーションを隠す
  const isAddOrEditPage = 
    pathname.includes('/add') || 
    pathname.includes('/edit') || 
    pathname.includes('/bulk-add');


  const navItems = [
    {
      id: 'people',
      href: '/app',
      icon: 'groups',
      label: t('人一覧'),
      match: (path: string) => path === '/app' || (path.startsWith('/person/') && !path.startsWith('/person/bulk-add')),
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
      {/* 全画面共通トップ右ナビゲーション */}
      <div className="flex fixed top-0 left-0 right-0 z-[45] pointer-events-none w-full justify-center">
        <div className="w-full max-w-5xl px-6 h-[56px] flex items-center justify-end pointer-events-none">
          <div className="flex items-center gap-1 pointer-events-auto">
            <div className="hidden md:flex items-center gap-1">
              <Link href="/app" prefetch={true} className={`btn-icon w-10 h-10 ${pathname === '/app' ? 'btn-icon-active' : 'text-foreground opacity-60 hover:opacity-100 transition-opacity'}`} aria-label={t('人一覧')}>
                <Icon name="groups" size={24} />
              </Link>
              <Link href="/memories" prefetch={true} className={`btn-icon w-10 h-10 ${pathname.startsWith('/memories') || pathname.startsWith('/memory/') ? 'btn-icon-active' : 'text-foreground opacity-60 hover:opacity-100 transition-opacity'}`} aria-label={t('アルバム')}>
                <Icon name="photo_album" size={24} />
              </Link>
            </div>

            {/* 一時的に使い方（ヘルプ）モーダルを非表示
            <button 
              className="btn-icon text-foreground opacity-60 hover:opacity-100 transition-opacity w-10 h-10"
              onClick={() => setIsTutorialModalOpen(true)}
              aria-label={t('ヘルプ')}
            >
              <Icon name="lightbulb" size={24} />
            </button>
            */}
            {/* 一時的にフィードバック機能を非表示
            <button 
              className="btn-icon text-foreground opacity-60 hover:opacity-100 transition-opacity w-10 h-10"
              onClick={() => setIsFeedbackModalOpen(true)}
              aria-label={t('フィードバックを送信')}
            >
              <Icon name="mail" size={24} />
            </button>
            */}

            <div className="hidden md:flex items-center gap-1">
              <Link href="/settings" prefetch={true} className={`btn-icon -mr-2 w-10 h-10 ${pathname.startsWith('/settings') ? 'btn-icon-active' : 'text-foreground opacity-60 hover:opacity-100 transition-opacity'}`} aria-label={t('設定')}>
                <div className={`w-6 h-6 rounded-full overflow-hidden flex items-center justify-center ${pathname.startsWith('/settings') ? 'ring-2 ring-[var(--foreground)] dark:ring-white' : ''}`}>
                  {profile?.avatar_url ? (
                    <img src={profile.avatar_url} alt="You" className="w-full h-full object-cover" />
                  ) : (
                    <Icon name="settings" size={24} />
                  )}
                </div>
              </Link>
            </div>
          </div>
        </div>
      </div>

    {/* モバイル用ボトムナビゲーション (md未満) */}
      {!isAddOrEditPage && (
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--background)] border-t border-black/5 dark:border-white/5 bottom-nav-wrapper">
          <div className="flex items-center justify-around h-14 px-2">
            {navItems.map((item) => {
              const isActive = item.match(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={true}
                  className={`flex flex-col items-center justify-center w-full h-full gap-0.5 transition-colors ${
                    isActive ? 'text-[var(--foreground)] dark:text-white' : 'text-[var(--foreground)]/50 dark:text-white/50 hover:text-[var(--foreground)]/80 dark:hover:text-white/80'
                  }`}
                >
                  <div className="flex items-center justify-center w-12 h-7 mt-1">
                    <div className={`flex items-center justify-center w-6 h-6 rounded-full overflow-hidden ${item.id === 'settings' && isActive ? 'ring-2 ring-[var(--foreground)] dark:ring-white' : ''}`}>
                      {item.id === 'settings' && profile?.avatar_url ? (
                        <img src={profile.avatar_url} alt="You" className="w-full h-full object-cover" />
                      ) : (
                        <Icon name={item.icon} size={24} />
                      )}
                    </div>
                  </div>
                  <span className="text-[10px] font-bold mb-1">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      <FeedbackModal isOpen={isFeedbackModalOpen} onClose={() => setIsFeedbackModalOpen(false)} />
      {/* 一時的に使い方（ヘルプ）モーダルを非表示
      <TutorialModal isOpen={isTutorialModalOpen} onClose={() => setIsTutorialModalOpen(false)} />
      */}
    </>
  );
};

