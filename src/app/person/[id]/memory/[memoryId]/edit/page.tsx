"use client";

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { mutate } from 'swr';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { supabase } from '@/utils/supabase/client';
import { toast } from 'sonner';
import { compressAndUploadImage } from '@/utils/imageUpload';
import { SortableImageList } from '@/components/SortableImageList';
import { PageContainer } from '@/components/PageContainer';
import { usePeople } from '@/hooks/usePeople';
import { MultiPersonSelectModal } from '@/components/MultiPersonSelectModal';
import { getFlagEmoji } from '@/utils/country';
import { useRecentCategories } from '@/hooks/useRecentCategories';
import { useLanguage } from '@/contexts/LanguageContext';
import { ImageCropperModal } from '@/components/ImageCropperModal';
import { getSortValueFromDateString } from '@/utils/date';

export default function EditMemoryPage() {
  const params = useParams();
  const router = useRouter();
  const personId = typeof params.id === 'string' ? params.id : '';
  const memoryId = typeof params.memoryId === 'string' ? params.memoryId : '';
  const { t } = useLanguage();
  
  const [title, setTitle] = useState('');
  const [happenedAt, setHappenedAt] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [categoryInput, setCategoryInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  const [isCropping, setIsCropping] = useState(false);

  const handleCropComplete = async (croppedFile: File) => {
    setIsCropping(true);
    const url = await compressAndUploadImage(croppedFile);
    if (url) {
      setThumbnailUrl(url);
      toast.success(t('サムネイルを設定しました'));
    } else {
      toast.error(t('サムネイルのアップロードに失敗しました'));
    }
    setIsCropping(false);
    setCropImageSrc(null);
  };

  const recentCategories = useRecentCategories(5);

  const { people, isLoading: isPeopleLoading } = usePeople();
  const [selectedPersonIds, setSelectedPersonIds] = useState<string[]>([]);
  const [isPersonModalOpen, setIsPersonModalOpen] = useState(false);

  // --- Form Draft ---
  const DRAFT_KEY = `draft_memory_edit_${memoryId}`;
  const [isDataInitialized, setIsDataInitialized] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    
    const availableSlots = 5 - imageUrls.length;
    const filesToUpload = files.slice(0, availableSlots);
    
    if (files.length > availableSlots) {
      toast.warning(t('制限'), { description: t('画像は最大5枚までです。') + `${filesToUpload.length}` + t('枚のみアップロードします。') });
    }
    
    setIsUploadingImage(true);
    
    const uploadPromises = filesToUpload.map(file => compressAndUploadImage(file));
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
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  useEffect(() => {
    const fetchMemory = async () => {
      if (!memoryId) return;
      setIsLoading(true);
      const { data, error } = await supabase
        .from('memories')
        .select('*')
        .eq('id', memoryId)
        .single();
        
      if (error || !data) {
        console.error('Error fetching memory:', error);
        toast.error(t('エラー'), { description: t('データの取得に失敗しました') });
        router.push(`/person/${personId}`);
        return;
      }
      
      const saved = sessionStorage.getItem(DRAFT_KEY);
      let useDraft = false;

      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          // Avoid using corrupted empty drafts
          if (parsed.title || !data.title || parsed.description || !data.description) {
            if (parsed.title !== undefined) setTitle(parsed.title);
            if (parsed.happenedAt !== undefined) setHappenedAt(parsed.happenedAt);
            if (parsed.location !== undefined) setLocation(parsed.location);
            if (parsed.description !== undefined) setDescription(parsed.description);
            if (parsed.imageUrls !== undefined) setImageUrls(parsed.imageUrls);
            if (parsed.thumbnailUrl !== undefined) setThumbnailUrl(parsed.thumbnailUrl);
            if (parsed.categories !== undefined) setCategories(parsed.categories);
            if (parsed.selectedPersonIds !== undefined) setSelectedPersonIds(parsed.selectedPersonIds);
            useDraft = true;
          }
        } catch(e) {}
      }

      if (!useDraft) {
        setTitle(data.title || '');
        setHappenedAt(data.happened_at || '');
        setLocation(data.location || '');
        setDescription(data.description || '');
        setImageUrls(data.image_urls || []);
        setThumbnailUrl(data.thumbnail_url || null);
        setCategories(data.categories || []);
        
        // `person_id`と`shared_with_ids`をすべて結合して選択状態にする
        const sharedIds = Array.isArray(data.shared_with_ids) ? data.shared_with_ids : [];
        const initialSelectedIds = Array.from(new Set([personId, data.person_id, ...sharedIds].filter(Boolean) as string[]));
        setSelectedPersonIds(initialSelectedIds);
      }

      setIsLoading(false);
      setIsDataInitialized(true);
    };
    
    fetchMemory();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [memoryId, personId, router]);

  useEffect(() => {
    if (!isDataInitialized || isLoading) return;
    const state = { title, happenedAt, location, description, imageUrls, thumbnailUrl, categories, selectedPersonIds };
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(state));
  }, [isDataInitialized, isLoading, title, happenedAt, location, description, imageUrls, thumbnailUrl, categories, selectedPersonIds, memoryId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!personId || !memoryId || isSubmitting) return;
    
    // Ensure the original person is always included, even if unchecked in UI
    const finalPersonIds = Array.from(new Set([...selectedPersonIds, personId]));
    
    setIsSubmitting(true);
    const { error, data: updatedMemory } = await supabase
      .from('memories')
      .update({
        title: title.trim() || null,
        happened_at: happenedAt || null,
        location: location.trim() || null,
        description: description.trim() || null,
        image_urls: imageUrls.length > 0 ? imageUrls : null,
        thumbnail_url: thumbnailUrl || null,
        categories: categories.length > 0 ? categories : null,
        shared_with_ids: finalPersonIds.length > 1 ? finalPersonIds : null,
      })
      .eq('id', memoryId)
      .select()
      .single();

    if (error) {
      setIsSubmitting(false);
      console.error('Error updating memory:', error);
      toast.error(t('エラー'), { description: t('更新に失敗しました') });
      return;
    }
    
    // 更新されたすべての人物のキャッシュを更新
    finalPersonIds.forEach(targetPersonId => {
      mutate(`memories-${targetPersonId}`, (currentMemories: any) => {
        if (!Array.isArray(currentMemories)) {
          // もしその人のキャッシュがなく、なおかつその人が元のメモリを持っていなかったら新規として扱う
          return [updatedMemory];
        }
        
        const exists = currentMemories.some((m: any) => m.id === memoryId);
        let newMemories;
        
        if (exists) {
          newMemories = currentMemories.map((m: any) => m.id === memoryId ? updatedMemory : m);
        } else {
          newMemories = [...currentMemories, updatedMemory];
        }
        
        return newMemories.sort((a: any, b: any) => {
          const dateA = getSortValueFromDateString(a.happened_at);
          const dateB = getSortValueFromDateString(b.happened_at);
          return dateB - dateA;
        });
      });
    });
    
    // 全体の思い出一覧のキャッシュも更新
    mutate('all-memories');
    
    toast.success(t('思い出を更新しました'));
    
    // 保存後は該当する思い出の詳細ページへ遷移
    sessionStorage.removeItem(DRAFT_KEY);
    router.push(`/person/${personId}?memoryId=${memoryId}`);
  };

  if (isLoading) {
    return (
      <PageContainer title={t('思い出を編集')} backHref={`/person/${personId}?memoryId=${memoryId}`}>
        <div className="flex items-center justify-center h-[calc(100vh-120px)]">
          <div className="opacity-50 text-lg">{t('読み込み中...')}</div>
        </div>
      </PageContainer>
    );
  }

  const selectedPeople = people.filter(p => selectedPersonIds.includes(p.id) || p.id === personId);

  return (
    <PageContainer title={t('思い出を編集')} backHref={`/person/${personId}?memoryId=${memoryId}`}>

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        <Card>
          <div className="flex flex-col gap-6">
            
            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-end mb-1">
                <label className="text-sm font-bold">{t('誰との思い出？')}</label>
              </div>
              
              <div 
                className="input-field min-h-[56px] flex flex-wrap gap-2 items-center cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                onClick={() => setIsPersonModalOpen(true)}
              >
                {selectedPeople.length === 0 ? (
                  <span className="text-foreground/50 text-sm">{t('タップして人物を選択...')}</span>
                ) : (
                  <>
                    {selectedPeople.map(person => (
                      <div key={person.id} className={`flex items-center gap-1.5 bg-primary/20 dark:bg-primary/30 py-1 rounded-full border border-primary/30 ${person.id !== personId ? 'pl-2 pr-1' : 'px-2'}`}>
                        <div className="w-5 h-5 rounded-full overflow-hidden bg-primary/20 flex-shrink-0 flex items-center justify-center">
                          {person.avatar_url ? (
                            <img src={person.avatar_url} alt={person.name} className="w-full h-full object-cover" />
                          ) : (
                            <Icon name="person" size={12} className="opacity-70" />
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
                        {person.id !== personId && (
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
                        )}
                      </div>
                    ))}
                    <div className="ml-auto">
                      <Icon name="edit" size={16} className="text-foreground/50" />
                    </div>
                  </>
                )}
              </div>
            </div>

            <Input 
              label={t('タイトル')} 
              placeholder={t('例: はじめてのご飯')} 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />

            <Input 
              label={t('いつ')} 
              type="text"
              placeholder={t('例: 2024年夏')}
              value={happenedAt}
              onChange={(e) => setHappenedAt(e.target.value)}
              onClear={() => setHappenedAt('')}
              rightElement={
                <div className="relative flex items-center justify-center w-8 h-8 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors">
                  <Icon name="calendar_today" size={20} className="text-gray-500 pointer-events-none" />
                  <input 
                    type="date"
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    onChange={(e) => {
                      if (e.target.value) {
                        setHappenedAt(e.target.value.replace(/-/g, '/'));
                      }
                    }}
                  />
                </div>
              }
            />

            <Input 
              label={t('どこで')} 
              placeholder={t('例: 渋谷のカフェ')} 
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />

            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold">{t('カテゴリ (カンマ区切り)')}</label>
              <div className="flex items-start gap-2">
                <Input 
                  placeholder={t('例: 旅行, 記念日, デート')} 
                  value={categoryInput}
                  onChange={(e) => setCategoryInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      if (categoryInput.trim() && !categories.includes(categoryInput.trim())) {
                        setCategories([...categories, categoryInput.trim()]);
                        setCategoryInput('');
                      }
                    }
                  }}
                />
                <Button 
                  type="button" 
                  onClick={() => {
                    if (categoryInput.trim() && !categories.includes(categoryInput.trim())) {
                      setCategories([...categories, categoryInput.trim()]);
                      setCategoryInput('');
                    }
                  }} 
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
                      onClick={() => {
                        if (!categories.includes(cat)) {
                          setCategories([...categories, cat]);
                        }
                      }}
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
                        onClick={() => setCategories(categories.filter(c => c !== cat))} 
                        className="opacity-50 hover:opacity-100 flex items-center justify-center"
                      >
                        <Icon name="close" size={16} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold">{t('どんな思い出だったか')}</label>
              <textarea 
                className="input-field min-h-[160px] resize-none"
                placeholder={t('自由に記述...')}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            
            <div className="flex flex-col gap-2">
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
                              onClick={() => setThumbnailUrl(url)}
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
                        onClick={() => setCropImageSrc(thumbnailUrl || imageUrls[0])}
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
                <div className="flex justify-center mt-2">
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
                </div>
              )}
            </div>
          </div>
        </Card>

        <Button type="submit" className="w-full py-4 text-lg mt-4" disabled={isSubmitting}>
          {isSubmitting ? <><Icon name="sync" className="animate-spin mr-2" />{t('更新中...')}</> : t('更新する')}
        </Button>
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

      {!isPeopleLoading && (
        <MultiPersonSelectModal
          isOpen={isPersonModalOpen}
          onClose={() => setIsPersonModalOpen(false)}
          people={people}
          selectedPersonIds={Array.from(new Set([...selectedPersonIds, personId]))}
          onSelectComplete={setSelectedPersonIds}
        />
      )}
    </PageContainer>
  );
}
