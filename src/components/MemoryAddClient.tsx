"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { mutate } from 'swr';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { supabase } from '@/utils/supabase/client';
import { toast } from 'sonner';
import { compressAndUploadImage } from '@/utils/imageUpload';
import { usePeople } from '@/hooks/usePeople';
import { MultiPersonSelectModal } from '@/components/MultiPersonSelectModal';
import { SortableImageList } from '@/components/SortableImageList';
import { useLanguage } from '@/contexts/LanguageContext';
import { PageContainer } from '@/components/PageContainer';
import { ImageCropperModal } from '@/components/ImageCropperModal';
import { CategoryInput } from '@/components/CategoryInput';
import { getFlagEmoji } from '@/utils/country';
import { ImageDropzone } from '@/components/ImageDropzone';
import { AutoResizeTextarea } from '@/components/AutoResizeTextarea';
import { DatePicker } from '@/components/DatePicker';
import { LocationAccordion } from '@/components/LocationAccordion';
import { getSortValueFromDateString } from '@/utils/date';

import { Database } from '@/types/database.types';

type Person = Database['public']['Tables']['people']['Row'];

export function MemoryAddClient({ initialPeople }: { initialPeople: Person[] }) {
  const router = useRouter();
  const { people, isLoading: isPeopleLoading } = usePeople(initialPeople);
  const { t } = useLanguage();
  
  const [title, setTitle] = useState('');
  const [happenedAt, setHappenedAt] = useState('');
  const [location, setLocation] = useState('');
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [description, setDescription] = useState('');
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [isFavorite, setIsFavorite] = useState(false);
  const [submitMode, setSubmitMode] = useState<'continue' | 'finish' | null>(null);
  const [hasSavedAny, setHasSavedAny] = useState(false);
  const isSubmitting = submitMode !== null;
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [baseImageUrl, setBaseImageUrl] = useState<string | null>(null);
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  const [isCropping, setIsCropping] = useState(false);

  const handleCropComplete = async (croppedFile: File) => {
    setIsCropping(true);
    const url = await compressAndUploadImage(croppedFile, { imageType: 'memory' });
    if (url) {
      setThumbnailUrl(url);
      toast.success(t('サムネイルを設定しました'));
    } else {
      toast.error(t('サムネイルのアップロードに失敗しました'));
    }
    setIsCropping(false);
    setCropImageSrc(null);
  };

  const [selectedPersonIds, setSelectedPersonIds] = useState<string[]>([]);
  const [isPersonModalOpen, setIsPersonModalOpen] = useState(false);

  // --- Form Draft ---
  const DRAFT_KEY = 'draft_memory_global_add';
  const [isRestored, setIsRestored] = useState(false);

  useEffect(() => {
    const saved = sessionStorage.getItem(DRAFT_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.title !== undefined) setTitle(parsed.title);
        if (parsed.happenedAt !== undefined) setHappenedAt(parsed.happenedAt);
        if (parsed.location !== undefined) {
          setLocation(parsed.location);
          if (parsed.location.trim()) setIsLocationOpen(true);
        }
        if (parsed.description !== undefined) setDescription(parsed.description);
        if (parsed.imageUrls !== undefined) setImageUrls(parsed.imageUrls);
        if (parsed.thumbnailUrl !== undefined) setThumbnailUrl(parsed.thumbnailUrl);
        if (parsed.baseImageUrl !== undefined) setBaseImageUrl(parsed.baseImageUrl);
        if (parsed.categories !== undefined) setCategories(parsed.categories);
        if (parsed.selectedPersonIds !== undefined) setSelectedPersonIds(parsed.selectedPersonIds);
        if (parsed.isFavorite !== undefined) setIsFavorite(parsed.isFavorite);
      } catch(e) {}
    }
    setIsRestored(true);
  }, []);

  useEffect(() => {
    if (!isRestored) return;
    const state = { title, happenedAt, location, description, imageUrls, thumbnailUrl, baseImageUrl, selectedPersonIds, categories, isFavorite };
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(state));
  }, [isRestored, title, happenedAt, location, description, imageUrls, thumbnailUrl, baseImageUrl, selectedPersonIds, categories, isFavorite]);


  const processFiles = async (files: File[]) => {
    if (files.length === 0) return;
    
    const availableSlots = 5 - imageUrls.length;
    const filesToUpload = files.slice(0, availableSlots);
    
    if (files.length > availableSlots) {
      toast.warning(t('制限'), { description: t('画像は最大5枚までです。') + `${filesToUpload.length}` + t('枚のみアップロードします。') });
    }
    
    setIsUploadingImage(true);
    
    const uploadPromises = filesToUpload.map(file => compressAndUploadImage(file, { imageType: 'memory' }));
    const results = await Promise.all(uploadPromises);
    
    const newUrls: string[] = [];
    let hasError = false;
    
    results.forEach(url => {
      if (url) {
        newUrls.push(url);
      } else {
        hasError = true;
      }
    });
    
    if (hasError) {
      toast.error(t('エラー'), { description: t('一部の画像のアップロードに失敗しました') });
    }
    
    if (newUrls.length > 0) {
      setImageUrls(prev => [...prev, ...newUrls]);
    }
    
    setIsUploadingImage(false);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    await processFiles(files);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const resetForm = () => {
    setTitle('');
    setHappenedAt('');
    setLocation('');
    setIsLocationOpen(false);
    setDescription('');
    setImageUrls([]);
    setThumbnailUrl(null);
    setBaseImageUrl(null);
    setCategories([]);
    setIsFavorite(false);
    setSelectedPersonIds([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    sessionStorage.removeItem(DRAFT_KEY);
  };

  const handleBack = () => {
    if (hasSavedAny) {
      router.refresh();
    }
    router.back();
  };

  const handleSave = async (continueAdding: boolean) => {
    if (submitMode !== null) return;
    
    setSubmitMode(continueAdding ? 'continue' : 'finish');

    const savedTitle = title.trim();
    const memoryRecord = {
      person_id: selectedPersonIds.length > 0 ? selectedPersonIds[0] : null,
      title: savedTitle || null,
      happened_at: happenedAt || null,
      location: location.trim() || null,
      description: description.trim() || null,
      image_urls: imageUrls.length > 0 ? imageUrls : null,
      thumbnail_url: thumbnailUrl || null,
      categories: categories.length > 0 ? categories : null,
      shared_with_ids: selectedPersonIds.length > 1 ? selectedPersonIds : null,
      is_favorite: isFavorite,
      custom_order: Date.now(),
    };

    const { error, data: newMemories } = await supabase
      .from('memories')
      .insert(memoryRecord)
      .select();

    if (error) {
      setSubmitMode(null);
      console.error('Error saving memories:', JSON.stringify(error), error);
      toast.error(t('エラー'), { description: t('保存に失敗しました') });
      return;
    }
    
    const insertedMemory = newMemories && newMemories.length > 0 ? newMemories[0] : null;
    
    // 選択された全員分のキャッシュを更新する
    if (insertedMemory) {
      selectedPersonIds.forEach(personId => {
        mutate(`memories-${personId}`, (currentMemories: any) => {
          if (!Array.isArray(currentMemories)) return [insertedMemory];
          const updatedMemories = [insertedMemory, ...currentMemories];
          return updatedMemories.sort((a, b) => {
            const dateA = getSortValueFromDateString(a.happened_at);
            const dateB = getSortValueFromDateString(b.happened_at);
            return dateB - dateA;
          });
        });
      });
    }
    
    // 全体の思い出一覧のキャッシュも更新
    if (insertedMemory) {
      mutate('all-memories', (currentMemories: any) => {
        if (!Array.isArray(currentMemories)) return undefined; // キャッシュ未ロードなら再フェッチに任せる
        const updatedMemories = [insertedMemory, ...currentMemories];
        return updatedMemories.sort((a: any, b: any) => {
          const dateA = getSortValueFromDateString(a.happened_at);
          const dateB = getSortValueFromDateString(b.happened_at);
          return dateB - dateA;
        });
      }, { revalidate: false });
    }
    
    if (continueAdding) {
      resetForm();
      setHasSavedAny(true);
      setSubmitMode(null);
      toast.success(
        t('思い出の作成が完了しました'),
        savedTitle ? { description: savedTitle } : undefined
      );
      setTimeout(() => {
        if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 50);
    } else {
      // 保存後は前の画面へ戻る
      sessionStorage.removeItem(DRAFT_KEY);
      toast.success(t('思い出の作成が完了しました'));
      if (insertedMemory) {
        sessionStorage.setItem('reminia_reopenMemoryId', insertedMemory.id);
      }
      router.refresh();
      router.back();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleSave(false);
  };

  // 選択された人物のデータを取得
  const selectedPeople = people.filter(p => selectedPersonIds.includes(p.id));

  const handleKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'TEXTAREA') {
      e.preventDefault();
    }
  };

  return (
    <PageContainer title={t('思い出を追加')} onBack={handleBack}>
      {isSubmitting && (
        <div className="fixed inset-0 z-[9999] bg-white/30 dark:bg-black/30 cursor-wait backdrop-blur-[1px]" />
      )}

      <form onSubmit={handleSubmit} onKeyDown={handleKeyDown} className="flex flex-col gap-6">
        <Card>
          <div className="flex flex-col gap-6">

            {/* 1. いつ (When) */}
            <div className="relative z-40" data-testid="field-when">
              <Input
                label={t('いつ')}
                type="text"
                placeholder={t('例: 2024年夏')}
                value={happenedAt}
                onChange={(e) => setHappenedAt(e.target.value)}
                onClear={() => setHappenedAt('')}
                rightElement={
                  <DatePicker 
                    value={happenedAt} 
                    onChange={setHappenedAt} 
                  />
                }
              />
            </div>

            {/* 2. タイトル */}
            <div className="flex gap-3 items-end" data-testid="field-title">
              <div className="flex-1">
                <Input 
                  label={t('タイトル')} 
                  placeholder={t('例: はじめてのご飯')} 
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <button
                type="button"
                onClick={() => setIsFavorite(!isFavorite)}
                className={`flex-shrink-0 h-[48px] w-[48px] flex items-center justify-center rounded-xl transition-colors ${
                  isFavorite 
                    ? 'bg-yellow-50 dark:bg-yellow-900/30 text-yellow-500' 
                    : 'bg-foreground/5 text-foreground/40 hover:bg-foreground/10'
                }`}
                title={isFavorite ? t('お気に入りから外す') : t('お気に入りに追加')}
              >
                <Icon name="star" filled={isFavorite} size={24} />
              </button>
            </div>

            {/* 3. 誰との思い出か */}
            <div className="flex flex-col gap-2" data-testid="field-who">
              <div className="flex justify-between items-end mb-1">
                <label className="text-sm font-bold">{t('誰との思い出？')}<span className="text-red-500 ml-1">*</span></label>
                <span className="text-xs text-foreground/50">{t('後から追加できます')}</span>
              </div>
              
              <div 
                className="input-field min-h-[56px] flex flex-wrap gap-2 items-center cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                onClick={() => setIsPersonModalOpen(true)}
                data-testid="person-selector"
              >
                {selectedPeople.length === 0 ? (
                  <>
                    <div className="flex items-center gap-1.5 bg-primary/20 dark:bg-primary/30 pl-2 pr-3 py-1 rounded-full border border-primary/30">
                      <div className="w-5 h-5 rounded-full overflow-hidden bg-primary/20 flex-shrink-0 flex items-center justify-center">
                        <Icon name="person" size={12} className="opacity-70" />
                      </div>
                      <span className="text-xs font-bold whitespace-nowrap">{t('自分のみ')}</span>
                    </div>
                    <div className="ml-auto">
                      <Icon name="edit" size={16} className="text-foreground/50" />
                    </div>
                  </>
                ) : (
                  <>
                    {selectedPeople.map(person => (
                      <div key={person.id} className="flex items-center gap-1.5 bg-primary/20 dark:bg-primary/30 pl-2 pr-1 py-1 rounded-full border border-primary/30">
                        <div className="w-5 h-5 rounded-full overflow-hidden bg-primary/20 flex-shrink-0">
                          {person.avatar_url ? (
                            <img src={person.avatar_url} alt={person.name} className="w-full h-full object-cover" />
                          ) : (
                            <Icon name="person" size={12} className="opacity-70 m-auto mt-0.5" />
                          )}
                        </div>
                        <span className="text-xs font-bold whitespace-nowrap">
                          {person.country_code && (
                            <span className="mr-1" title={person.country_code}>
                              {getFlagEmoji(person.country_code)}
                            </span>
                          )}
                          {person.name}
                        </span>
                        <button
                          type="button"
                          className="w-5 h-5 flex items-center justify-center rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition-colors ml-0.5"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedPersonIds(prev => prev.filter(id => id !== person.id));
                          }}
                        >
                          <Icon name="close" size={14} className="opacity-70 hover:opacity-100" />
                        </button>
                      </div>
                    ))}
                    <div className="ml-auto">
                      <Icon name="edit" size={16} className="text-foreground/50" />
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* 4. その他の既存項目（画像・カテゴリ・メモ） */}
            <div className="flex flex-col gap-2" data-testid="field-images">
              <div className="flex justify-between items-end mb-1">
                <label className="text-sm font-bold">{t('思い出の画像 (最大5枚)')}</label>
                <span className="text-xs text-foreground/60 font-medium">{imageUrls.length} / 5 {t('枚')}</span>
              </div>

              {imageUrls.length > 0 && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-start gap-3 bg-foreground/5 p-3 rounded-xl border border-foreground/10">
                    <div className="w-20 h-20 rounded-lg overflow-hidden bg-foreground/10 relative shrink-0 shadow-sm">
                      <img 
                        src={thumbnailUrl || imageUrls[0]} 
                        alt="Thumbnail" 
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex flex-col flex-1 py-1">
                      <span className="text-sm font-bold text-foreground">{t('表紙画像')}</span>
                      <span className="text-xs text-foreground/60 leading-tight mt-0.5 mb-2.5">{t('一覧画面で表示される画像です')}</span>
                      
                      {imageUrls.length > 1 && (
                        <div className="flex gap-2 mb-3 overflow-x-auto p-1">
                          {imageUrls.map((url, idx) => (
                            <button
                              key={url}
                              type="button"
                              onClick={() => {
                                setThumbnailUrl(url);
                                setBaseImageUrl(url);
                              }}
                              className={`relative shrink-0 transition-all ${
                                (thumbnailUrl === url || (!thumbnailUrl && idx === 0))
                                  ? 'opacity-100' 
                                  : 'opacity-50 hover:opacity-80'
                              }`}
                              title={t('この画像を表紙にする')}
                            >
                              <div className={`w-10 h-10 rounded-md overflow-hidden ${
                                (thumbnailUrl === url || (!thumbnailUrl && idx === 0))
                                  ? 'outline outline-2 outline-primary outline-offset-2'
                                  : ''
                              }`}>
                                <img src={url} alt="" className="w-full h-full object-cover" />
                              </div>
                            </button>
                          ))}
                        </div>
                      )}

                      <button 
                        type="button"
                        className="flex items-center justify-center w-fit px-3 py-1.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-sm hover:bg-gray-50 dark:hover:bg-gray-700 text-foreground text-xs font-bold rounded-lg transition-all cursor-pointer active:scale-95"
                        onClick={() => setCropImageSrc(baseImageUrl || imageUrls[0])}
                      >
                        <Icon name="crop" size={14} className="mr-1.5 opacity-80" />
                        {t('位置を調整')}
                      </button>
                    </div>
                  </div>

                  <SortableImageList 
                    images={imageUrls} 
                    onChange={setImageUrls} 
                  />
                </div>
              )}

              {imageUrls.length < 5 && (
                <ImageDropzone onDrop={processFiles} className="flex justify-center mt-2">
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileChange} 
                    accept="image/jpeg, image/png, image/webp, image/gif, image/heic"
                    multiple
                    className="hidden" 
                  />
                  <Button 
                    type="button" 
                    onClick={() => fileInputRef.current?.click()} 
                    variant="icon" 
                    className="bg-primary/20 text-primary hover:bg-primary/30 shadow-sm px-6 h-[42px] rounded-full w-full"
                    disabled={isUploadingImage}
                  >
                    {isUploadingImage ? <Icon name="sync" className="animate-spin" /> : <><Icon name="upload" className="mr-2" />{t('画像をアップロード')}</>}
                  </Button>
                </ImageDropzone>
              )}
            </div>

            <div data-testid="field-categories">
              <CategoryInput categories={categories} onChange={setCategories} />
            </div>

            <div className="flex flex-col gap-2" data-testid="field-description">
              <label className="text-sm font-bold">{t('どんな思い出だったか')}</label>
              <AutoResizeTextarea 
                className="input-field min-h-[160px] max-h-[400px] resize-none"
                placeholder={t('自由に記述...')}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {/* 5. Where（場所）※デフォルト閉じたトグル内に格納 */}
            <LocationAccordion
              value={location}
              onChange={setLocation}
              isOpen={isLocationOpen}
              onToggle={() => setIsLocationOpen(prev => !prev)}
            />
          </div>
        </Card>

        <div className="flex gap-3 mt-4">
          <Button
            type="button"
            variant="secondary"
            className="flex-1 py-4 text-base sm:text-lg"
            disabled={isSubmitting}
            onClick={() => handleSave(true)}
            data-testid="save-and-continue-btn"
          >
            {submitMode === 'continue' ? <><Icon name="sync" className="animate-spin mr-2" />{t('保存中...')}</> : t('保存して次へ')}
          </Button>
          <Button
            type="submit"
            variant="primary"
            className="flex-1 py-4 text-base sm:text-lg"
            disabled={isSubmitting}
            data-testid="save-and-finish-btn"
          >
            {submitMode === 'finish' ? <><Icon name="sync" className="animate-spin mr-2" />{t('保存中...')}</> : t('保存して終了')}
          </Button>
        </div>
      </form>

      {cropImageSrc && (
        <ImageCropperModal
          isOpen={!!cropImageSrc}
          imageSrc={cropImageSrc}
          onClose={() => setCropImageSrc(null)}
          onCropCompleteAction={handleCropComplete}
        />
      )}
      
      {isCropping && (
        <div className="fixed inset-0 z-[9999] bg-white/30 dark:bg-black/30 cursor-wait backdrop-blur-[1px]" />
      )}

      {/* 人物選択モーダル */}
      {!isPeopleLoading && (
        <MultiPersonSelectModal
          isOpen={isPersonModalOpen}
          onClose={() => setIsPersonModalOpen(false)}
          people={people}
          selectedPersonIds={selectedPersonIds}
          onSelectComplete={setSelectedPersonIds}
        />
      )}
    </PageContainer>
  );
}
