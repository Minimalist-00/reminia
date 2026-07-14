import React from 'react';
import { Icon } from '@/components/Icon';
import { useLanguage } from '@/contexts/LanguageContext';

interface SliderEditorProps {
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
  onSave: () => void;
  onCancel: () => void;
  leftAction?: React.ReactNode;
}

export const SliderEditor: React.FC<SliderEditorProps> = ({
  value,
  min = 0,
  max = 100,
  onChange,
  onSave,
  onCancel,
  leftAction
}) => {
  const { t } = useLanguage();

  return (
    <div className="flex items-center gap-4 w-full px-2 animate-in fade-in zoom-in duration-200">
      <button 
        onClick={onCancel}
        className="w-8 h-8 flex items-center justify-center text-foreground/70 hover:text-foreground hover:bg-foreground/10 rounded-full transition-colors flex-shrink-0 cursor-pointer"
        aria-label={t('キャンセル')}
      >
        <Icon name="close" size={20} />
      </button>
      
      {leftAction}

      <div className="flex-1 flex items-center">
        <input
          type="range"
          min={min}
          max={max}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full cursor-pointer accent-[var(--foreground)] m-0 align-middle"
          aria-label={t('値を調整')}
        />
      </div>
      <button 
        onClick={onSave}
        className="w-8 h-8 flex items-center justify-center text-primary hover:opacity-80 hover:bg-primary/10 rounded-full transition-colors flex-shrink-0 cursor-pointer"
        aria-label={t('保存')}
      >
        <Icon name="check" size={20} />
      </button>
    </div>
  );
};
