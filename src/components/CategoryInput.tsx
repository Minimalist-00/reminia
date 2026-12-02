import React, { useState, useMemo } from 'react';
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
  const sortedCategories = useSortedCategories();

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
      setInput('');
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-bold">{t('カテゴリ (カンマ区切り)')}</label>

      {/* 選択済みのカテゴリチップ（バッジ） */}
      {categories.length > 0 && (
        <div className="flex flex-wrap gap-1.5" data-testid="selected-categories">
          {categories.map((cat) => (
            <span
              key={cat}
              data-testid={`selected-${cat}`}
              className="tag-chip tag-chip-selected !cursor-default !py-0.5 !pr-1.5"
            >
              <span>{cat}</span>
              <button
                type="button"
                onClick={() => removeCategory(cat)}
                className="opacity-60 hover:opacity-100 rounded-full p-0.5 hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
                aria-label="Remove category"
              >
                <Icon name="close" size={12} />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* 検索 / 新規追加入力ボックス */}
      <div className="relative w-full">
        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 opacity-40 pointer-events-none flex items-center z-10">
          <Icon name="search" size={18} />
        </span>
        <input
          type="text"
          placeholder={t('例: 旅行, 記念日, デート')}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          className="input-field !pl-10 !pr-4"
          data-testid="category-combobox-input"
        />
      </div>

      {/* カテゴリ候補一覧（件数にかかわらず常にインラインで折り返し表示） */}
      <div className="flex flex-col gap-2 mt-0.5">
        {canCreateNew && (
          <button
            type="button"
            data-testid={`suggestion-${input.trim()}`}
            onClick={handleCreateNew}
            className="tag-chip tag-chip-selected w-fit"
          >
            <Icon name="add_circle" size={14} />
            <span>
              {t('新しく作成: ')}
              <strong>{input.trim()}</strong>
            </span>
          </button>
        )}

        {filteredCategories.length > 0 ? (
          <div className="flex flex-wrap gap-1.5" data-testid="category-list">
            {filteredCategories.map((cat) => {
              const isSelected = categories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  data-testid={`toggle-${cat}`}
                  onClick={() => toggleCategory(cat)}
                  className={`tag-chip ${isSelected ? 'tag-chip-selected' : ''}`}
                >
                  <span>{cat}</span>
                  {isSelected && <Icon name="check" size={12} className="ml-0.5" />}
                </button>
              );
            })}
          </div>
        ) : (
          !canCreateNew && (
            <div className="text-xs opacity-50 py-1">
              {t('選択可能なカテゴリがありません')}
            </div>
          )
        )}
      </div>
    </div>
  );
};
