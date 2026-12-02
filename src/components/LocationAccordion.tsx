"use client";

import React from 'react';
import { Icon } from '@/components/Icon';
import { Input } from '@/components/Input';
import { useLanguage } from '@/contexts/LanguageContext';

interface LocationAccordionProps {
  value: string;
  onChange: (value: string) => void;
  isOpen: boolean;
  onToggle: () => void;
}

export const LocationAccordion: React.FC<LocationAccordionProps> = ({
  value,
  onChange,
  isOpen,
  onToggle,
}) => {
  const { t } = useLanguage();

  return (
    <div className="flex flex-col gap-3 pt-2 border-t border-foreground/10" data-testid="location-accordion">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        data-testid="location-accordion-toggle"
        className="flex items-center justify-between w-full py-1.5 text-sm font-bold text-foreground/70 hover:text-foreground transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-2 min-w-0">
          <Icon name="location_on" size={18} className="text-primary" />
          <span>{t('場所を追加')}</span>
          {!isOpen && value.trim() && (
            <span className="text-xs font-normal opacity-60 truncate">
              ({value.trim()})
            </span>
          )}
        </span>
        <Icon
          name={isOpen ? 'expand_less' : 'expand_more'}
          size={20}
          className="opacity-60 transition-transform"
        />
      </button>

      {isOpen && (
        <div data-testid="location-accordion-content">
          <Input
            label={t('どこで')}
            placeholder={t('例: 渋谷のカフェ')}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onClear={() => onChange('')}
          />
        </div>
      )}
    </div>
  );
};
