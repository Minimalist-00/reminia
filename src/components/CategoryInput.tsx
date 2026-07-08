import React, { useState } from 'react';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { useLanguage } from '@/contexts/LanguageContext';
import { useRecentCategories } from '@/hooks/useRecentCategories';

interface CategoryInputProps {
  categories: string[];
  onChange: (categories: string[]) => void;
}

export const CategoryInput: React.FC<CategoryInputProps> = ({ categories, onChange }) => {
  const { t } = useLanguage();
  const [categoryInput, setCategoryInput] = useState('');
  const recentCategories = useRecentCategories(5);

  const handleAddCategory = () => {
    if (categoryInput.trim() && !categories.includes(categoryInput.trim())) {
      onChange([...categories, categoryInput.trim()]);
      setCategoryInput('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleAddCategory();
    }
  };

  const addCategory = (cat: string) => {
    if (!categories.includes(cat)) {
      onChange([...categories, cat]);
    }
  };

  const removeCategory = (catToRemove: string) => {
    onChange(categories.filter(c => c !== catToRemove));
  };

  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-bold">{t('カテゴリ (カンマ区切り)')}</label>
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
      {recentCategories.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-1">
          <span className="text-xs text-gray-500 my-auto">{t('最近:')}</span>
          {recentCategories.map(cat => (
            <button
              key={cat}
              type="button"
              onClick={() => addCategory(cat)}
              className="text-xs px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            >
              {cat}
            </button>
          ))}
        </div>
      )}
      {categories.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {categories.map(cat => (
            <span key={cat} className="tag-badge text-sm px-3 py-1 gap-1">
              {cat}
              <button 
                type="button" 
                onClick={() => removeCategory(cat)} 
                className="opacity-50 hover:opacity-100 flex items-center justify-center"
              >
                <Icon name="close" size={16} />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
