import React, { useState, useEffect } from 'react';
import { Icon } from '@/components/Icon';
import { Button } from '@/components/Button';
import { useLanguage } from '@/contexts/LanguageContext';

export interface BetaWelcomeModalProps {
  isOpen: boolean;
  onClose: () => void;
  doNotShowAgain: boolean;
  onDoNotShowAgainChange: (checked: boolean) => void;
}

export function BetaWelcomeModal({
  isOpen,
  onClose,
  doNotShowAgain,
  onDoNotShowAgainChange
}: BetaWelcomeModalProps) {
  const { t } = useLanguage();

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white dark:bg-[#121212] w-full max-w-sm rounded-3xl shadow-xl flex flex-col border border-black/5 dark:border-white/10 animate-in zoom-in-95">
        
        {/* Header */}
        <div className="flex items-center justify-between p-3 border-b border-black/5 dark:border-white/10 shrink-0">
          <div className="flex items-center gap-2 text-yellow-600 dark:text-yellow-500">
            <Icon name="info" />
            <h2 className="text-base font-bold text-foreground">{t('このアプリはベータ版です')}</h2>
          </div>
          <button onClick={onClose} className="btn-icon">
            <Icon name="close" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 p-4 flex flex-col gap-3 text-sm leading-relaxed text-foreground/80 overflow-y-auto max-h-[60dvh]">
          <p className="font-bold text-base">
            {t('Reminia へようこそ！🙌')}
          </p>

          <p>
            {t('このアプリは、君の人生の旅路の中で出会った人との繋がりや思い出を大切に刻んでいくためのアプリだよ。')}
          </p>

          <div className="bg-primary/5 p-3 rounded-2xl flex flex-col gap-3">
            <span className="font-bold text-primary text-xs uppercase tracking-wider">{t('このアプリでできること')}</span>
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center gap-1.5 font-bold text-primary">
                    <Icon name="person_add" size={18} />
                    <span>{t('人の追加')}</span>
                  </div>
                  <span className="text-xs">{t('出会った人の情報や仲の良さ、きっかけを記録。')}</span>
                </div>
                <div className="flex items-start gap-1.5 text-xs text-primary/80 bg-primary/5 p-2 rounded-lg">
                  <Icon name="auto_awesome" size={14} className="shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{t('AI自動入力を使えば、人に関するメモを雑に貼り付けたり、複数人の情報を一気に入力して自動で整理することもできるよ。')}</span>
                </div>
              </div>
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-1.5 font-bold text-primary">
                  <Icon name="photo_album" size={18} />
                  <span>{t('モーメントの記録')}</span>
                </div>
                <span className="text-xs">{t('人との思い出を写真やテキストで、人の情報と紐付けて保存ができるよ。')}</span>
              </div>
            </div>
          </div>

          <p>
            {t('まだ開発中につき、バグが複数あったり、もしかするとデータがリセットされてしまう可能性があるかもしれないけど許してね。')}
          </p>
          
          <p>
            {t('使ってみた感想や「こんな機能が欲しい！」というリクエストは、画面右上のメールアイコンからどんどん送ってね！')}
          </p>

          <label className="flex items-center gap-2 mt-1 cursor-pointer w-fit select-none">
            <input
              type="checkbox"
              className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary/50"
              checked={doNotShowAgain}
              onChange={(e) => onDoNotShowAgainChange(e.target.checked)}
            />
            <span className="text-sm font-medium">{t('今後表示しない')}</span>
          </label>
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-black/5 dark:border-white/10 shrink-0">
          <Button onClick={onClose} className="w-full py-2.5 text-base">
            {t('閉じる')}
          </Button>
        </div>

      </div>
    </div>
  );
}
