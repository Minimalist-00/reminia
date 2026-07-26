import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Icon } from '@/components/Icon';
import { useLanguage } from '@/contexts/LanguageContext';
import { useSortedCategories } from '@/hooks/useSortedCategories';

interface CategoryInputProps {
  categories: string[];
  onChange: (categories: string[]) => void;
}

export const CategoryInput: React.FC<CategoryInputProps> = ({ categories, onChange }) => {
  const { t } = useLanguage();
  const [input, setInput] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const sortedCategories = useSortedCategories();

  // 20個を超えるかどうかでUIモードを切り替え（20個以下: インライントグル, 21個以上: コンボボックス）
  const isComboboxMode = sortedCategories.length > 20;

  // 画面外クリックでドロップダウンを閉じる (コンボボックスモード用)
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // 入力文字列による絞り込みリスト（設定画面の並び順を保持）
  const filteredCategories = useMemo(() => {
    const trimmed = input.trim().toLowerCase();
    if (!trimmed) return sortedCategories;
    return sortedCategories.filter((cat) =>
      cat.toLowerCase().includes(trimmed)
    );
  }, [input, sortedCategories]);

  // 新規作成可能な状態か判定
  const canCreateNew = useMemo(() => {
    const trimmed = input.trim();
    if (!trimmed) return false;
    return !sortedCategories.some(
      (cat) => cat.toLowerCase() === trimmed.toLowerCase()
    );
  }, [input, sortedCategories]);

  const handleCreateNew = () => {
    const trimmed = input.trim();
    if (trimmed && !categories.includes(trimmed)) {
      onChange([...categories, trimmed]);
      setInput('');
    }
  };

  const toggleCategory = (cat: string) => {
    if (categories.includes(cat)) {
      onChange(categories.filter((c) => c !== cat));
    } else {
      onChange([...categories, cat]);
    }
  };

  const removeCategory = (catToRemove: string) => {
    onChange(categories.filter((c) => c !== catToRemove));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (canCreateNew) {
        handleCreateNew();
      } else if (filteredCategories.length > 0) {
        toggleCategory(filteredCategories[0]);
        setInput('');
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <div className="flex flex-col gap-2" ref={containerRef}>
      <label className="text-sm font-bold">{t('カテゴリ (カンマ区切り)')}</label>

      {/* 選択済みのカテゴリチップ（バッジ） */}
      {categories.length > 0 && (
        <div className="flex flex-wrap gap-1.5" data-testid="selected-categories">
          {categories.map((cat) => (
            <span
              key={cat}
              data-testid={`selected-${cat}`}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs sm:text-sm font-medium bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-foreground border border-primary/20 transition-all shadow-sm"
            >
              <span>{cat}</span>
              <button
                type="button"
                onClick={() => removeCategory(cat)}
                className="opacity-60 hover:opacity-100 rounded-full p-0.5 hover:bg-primary/20 transition-colors"
                aria-label="Remove category"
              >
                <Icon name="close" size={14} />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* 検索 / 新規追加入力ボックス */}
      <div className="relative">
        <div className="relative w-[100%]">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 dark:text-neutral-500 pointer-events-none flex items-center z-10">
            <Icon name="search" size={20} />
          </span>
          <input
            type="text"
            placeholder={t('例: 旅行, 記念日, デート')}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            onClick={() => setIsOpen(true)}
            onKeyDown={handleKeyDown}
            className="input-field !pl-10 !pr-10"
            data-testid="category-combobox-input"
          />
          {isComboboxMode && (
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-neutral-500 dark:hover:text-neutral-300 p-1 rounded-lg transition-colors flex items-center"
            >
              <Icon name={isOpen ? 'expand_less' : 'expand_more'} size={20} />
            </button>
          )}
        </div>

        {/* 20個以下：インライン・トグル UI（前までのUI） */}
        {!isComboboxMode && (
          <div className="flex flex-col gap-2 mt-2">
            {canCreateNew && (
              <button
                type="button"
                data-testid={`suggestion-${input.trim()}`}
                onClick={handleCreateNew}
                className="w-fit text-left px-3.5 py-1.5 text-xs sm:text-sm bg-primary/10 hover:bg-primary/20 text-primary font-semibold rounded-full flex items-center gap-1.5 transition-colors shadow-sm"
              >
                <Icon name="add_circle" size={16} />
                <span>
                  {t('新しく作成: ')}
                  <strong className="underline decoration-primary/40">{input.trim()}</strong>
                </span>
              </button>
            )}

            {filteredCategories.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {filteredCategories.map((cat) => {
                  const isSelected = categories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      data-testid={`toggle-${cat}`}
                      onClick={() => toggleCategory(cat)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs sm:text-sm transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-primary/15 text-primary dark:bg-primary/25 dark:text-primary-foreground font-semibold border border-primary/30 shadow-sm'
                          : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 border border-transparent'
                      }`}
                    >
                      <span>{cat}</span>
                      {isSelected && <Icon name="check" size={14} className="text-primary" />}
                    </button>
                  );
                })}
              </div>
            ) : (
              !canCreateNew && (
                <div className="text-xs text-gray-500 py-1">
                  {t('選択可能なカテゴリがありません')}
                </div>
              )
            )}
          </div>
        )}

        {/* 21個以上：コンボボックス（ドロップダウン）UI */}
        {isComboboxMode && isOpen && (filteredCategories.length > 0 || canCreateNew) && (
          <div
            data-testid="category-dropdown"
            className="absolute z-30 left-0 right-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl overflow-hidden max-h-60 overflow-y-auto"
          >
            {/* 新規作成ボタン */}
            {canCreateNew && (
              <button
                type="button"
                data-testid={`suggestion-${input.trim()}`}
                onClick={handleCreateNew}
                className="w-full text-left px-4 py-2.5 text-sm bg-primary/5 hover:bg-primary/15 text-primary font-medium flex items-center gap-2 border-b border-gray-100 dark:border-gray-700/50 transition-colors"
              >
                <Icon name="add_circle" size={18} />
                <span>
                  {t('新しく作成: ')}
                  <strong className="underline decoration-primary/40">{input.trim()}</strong>
                </span>
              </button>
            )}

            {/* 既存カテゴリリスト（チェックマーク付きトグル） */}
            {filteredCategories.length > 0 ? (
              <div className="py-1">
                {filteredCategories.map((cat) => {
                  const isSelected = categories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      data-testid={`toggle-${cat}`}
                      onClick={() => toggleCategory(cat)}
                      className={`w-full text-left px-4 py-2 text-sm flex items-center justify-between transition-colors ${
                        isSelected
                          ? 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-foreground font-semibold'
                          : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700/50'
                      }`}
                    >
                      <span>{cat}</span>
                      <span className="flex items-center">
                        {isSelected ? (
                          <Icon name="check" size={18} className="text-primary" />
                        ) : (
                          <span className="w-4 h-4 rounded border border-gray-300 dark:border-gray-600 inline-block opacity-40" />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              !canCreateNew && (
                <div className="px-4 py-3 text-sm text-gray-500 text-center">
                  {t('選択可能なカテゴリがありません')}
                </div>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
};
