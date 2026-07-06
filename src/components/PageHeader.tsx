"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';

interface PageHeaderProps {
  title: string;
  backHref?: string;
  leftElement?: React.ReactNode;
  rightElement?: React.ReactNode;
  onTitleClick?: () => void;
  className?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, backHref, leftElement, rightElement, onTitleClick, className = '' }) => {
  const pathname = usePathname();
  const isHomePage = pathname === '/';

  return (
    <header className={`sticky top-0 z-50 w-full bg-white dark:bg-[#121212] min-h-[60px] flex justify-center ${className}`}>
      <div className="w-full max-w-5xl px-6 py-2 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {backHref && (
            <Link href={backHref} className="flex items-center justify-center w-10 h-10 -ml-2">
              <Button variant="icon" className="w-10 h-10 !p-0">
                <Icon name="arrow_back" />
              </Button>
            </Link>
          )}
          <div 
            className={`flex items-center gap-3 ${onTitleClick ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''}`}
            onClick={onTitleClick}
          >
            {leftElement}
            <h1 className="text-xl font-bold truncate">{title}</h1>
          </div>
        </div>
        {(rightElement || !isHomePage) && (
          <div className="flex items-center gap-2">
            {!isHomePage && (
              <Link href="/">
                <Button variant="icon" className="w-10 h-10 !p-0" title="ホーム">
                  <Icon name="home" />
                </Button>
              </Link>
            )}
            {rightElement}
          </div>
        )}
      </div>
    </header>
  );
};
