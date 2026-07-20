import React, { useState, useEffect } from 'react';
import { Icon } from '@/components/Icon';
import { Button } from '@/components/Button';
import { useLanguage } from '@/contexts/LanguageContext';

interface TutorialModalProps {
  isOpen: boolean;
  onClose: () => void;
  isAutoOpened?: boolean;
  doNotShowAgain?: boolean;
  onDoNotShowAgainChange?: (checked: boolean) => void;
}

export function TutorialModal({ 
  isOpen, 
  onClose,
  isAutoOpened = false,
  doNotShowAgain = false,
  onDoNotShowAgainChange
}: TutorialModalProps) {
  const { t } = useLanguage();
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    // Check if user is on iPhone (iOS)
    setIsIOS(/iPhone/i.test(navigator.userAgent));
  }, []);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in overscroll-none touch-none"
      onClick={onClose}
    >
      <div 
        className="bg-white dark:bg-[#121212] w-full max-w-md rounded-3xl shadow-xl flex flex-col border border-black/5 dark:border-white/10 animate-in zoom-in-95 max-h-[85dvh] touch-auto"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-black/5 dark:border-white/10 shrink-0">
          <div className="flex items-center gap-2 text-primary">
            <Icon name="lightbulb" />
            <h2 className="text-lg font-bold text-foreground">{t('ヘルプ')}</h2>
          </div>
          <button onClick={onClose} className="btn-icon w-10 h-10 flex items-center justify-center rounded-full bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20 transition-colors">
            <Icon name="close" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 p-4 flex flex-col gap-5 overflow-y-auto overscroll-contain">
          
          {/* Card 1 */}
          <div className="bg-primary/5 p-4 rounded-2xl flex flex-col gap-3">
            <div className="flex items-center gap-2 text-primary">
              <Icon name="auto_awesome_mosaic" size={20} />
              <h3 className="font-bold">{t('「人物」と「思い出」を分けて残そう')}</h3>
            </div>
            <p className="text-sm leading-relaxed text-foreground/80">
              {t('まずは出会った人を登録しましょう。その後、その人との大切な出来事（Moment）を追加していくことで、あなただけのつながりが見えるようになります。')}
            </p>
            <div className="flex flex-col sm:flex-row items-center gap-4 mt-2 p-4 bg-white dark:bg-black/20 rounded-xl border border-black/5 dark:border-white/5 shadow-sm overflow-hidden">
              <div className="flex-1 text-xs text-foreground/60 leading-relaxed text-center sm:text-left">
                {t('画面右下の ＋ ボタンから追加できます')}
              </div>
              <div className="relative flex flex-col items-end gap-3 p-4 bg-foreground/5 rounded-2xl border border-foreground/10 shrink-0">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold bg-foreground text-background px-2.5 py-1.5 rounded-lg shadow-sm sm:hidden">{t('思い出を追加')}</span>
                  <div className="w-10 h-10 rounded-full bg-white dark:bg-gray-800 text-primary flex items-center justify-center shadow-md mr-1 border border-foreground/5">
                    <Icon name="history_edu" size={20} />
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold bg-foreground text-background px-2.5 py-1.5 rounded-lg shadow-sm sm:hidden">{t('人物を追加')}</span>
                  <div className="w-10 h-10 rounded-full bg-white dark:bg-gray-800 text-primary flex items-center justify-center shadow-md mr-1 border border-foreground/5">
                    <Icon name="person_add" size={20} />
                  </div>
                </div>
                <div className="w-12 h-12 rounded-full bg-white dark:bg-gray-800 text-foreground flex items-center justify-center shadow-lg mt-1 border-2 border-blue-500 dark:border-blue-400 rotate-[135deg]">
                  <Icon name="add" size={28} />
                </div>
              </div>
            </div>
          </div>

          {/* Card 2 */}
          <div className="bg-primary/5 p-4 rounded-2xl flex flex-col gap-3">
            <div className="flex items-center gap-2 text-primary">
              <Icon name="label" size={20} />
              <h3 className="font-bold">{t('タグと親密度で整理')}</h3>
            </div>
            <p className="text-sm leading-relaxed text-foreground/80">
              {t('どこで出会ったか、どんな関係性かを「タグ」や「親密度 (Intimacy)」で設定しておくと、後から振り返りやすくなります。画像は自動で綺麗に丸く切り抜かれます。')}
            </p>
            <div className="flex flex-col gap-2 mt-2 p-3 bg-white dark:bg-black/20 rounded-xl border border-black/5 dark:border-white/5 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold opacity-60 w-16">{t('タグ')}:</span>
                <div className="flex gap-1.5">
                  <span className="bg-primary/10 text-primary px-2 py-0.5 rounded text-xs font-bold">{t('旅行')}</span>
                  <span className="bg-primary/10 text-primary px-2 py-0.5 rounded text-xs font-bold">{t('イベント')}</span>
                  <span className="bg-primary/10 text-primary px-2 py-0.5 rounded text-xs font-bold">{t('留学')}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold opacity-60 w-16">{t('親密度')}:</span>
                <div className="flex gap-0.5 text-yellow-400">
                  <Icon name="star" size={16} />
                  <Icon name="star" size={16} />
                  <Icon name="star" size={16} />
                </div>
              </div>
            </div>
          </div>

          {/* Card 3 */}
          <div className="bg-primary/5 p-4 rounded-2xl flex flex-col gap-3">
            <div className="flex items-center gap-2 text-primary">
              <Icon name="edit_note" size={20} />
              <h3 className="font-bold">{t('日常のメモ、特別な思い出')}</h3>
            </div>
            <p className="text-sm leading-relaxed text-foreground/80">
              {t('相手のちょっとした特徴や好みはプロフィール画面の「メモ」に。一緒に過ごした特別な日は「思い出 (Moment)」として日付と写真と一緒に残しましょう。')}
            </p>
            <div className="flex gap-3 mt-2">
              <div className="flex-1 p-3 bg-white dark:bg-black/20 rounded-xl border border-black/5 dark:border-white/5 shadow-sm flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold opacity-70">
                  <Icon name="edit_note" size={14} /> {t('メモ')}
                </div>
                <div className="w-full h-1 bg-foreground/10 rounded-full"></div>
                <div className="w-2/3 h-1 bg-foreground/10 rounded-full"></div>
              </div>
              <div className="flex-1 p-3 bg-white dark:bg-black/20 rounded-xl border border-black/5 dark:border-white/5 shadow-sm flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold opacity-70">
                  <Icon name="photo_album" size={14} /> {t('思い出')}
                </div>
                <div className="flex gap-1">
                  <div className="w-8 h-8 bg-foreground/5 border border-foreground/10 rounded flex items-center justify-center">
                    <Icon name="add_a_photo" size={12} className="opacity-40" />
                  </div>
                  <div className="w-8 h-8 bg-foreground/5 border border-foreground/10 rounded flex items-center justify-center">
                    <Icon name="calendar_today" size={12} className="opacity-40" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Card 4 */}
          <div className="bg-primary/5 p-4 rounded-2xl flex flex-col gap-3">
            <div className="flex items-center gap-2 text-primary">
              <Icon name="manage_search" size={20} />
              <h3 className="font-bold">{t('すぐに見つけ出す')}</h3>
            </div>
            <p className="text-sm leading-relaxed text-foreground/80">
              {t('タグによるフィルタリングを使って、「あのコミュニティで会った人たち」を簡単に絞り込んで見つけることができます。')}
            </p>
            <div className="flex items-center gap-2 mt-2 p-2 bg-white dark:bg-black/20 rounded-xl border border-black/5 dark:border-white/5 shadow-sm">
              <div className="flex-1 flex items-center bg-foreground/5 rounded-full px-3 py-1.5">
                <Icon name="search" size={16} className="text-foreground/40 mr-2" />
                <span className="text-xs text-foreground/40">{t('名前で検索...')}</span>
              </div>
              <div className="w-8 h-8 rounded-full bg-foreground/5 flex items-center justify-center text-foreground/60 shrink-0">
                <Icon name="tune" size={16} />
              </div>
            </div>
          </div>

          {/* Card 5 (iOS only) */}
          {isIOS && (
            <div className="bg-primary/5 p-4 rounded-2xl flex flex-col gap-3 animate-in fade-in slide-in-from-bottom-2">
              <div className="flex items-center gap-2 text-primary">
                <Icon name="app_shortcut" size={20} />
                <h3 className="font-bold">{t('ホーム画面に追加してアプリのように使う')}</h3>
              </div>
              <p className="text-sm leading-relaxed text-foreground/80">
                {t('Safariの「共有」ボタンから「ホーム画面に追加」を選択すると、すぐにアクセスできるようになります。')}
              </p>
              <div className="flex flex-col gap-2 mt-2 p-3 bg-white dark:bg-black/20 rounded-xl border border-black/5 dark:border-white/5 shadow-sm">
                <div className="flex items-center justify-center gap-4 py-2">
                  <div className="flex flex-col items-center gap-1">
                    <div className="w-10 h-10 bg-foreground/5 rounded flex items-center justify-center text-blue-500">
                      <Icon name="ios_share" size={24} />
                    </div>
                    <span className="text-[10px] font-bold opacity-60">{t('共有')}</span>
                  </div>
                  <Icon name="arrow_forward" size={16} className="opacity-30" />
                  <div className="flex flex-col items-center gap-1">
                    <div className="w-10 h-10 bg-foreground/5 rounded flex items-center justify-center text-foreground/70">
                      <Icon name="add_box" size={24} />
                    </div>
                    <span className="text-[10px] font-bold opacity-60">{t('ホーム画面に追加')}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {isAutoOpened && onDoNotShowAgainChange && (
            <label className="flex items-center gap-2 mt-2 cursor-pointer w-fit select-none mx-auto">
              <input
                type="checkbox"
                className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary/50"
                checked={doNotShowAgain}
                onChange={(e) => onDoNotShowAgainChange(e.target.checked)}
              />
              <span className="text-sm font-medium">{t('今後表示しない')}</span>
            </label>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-black/5 dark:border-white/10 shrink-0">
          <Button onClick={onClose} className="w-full py-3 text-base">
            {t('閉じる')}
          </Button>
        </div>

      </div>
    </div>
  );
}
