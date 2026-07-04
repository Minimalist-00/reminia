import React from 'react';
import Link from 'next/link';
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

export const PageHeader: React.FC<PageHeaderProps> = ({ title, backHref, leftElement, rightElement, onTitleClick, className }) => {
  return (
    <header className={`sticky top-0 z-50 flex items-center justify-between bg-white dark:bg-[#121212] px-6 min-h-[60px] py-2 ${className}`}>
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
      {rightElement && (
        <div className="flex items-center gap-2">
          {rightElement}
        </div>
      )}
    </header>
  );
};
