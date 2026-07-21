"use client";

import React from 'react';
import { usePathname } from 'next/navigation';

export const AppLayoutWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();
  
  // ナビゲーションが表示されないページ (LPや認証ページ)
  const isNoNavPage = ['/', '/login', '/signup', '/update-password'].includes(pathname);

  return (
    <div className={`w-full min-h-screen flex flex-col relative ${isNoNavPage ? '' : 'layout-with-nav'}`}>
      {children}
    </div>
  );
};
