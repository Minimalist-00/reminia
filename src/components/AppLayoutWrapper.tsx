"use client";

import React from 'react';
import { usePathname } from 'next/navigation';

export const AppLayoutWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();
  
  // ナビゲーションが表示されないページ (LPや認証ページ)
  const isNoNavPage = ['/', '/login', '/signup', '/update-password'].includes(pathname);

  // 追加・編集系ページではモバイルのボトムナビゲーションを隠すため、パディングを調整
  const isAddOrEditPage = 
    pathname.includes('/add') || 
    pathname.includes('/edit') || 
    pathname.includes('/bulk-add');

  const shouldHaveNavPadding = !isNoNavPage && !isAddOrEditPage;

  return (
    <div className={`w-full min-h-screen flex flex-col relative ${shouldHaveNavPadding ? 'layout-with-nav' : ''}`}>
      {children}
    </div>
  );
};

