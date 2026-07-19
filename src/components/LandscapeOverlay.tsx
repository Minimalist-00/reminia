'use client';

import React from 'react';
import { useLanguage } from '@/contexts/LanguageContext';

export default function LandscapeOverlay() {
  const { t } = useLanguage();

  return (
    <div className="rotate-overlay" aria-hidden="true">
      <span className="rotate-overlay__icon">📱</span>
      <p className="rotate-overlay__text">
        {t('縦向きでご利用ください')}
        <br />
        <span style={{ fontSize: '0.85rem', opacity: 0.7 }}>{t('Please rotate your device')}</span>
      </p>
    </div>
  );
}
