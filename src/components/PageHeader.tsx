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
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, backHref, leftElement, rightElement, onTitleClick }) => {
  return (
    <header className="sticky top-0 z-50 flex items-center justify-between bg-background/80 backdrop-blur-md pt-6 pb-4 -mt-6 -mx-6 px-6 mb-6 border-b border-foreground/5 shadow-sm">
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
