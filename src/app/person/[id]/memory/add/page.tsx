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
import { useLanguage } from '@/contexts/LanguageContext';
import { useRecentCategories } from '@/hooks/useRecentCategories';
import { ImageCropperModal } from '@/components/ImageCropperModal';
import { CategoryInput } from '@/components/CategoryInput';
import { getSortValueFromDateString } from '@/utils/date';

export default function AddMemoryPage() {
  const params = useParams();
  const router = useRouter();
  const personId = typeof params.id === 'string' ? params.id : '';
  const { t } = useLanguage();
  
  const [title, setTitle] = useState('');
  const [happenedAt, setHappenedAt] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [baseImageUrl, setBaseImageUrl] = useState<string | null>(null);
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
  


  // --- Form Draft ---
  const DRAFT_KEY = `draft_memory_add_${personId}`;
  const [isRestored, setIsRestored] = useState(false);

  useEffect(() => {
    const saved = sessionStorage.getItem(DRAFT_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.title !== undefined) setTitle(parsed.title);
        if (parsed.happenedAt !== undefined) setHappenedAt(parsed.happenedAt);
        if (parsed.location !== undefined) setLocation(parsed.location);
        if (parsed.description !== undefined) setDescription(parsed.description);
        if (parsed.imageUrls !== undefined) setImageUrls(parsed.imageUrls);
        if (parsed.thumbnailUrl !== undefined) setThumbnailUrl(parsed.thumbnailUrl);
        if (parsed.baseImageUrl !== undefined) setBaseImageUrl(parsed.baseImageUrl);
        if (parsed.categories !== undefined) setCategories(parsed.categories);
      } catch(e) {}
    }
    setIsRestored(true);
  }, [personId]);

  useEffect(() => {
    if (!isRestored) return;
    const state = { title, happenedAt, location, description, imageUrls, thumbnailUrl, baseImageUrl, categories };
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(state));
  }, [isRestored, title, happenedAt, location, description, imageUrls, thumbnailUrl, baseImageUrl, categories, personId]);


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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!personId || isSubmitting) return;
    
    setIsSubmitting(true);

    const { error, data: newMemory } = await supabase
      .from('memories')
      .insert({
        person_id: personId,
        title: title.trim() || null,
        happened_at: happenedAt || null,
        location: location.trim() || null,
        description: description.trim() || null,
        image_urls: imageUrls.length > 0 ? imageUrls : null,
        thumbnail_url: thumbnailUrl || null,
        categories: categories.length > 0 ? categories : null,
      })
      .select()
      .single();

    if (error) {
      setIsSubmitting(false);
      console.error('Error saving memory:', error);
      toast.error(t('エラー'), { description: t('保存に失敗しました') });
      return;
    }
    
    // キャッシュを即座に更新し、日付の降順でソートする
    mutate(`memories-${personId}`, (currentMemories: any) => {
      if (!Array.isArray(currentMemories)) return [newMemory];
      const newMemories = [newMemory, ...currentMemories];
      return newMemories.sort((a: any, b: any) => {
        const dateA = getSortValueFromDateString(a.happened_at);
        const dateB = getSortValueFromDateString(b.happened_at);
        return dateB - dateA;
      });
    });
    
    // 全体の思い出一覧のキャッシュも更新
    mutate('all-memories', (currentMemories: any) => {
      if (!Array.isArray(currentMemories)) return undefined; // キャッシュ未ロードなら再フェッチに任せる
      const newMemories = [newMemory, ...currentMemories];
      return newMemories.sort((a: any, b: any) => {
        const dateA = getSortValueFromDateString(a.happened_at);
        const dateB = getSortValueFromDateString(b.happened_at);
        return dateB - dateA;
      });
    }, { revalidate: false });
    
    // 保存後は前の画面へ戻る
    sessionStorage.removeItem(DRAFT_KEY);
    toast.success(t('思い出の作成が完了しました'));
    sessionStorage.setItem('timeless_reopenMemoryId', newMemory.id);
    router.back();
  };

  return (
    <PageContainer title={t('思い出を追加')} onBack={() => router.back()}>

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        <Card>
          <div className="flex flex-col gap-6">
            <Input 
              label={t('タイトル')} 
              placeholder={t('例: はじめてのご飯')} 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />

            <div className="flex flex-col gap-2 mt-4 mb-2">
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
                        className="w-full h-full object-cover select-none pointer-events-none"
                        style={{ WebkitUserDrag: 'none', WebkitTouchCallout: 'none' } as React.CSSProperties}
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                    <div className="flex flex-col flex-1 py-1">
                      <span className="text-sm font-bold text-foreground">{t('表紙画像')}</span>
                      <span className="text-xs text-foreground/60 leading-tight mt-0.5 mb-2.5">{t('一覧画面で表示される画像です')}</span>
                      
                      {imageUrls.length > 1 && (
                        <div className="flex flex-wrap gap-2 mb-3 p-1">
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
                                <img 
                                  src={url} 
                                  alt="" 
                                  className="w-full h-full object-cover select-none pointer-events-none" 
                                  style={{ WebkitUserDrag: 'none', WebkitTouchCallout: 'none' } as React.CSSProperties}
                                  loading="lazy"
                                  decoding="async"
                                />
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

            <CategoryInput categories={categories} onChange={setCategories} />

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
          {isSubmitting ? <><Icon name="sync" className="animate-spin mr-2" />{t('保存中...')}</> : t('保存する')}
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
    </PageContainer>
  );
}
