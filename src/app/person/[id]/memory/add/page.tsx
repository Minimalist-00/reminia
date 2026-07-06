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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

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
      } catch(e) {}
    }
    setIsRestored(true);
  }, [personId]);

  useEffect(() => {
    if (!isRestored) return;
    const state = { title, happenedAt, location, description, imageUrls };
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(state));
  }, [isRestored, title, happenedAt, location, description, imageUrls, personId]);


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
      return newMemories.sort((a, b) => {
        const dateA = a.happened_at ? new Date(a.happened_at).getTime() : 0;
        const dateB = b.happened_at ? new Date(b.happened_at).getTime() : 0;
        return dateB - dateA;
      });
    });
    
    // 保存後はつながり詳細ページへ戻る
    sessionStorage.removeItem(DRAFT_KEY);
    toast.success(t('思い出の作成が完了しました'));
    router.push(`/person/${personId}`);
  };

  return (
    <PageContainer title={t('思い出を追加')} backHref={`/person/${personId}`}>

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        <Card>
          <div className="flex flex-col gap-6">
            <Input 
              label={t('タイトル')} 
              placeholder={t('例: はじめてのご飯')} 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />

            <Input 
              label={t('いつ')} 
              type="date"
              value={happenedAt}
              onChange={(e) => setHappenedAt(e.target.value)}
              onClear={() => setHappenedAt('')}
            />

            <Input 
              label={t('どこで')} 
              placeholder={t('例: 渋谷のカフェ')} 
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />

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
              
              <SortableImageList images={imageUrls} onChange={setImageUrls} />

              {imageUrls.length < 5 && (
                <div className="flex justify-center mt-2">
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileChange} 
                    accept="image/*" 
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
    </PageContainer>
  );
}
