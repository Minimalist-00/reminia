import React, { useState } from 'react';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { useLanguage } from '@/contexts/LanguageContext';
import { useSortedTags } from '@/hooks/useSortedTags';

interface TagInputProps {
  tags: string[];
  onChange: (tags: string[]) => void;
}

export const TagInput: React.FC<TagInputProps> = ({ tags, onChange }) => {
  const { t } = useLanguage();
  const [tagInput, setTagInput] = useState('');
  const sortedTags = useSortedTags();

  // 表示用：設定順の既存タグ ＋ リストにない選択中タグを結合して重複排除
  const allDisplayTags = React.useMemo(() => {
    const combined = [...sortedTags];
    tags.forEach((tag) => {
      if (!combined.includes(tag)) {
        combined.push(tag);
      }
    });
    return combined;
  }, [sortedTags, tags]);

  // 入力途中のサジェスト候補（未選択かつ入力文字列を部分一致で含むもの）
  const suggestions = React.useMemo(() => {
    const trimmed = tagInput.trim().toLowerCase();
    if (!trimmed) return [];
    return sortedTags.filter(
      (tag) =>
        !tags.includes(tag) &&
        tag.toLowerCase().includes(trimmed)
    );
  }, [tagInput, sortedTags, tags]);

  const handleAddTag = () => {
    const trimmed = tagInput.trim();
    if (trimmed && !tags.includes(trimmed)) {
      onChange([...tags, trimmed]);
      setTagInput('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleAddTag();
    }
  };

  const handleSelectSuggestion = (tag: string) => {
    if (!tags.includes(tag)) {
      onChange([...tags, tag]);
    }
    setTagInput('');
  };

  const toggleTag = (tag: string) => {
    if (tags.includes(tag)) {
      onChange(tags.filter((t) => t !== tag));
    } else {
      onChange([...tags, tag]);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-bold">{t('タグ (カンマ区切り)')}</label>
      <div className="relative">
        <div className="flex items-start gap-2">
          <Input
            placeholder={t('例: 留学, ハッカソン')}
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <Button
            type="button"
            onClick={handleAddTag}
            variant="icon"
            className="bg-primary text-foreground hover:bg-primary-hover shadow-sm shrink-0"
          >
            <Icon name="add" />
          </Button>
        </div>
        {suggestions.length > 0 && (
          <div data-testid="tag-suggestions" className="absolute top-full left-0 z-20 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg overflow-hidden max-h-48 overflow-y-auto">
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
      {allDisplayTags.length > 0 && (
        <div data-testid="tag-toggles" className="flex flex-wrap gap-2 mt-1">
          {allDisplayTags.map((tag) => {
            const isSelected = tags.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                data-testid={`toggle-${tag}`}
                onClick={() => toggleTag(tag)}
                className={`px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                  isSelected
                    ? 'bg-primary text-foreground shadow-sm ring-1 ring-primary/50'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 opacity-80 hover:opacity-100'
                }`}
              >
                {isSelected && <Icon name="check" size={14} />}
                <span>{tag}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
