import React from 'react';
import { Input } from '@/components/Input';
import { Textarea } from '@/components/Textarea';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { CountrySelect } from '@/components/CountrySelect';
import { Database } from '@/types/database.types';
import { useLanguage } from '@/contexts/LanguageContext';
import { useRecentTags } from '@/hooks/useRecentTags';
import { ImageDropzone } from '@/components/ImageDropzone';

type ClosenessLevel = Database['public']['Enums']['closeness_level'];
type GenderType = Database['public']['Enums']['gender_type'];

export type PersonFormData = {
  name: string;
  avatarUrl?: string;
  tags: string[];
  country: string;
  metAt: string;
  gender: GenderType | '';
  contactModes: string[];
  ageInfo: string;
  closeness: ClosenessLevel;
  memo: string;
};

interface PersonFormFieldsProps {
  data: PersonFormData;
  onChange: (data: PersonFormData) => void;
  onEnterPress?: () => void;
  hideAvatar?: boolean;
  onAvatarClick?: () => void;
  isUploadingImage?: boolean;
  tagInput: string;
  onTagInputChange: (val: string) => void;
  onAvatarDrop?: (files: File[]) => void;
}

export function PersonFormFields({
  data,
  onChange,
  onEnterPress,
  hideAvatar = false,
  onAvatarClick,
  isUploadingImage = false,
  tagInput,
  onTagInputChange,
  onAvatarDrop
}: PersonFormFieldsProps) {
  const { t } = useLanguage();
  const recentTags = useRecentTags(5);

  const updateField = <K extends keyof PersonFormData>(key: K, value: PersonFormData[K]) => {
    onChange({ ...data, [key]: value });
  };

  const handleAddTag = () => {
    if (tagInput.trim() && !data.tags.includes(tagInput.trim())) {
      updateField('tags', [...data.tags, tagInput.trim()]);
      onTagInputChange('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    updateField('tags', data.tags.filter(tag => tag !== tagToRemove));
  };

  const toggleContactMode = (mode: string) => {
    if (data.contactModes.includes(mode)) {
      updateField('contactModes', data.contactModes.filter(m => m !== mode));
    } else {
      updateField('contactModes', [...data.contactModes, mode]);
    }
  };

  const radioGroupName = React.useId();

  return (
    <div className="flex flex-col gap-6">
      <Input 
        label={t('名前')} 
        placeholder={t('例: Alice Smith')} 
        value={data.name}
        onChange={(e) => updateField('name', e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
            e.preventDefault();
            onEnterPress?.();
          }
        }}
      />
      
      {!hideAvatar && (
        <div className="flex flex-col gap-2">
          <label className="text-sm font-bold">{t('プロフィール画像 (任意)')}</label>
          <div className="flex flex-col gap-3">
            {data.avatarUrl && (
              <div className="w-20 h-20 bg-gray-100 rounded-full overflow-hidden shadow-sm mx-auto">
                <img src={data.avatarUrl} alt="Preview" className="w-full h-full object-cover" />
              </div>
            )}
            <ImageDropzone onDrop={(files) => onAvatarDrop?.(files)} className="flex justify-center">
              <Button 
                type="button" 
                onClick={onAvatarClick} 
                variant="icon" 
                className="bg-primary/20 text-primary hover:bg-primary/30 shadow-sm px-6 h-[42px] rounded-full w-full"
                disabled={isUploadingImage}
              >
                {isUploadingImage ? <Icon name="sync" className="animate-spin" /> : <><Icon name="upload" className="mr-2" />{t('画像をアップロード')}</>}
              </Button>
            </ImageDropzone>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <label className="text-sm font-bold">{t('タグ (カンマ区切り)')}</label>
        <div className="flex items-start gap-2">
          <Input 
            placeholder={t('例: 留学, ハッカソン')} 
            value={tagInput}
            onChange={(e) => onTagInputChange(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && (e.preventDefault(), handleAddTag())}
          />
          <Button type="button" onClick={handleAddTag} variant="icon" className="bg-primary text-foreground hover:bg-primary-hover shadow-sm shrink-0">
            <Icon name="add" />
          </Button>
        </div>
        {recentTags.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-1">
            <span className="text-xs text-gray-500 my-auto">{t('最近:')}</span>
            {recentTags.map(tag => (
              <button
                key={tag}
                type="button"
                onClick={() => {
                  if (!data.tags.includes(tag)) {
                    updateField('tags', [...data.tags, tag]);
                  }
                }}
                className="text-xs px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
              >
                {tag}
              </button>
            ))}
          </div>
        )}
        {data.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {data.tags.map(tag => (
              <span key={tag} className="tag-badge text-sm px-3 py-1 gap-1">
                #{tag}
                <button type="button" onClick={() => removeTag(tag)} className="opacity-50 hover:opacity-100 flex items-center justify-center">
                  <Icon name="close" size={16} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <CountrySelect
        value={data.country}
        onChange={(val) => updateField('country', val)}
      />

      <Input 
        label={t('いつ出会ったか')} 
        type="text"
        placeholder={t('例: 2024年、20歳の時')}
        value={data.metAt}
        onChange={(e) => updateField('metAt', e.target.value)}
        rightElement={
          <div className="relative flex items-center justify-center w-8 h-8 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors">
            <Icon name="calendar_today" size={20} className="text-gray-500 pointer-events-none" />
            <input 
              type="date"
              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              onChange={(e) => {
                if (e.target.value) {
                  updateField('metAt', e.target.value.replace(/-/g, '/'));
                }
              }}
            />
          </div>
        }
      />

      <div className="flex flex-col gap-2">
        <label className="text-sm font-bold">{t('性別')}</label>
        <div className="flex gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="radio" name={radioGroupName} value="" checked={data.gender === ''} onChange={() => updateField('gender', '')} className="accent-primary" />
            <span>{t('未設定')}</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="radio" name={radioGroupName} value="male" checked={data.gender === 'male'} onChange={() => updateField('gender', 'male')} className="accent-primary" />
            <span>{t('男性')}</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="radio" name={radioGroupName} value="female" checked={data.gender === 'female'} onChange={() => updateField('gender', 'female')} className="accent-primary" />
            <span>{t('女性')}</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="radio" name={radioGroupName} value="other" checked={data.gender === 'other'} onChange={() => updateField('gender', 'other')} className="accent-primary" />
            <span>{t('その他')}</span>
          </label>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-sm font-bold">{t('連絡手段')}</label>
        <div className="flex flex-wrap gap-3">
          {['LINE', 'Instagram', 'Facebook', 'X', 'Slack', 'Phone', 'Email'].map(mode => (
            <label key={mode} className="flex items-center gap-2 cursor-pointer">
              <input 
                type="checkbox" 
                checked={data.contactModes.includes(mode)} 
                onChange={() => toggleContactMode(mode)} 
                className="accent-primary w-4 h-4 rounded border-gray-300"
              />
              <span className="text-sm">{mode}</span>
            </label>
          ))}
        </div>
      </div>

      <Input 
        label={t('年齢・年齢差・生年月日 (AIが自動計算します)')} 
        placeholder={t('例: 22歳, 3歳年下, 2000年12月5日生まれ, 12月5日生')} 
        value={data.ageInfo}
        onChange={(e) => updateField('ageInfo', e.target.value)}
      />
      
      <div className="flex flex-col gap-2">
        <label className="text-sm font-bold">{t('親密度')}</label>
        <select 
          className="input-field appearance-none w-full"
          value={data.closeness}
          onChange={(e) => updateField('closeness', e.target.value as ClosenessLevel)}
        >
          <option value="none">{t('無 (連絡をとる気がない)')}</option>
          <option value="level_1">{t('★ (繋がりがある)')}</option>
          <option value="level_2">{t('★★ (会う機会があれば)')}</option>
          <option value="level_3">{t('★★★ (会いたい！)')}</option>
          <option value="special">{t('特別 (特別な存在)')}</option>
        </select>
      </div>
      
      <Textarea 
        label={t('メモ')} 
        placeholder={t('自由に記述...')} 
        value={data.memo}
        onChange={(e) => updateField('memo', e.target.value)}
      />
    </div>
  );
}
