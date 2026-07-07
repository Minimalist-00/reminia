'use client';

import React from 'react';
import { useLanguage } from '@/contexts/LanguageContext';

export function BetaBadge({ className = '' }: { className?: string }) {
  const { t } = useLanguage();
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-[var(--primary)] text-[var(--foreground)] opacity-90 ml-2 ${className}`}>
      {t('開発中')}
    </span>
  );
}
