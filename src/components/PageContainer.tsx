import React from 'react';
import { PageHeader } from './PageHeader';

interface PageContainerProps {
  title?: string;
  backHref?: string;
  onBack?: () => void;
  headerLeftElement?: React.ReactNode;
  headerRightElement?: React.ReactNode;
  onTitleClick?: () => void;
  children: React.ReactNode;
  className?: string;
  hideHeader?: boolean;
  isWide?: boolean;
}

export const PageContainer: React.FC<PageContainerProps> = ({
  title,
  backHref,
  onBack,
  headerLeftElement,
  headerRightElement,
  onTitleClick,
  children,
  className = '',
  hideHeader = false,
  isWide = false,
}) => {
  return (
    <main className={`flex-1 flex flex-col min-h-screen relative pb-24 bg-background ${className}`}>
      {!hideHeader && (title || headerLeftElement || backHref || onBack) && (
        <PageHeader 
          title={title || ''} 
          backHref={backHref} 
          onBack={onBack}
          leftElement={headerLeftElement}
          rightElement={headerRightElement}
          onTitleClick={onTitleClick}
        />
      )}
      <div className={`p-6 flex-1 flex flex-col gap-6 w-full ${isWide ? 'max-w-5xl mx-auto' : 'max-w-2xl mx-auto'}`}>
        {children}
      </div>
    </main>
  );
};
