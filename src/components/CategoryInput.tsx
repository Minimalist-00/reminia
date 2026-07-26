import React, { useState } from 'react';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { useLanguage } from '@/contexts/LanguageContext';
import { useSortedCategories } from '@/hooks/useSortedCategories';

interface CategoryInputProps {
  categories: string[];
  onChange: (categories: string[]) => void;
}

export const CategoryInput: React.FC<CategoryInputProps> = ({ categories, onChange }) => {
  const { t } = useLanguage();
  const [categoryInput, setCategoryInput] = useState('');
  const sortedCategories = useSortedCategories();

  // 表示用：設定順の既存カテゴリ ＋ リストにない選択中カテゴリを結合して重複排除
  const allDisplayCategories = React.useMemo(() => {
    const combined = [...sortedCategories];
    categories.forEach((cat) => {
      if (!combined.includes(cat)) {
        combined.push(cat);
      }
    });
    return combined;
  }, [sortedCategories, categories]);

  // 入力途中のサジェスト候補（未選択かつ入力文字列を部分一致で含むもの）
  const suggestions = React.useMemo(() => {
    const trimmed = categoryInput.trim().toLowerCase();
    if (!trimmed) return [];
    return sortedCategories.filter(
      (cat) =>
        !categories.includes(cat) &&
        cat.toLowerCase().includes(trimmed)
    );
  }, [categoryInput, sortedCategories, categories]);

  const handleAddCategory = () => {
    const trimmed = categoryInput.trim();
    if (trimmed && !categories.includes(trimmed)) {
      onChange([...categories, trimmed]);
      setCategoryInput('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleAddCategory();
    }
  };

  const handleSelectSuggestion = (cat: string) => {
    if (!categories.includes(cat)) {
      onChange([...categories, cat]);
    }
    setCategoryInput('');
  };

  const toggleCategory = (cat: string) => {
    if (categories.includes(cat)) {
      onChange(categories.filter((c) => c !== cat));
    } else {
      onChange([...categories, cat]);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-bold">{t('カテゴリ (カンマ区切り)')}</label>
      <div className="relative">
        <div className="flex items-start gap-2">
          <Input
            placeholder={t('例: 旅行, 記念日, デート')}
            value={categoryInput}
            onChange={(e) => setCategoryInput(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <Button
            type="button"
            onClick={handleAddCategory}
            variant="icon"
            className="bg-primary text-foreground hover:bg-primary-hover shadow-sm shrink-0"
          >
            <Icon name="add" />
          </Button>
        </div>
        {suggestions.length > 0 && (
          <div data-testid="category-suggestions" className="absolute top-full left-0 z-20 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg overflow-hidden max-h-48 overflow-y-auto">
            {suggestions.map((item) => (
              <button
                key={item}
                type="button"
                data-testid={`suggestion-${item}`}
                onClick={() => handleSelectSuggestion(item)}
                className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center justify-between transition-colors"
              >
                <span>{item}</span>
                <Icon name="add" size={16} className="text-gray-400" />
              </button>
            ))}
          </div>
        )}
      </div>
      {allDisplayCategories.length > 0 && (
        <div data-testid="category-toggles" className="flex flex-wrap gap-2 mt-1">
          {allDisplayCategories.map((cat) => {
            const isSelected = categories.includes(cat);
            return (
              <button
                key={cat}
                type="button"
                data-testid={`toggle-${cat}`}
                onClick={() => toggleCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                  isSelected
                    ? 'bg-primary text-foreground shadow-sm ring-1 ring-primary/50'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 opacity-80 hover:opacity-100'
                }`}
              >
                {isSelected && <Icon name="check" size={14} />}
                <span>{cat}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
