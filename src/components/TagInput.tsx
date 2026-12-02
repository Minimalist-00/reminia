import React, { useState, useMemo } from 'react';
import { Icon } from '@/components/Icon';
import { useLanguage } from '@/contexts/LanguageContext';
import { useSortedTags } from '@/hooks/useSortedTags';

interface TagInputProps {
  tags: string[];
  onChange: (tags: string[]) => void;
}

export const TagInput: React.FC<TagInputProps> = ({ tags, onChange }) => {
  const { t } = useLanguage();
  const [input, setInput] = useState('');
  const sortedTags = useSortedTags();

  // 入力文字列による絞り込みリスト（設定画面の並び順を保持）
  const filteredTags = useMemo(() => {
    const trimmed = input.trim().toLowerCase();
    if (!trimmed) return sortedTags;
    return sortedTags.filter((tag) =>
      tag.toLowerCase().includes(trimmed)
    );
  }, [input, sortedTags]);

  // 新規作成可能な状態か判定
  const canCreateNew = useMemo(() => {
    const trimmed = input.trim();
    if (!trimmed) return false;
    return !sortedTags.some(
      (tag) => tag.toLowerCase() === trimmed.toLowerCase()
    );
  }, [input, sortedTags]);

  const handleCreateNew = () => {
    const trimmed = input.trim();
    if (trimmed && !tags.includes(trimmed)) {
      onChange([...tags, trimmed]);
      setInput('');
    }
  };

  const toggleTag = (tag: string) => {
    if (tags.includes(tag)) {
      onChange(tags.filter((t) => t !== tag));
    } else {
      onChange([...tags, tag]);
    }
  };

  const removeTag = (tagToRemove: string) => {
    onChange(tags.filter((t) => t !== tagToRemove));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (canCreateNew) {
        handleCreateNew();
      } else if (filteredTags.length > 0) {
        toggleTag(filteredTags[0]);
        setInput('');
      }
    } else if (e.key === 'Escape') {
      setInput('');
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-bold">{t('タグ (カンマ区切り)')}</label>

      {/* 選択済みのタグチップ（バッジ） */}
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5" data-testid="selected-tags">
          {tags.map((tag) => (
            <span
              key={tag}
              data-testid={`selected-${tag}`}
              className="tag-chip tag-chip-selected !cursor-default !py-0.5 !pr-1.5"
            >
              <span className="opacity-60">#</span>
              <span>{tag}</span>
              <button
                type="button"
                onClick={() => removeTag(tag)}
                className="opacity-60 hover:opacity-100 rounded-full p-0.5 hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
                aria-label="Remove tag"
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
          placeholder={t('例: 留学, ハッカソン')}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          className="input-field !pl-10 !pr-4"
          data-testid="tag-combobox-input"
        />
      </div>

      {/* タグ候補一覧（件数にかかわらず常にインラインで折り返し表示） */}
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
              <strong>#{input.trim()}</strong>
            </span>
          </button>
        )}

        {filteredTags.length > 0 ? (
          <div className="flex flex-wrap gap-1.5" data-testid="tag-list">
            {filteredTags.map((tag) => {
              const isSelected = tags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  data-testid={`toggle-${tag}`}
                  onClick={() => toggleTag(tag)}
                  className={`tag-chip ${isSelected ? 'tag-chip-selected' : ''}`}
                >
                  <span className="opacity-50">#</span>
                  <span>{tag}</span>
                  {isSelected && <Icon name="check" size={12} className="ml-0.5" />}
                </button>
              );
            })}
          </div>
        ) : (
          !canCreateNew && (
            <div className="text-xs opacity-50 py-1">
              {t('選択可能なタグがありません')}
            </div>
          )
        )}
      </div>
    </div>
  );
};
