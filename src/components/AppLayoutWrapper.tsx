"use client";

import React from 'react';
import { usePathname } from 'next/navigation';

export const AppLayoutWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();
  
  // ナビゲーションが表示されないページ
  const isAuthPage = ['/login', '/signup', '/update-password'].includes(pathname);

  return (
    <div className={`w-full min-h-screen flex flex-col relative ${isAuthPage ? '' : 'md:pl-[88px] pb-16 md:pb-0'}`}>
      {children}
    </div>
  );
};
