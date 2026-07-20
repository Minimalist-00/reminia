"use client";

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';

interface PageHeaderProps {
  title: string;
  backHref?: string;
  onBack?: () => void;
  leftElement?: React.ReactNode;
  rightElement?: React.ReactNode;
  onTitleClick?: () => void;
  className?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, backHref, onBack, leftElement, rightElement, onTitleClick, className = '' }) => {
  const router = useRouter();
  
  return (
    <>
      <header className={`fixed top-0 left-0 md:left-[88px] right-0 z-40 w-full bg-white dark:bg-[#0f0f0f] min-h-[56px] flex justify-center border-b border-black/5 dark:border-white/5 ${className}`}>
        <div className="w-full max-w-5xl px-6 py-2 flex items-center justify-between min-w-0">
          <div className="flex items-center gap-3 min-w-0">
            {(backHref || onBack) && (
              <Button
                variant="icon"
                onClick={(e) => {
                  e.preventDefault();
                  if (onBack) {
                    onBack();
                  } else if (backHref) {
                    router.push(backHref);
                  }
                }}
                className="flex items-center justify-center w-10 h-10 -ml-2 shrink-0 cursor-pointer !p-0"
                tabIndex={-1}
              >
                <Icon name="arrow_back" />
              </Button>
            )}
            <div 
              className={`flex items-center gap-3 min-w-0 ${onTitleClick ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''}`}
              onClick={onTitleClick}
            >
              {leftElement}
              <h1 className={`text-xl font-bold truncate ${title === 'Reminia' ? 'hidden sm:block' : ''}`}>
                {title}
              </h1>
            </div>
          </div>
          {rightElement && (
            <div className="flex items-center gap-2 shrink-0">
              {rightElement}
            </div>
          )}
        </div>
      </header>
      <div className="h-[56px] w-full shrink-0" aria-hidden="true" />
    </>
  );
};
