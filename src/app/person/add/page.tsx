"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { mutate } from 'swr';
import { Input } from '@/components/Input';
import { Textarea } from '@/components/Textarea';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { PageContainer } from '@/components/PageContainer';
import { supabase } from '@/utils/supabase/client';
import { Database } from '@/types/database.types';
import { compressAndUploadImage } from '@/utils/imageUpload';
import { toast } from 'sonner';
import { useRecentTags } from '@/hooks/useRecentTags';
import { getSortValueFromDateString } from '@/utils/date';
import { parsePersonInfo } from '@/app/actions/parsePersonInfo';
import { useLanguage } from '@/contexts/LanguageContext';
import { SortableImageList } from '@/components/SortableImageList';
import { PersonFormFields, PersonFormData } from '@/components/PersonFormFields';
import { ImageCropperModal } from '@/components/ImageCropperModal';
import { ImageDropzone } from '@/components/ImageDropzone';
import { DatePicker } from '@/components/DatePicker';

type ClosenessLevel = Database['public']['Enums']['closeness_level'];

export type MemoryData = {
  id: string;
  title: string;
  happenedAt: string;
  location: string;
  description: string;
  imageUrls: string[];
  thumbnailUrl?: string;
};

export default function AddPersonPage() {
  const router = useRouter();
  const { t } = useLanguage();
  // 思い出追加用 fields
  const [memories, setMemories] = useState<MemoryData[]>([]);
  
  // PersonFormFields state
  const [formData, setFormData] = useState<PersonFormData>({
    name: '',
    avatarUrl: '',
    tags: [],
    country: 'JP',
    metAt: '',
    gender: '',
    contactModes: [],
    ageInfo: '',
    closeness: 'none',
    memo: ''
  });
  const [tagInput, setTagInput] = useState('');
  
  // AI入力用
  const [aiInputText, setAiInputText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [submitMode, setSubmitMode] = useState<'continue' | 'finish' | null>(null);
  
  const [isCropperOpen, setIsCropperOpen] = useState(false);
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  
  const manualInputRef = React.useRef<HTMLDivElement>(null);
  
  // --- Form Draft ---
  const DRAFT_KEY = 'draft_person_add';
  const [isRestored, setIsRestored] = useState(false);

  useEffect(() => {
    const saved = sessionStorage.getItem(DRAFT_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.formData !== undefined) setFormData(parsed.formData);
        if (parsed.tagInput !== undefined) setTagInput(parsed.tagInput);
        if (parsed.memories !== undefined) setMemories(parsed.memories);
        if (parsed.aiInputText !== undefined) setAiInputText(parsed.aiInputText);
      } catch(e) {}
    }
    setIsRestored(true);
  }, []);

  useEffect(() => {
    if (!isRestored) return;
    const state = { formData, tagInput, memories, aiInputText };
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(state));
  }, [isRestored, formData, tagInput, memories, aiInputText]);

  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    // クロップ用に画像のURLを生成してモーダルを開く
    const imageUrl = URL.createObjectURL(file);
    setCropImageSrc(imageUrl);
    setIsCropperOpen(true);
    
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleAvatarDrop = (files: File[]) => {
    if (files.length > 0) {
      const file = files[0];
      const imageUrl = URL.createObjectURL(file);
      setCropImageSrc(imageUrl);
      setIsCropperOpen(true);
    }
  };

  const handleCropComplete = async (croppedFile: File) => {
    setIsCropperOpen(false);
    setIsUploadingImage(true);
    
    const publicUrl = await compressAndUploadImage(croppedFile, { imageType: 'person' });
    if (publicUrl) {
      setFormData(prev => ({ ...prev, avatarUrl: publicUrl }));
    } else {
      toast.error(t('エラー'), { description: t('画像のアップロードに失敗しました') });
    }
    setIsUploadingImage(false);
    
    // Clean up
    if (cropImageSrc) {
      URL.revokeObjectURL(cropImageSrc);
      setCropImageSrc(null);
    }
  };

  const handleCropClose = () => {
    setIsCropperOpen(false);
    if (cropImageSrc) {
      URL.revokeObjectURL(cropImageSrc);
      setCropImageSrc(null);
    }
  };


  const handleAnalyze = async () => {
    if (!aiInputText.trim()) return;
    
    setIsAnalyzing(true);
    try {
      const result = await parsePersonInfo(aiInputText);
      if (result) {
        setFormData(prev => ({
          ...prev,
          name: result.name || prev.name,
          country: result.country_code || prev.country,
          metAt: result.met_at || prev.metAt,
          gender: result.gender || prev.gender,
          contactModes: result.contact_modes?.length > 0 ? result.contact_modes : prev.contactModes,
          ageInfo: result.ageInfoText || prev.ageInfo,
          memo: result.memo ? (prev.memo ? `${prev.memo}\n\n${result.memo}` : result.memo) : prev.memo
        }));
        toast.success(t('成功'), { description: t('情報を自動振り分けしました。各項目を確認・修正してください。') });
        setTimeout(() => {
          manualInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
      } else {
        toast.error(t('エラー'), { description: t('情報の抽出に失敗しました。') });
      }
    } catch (error) {
      console.error(error);
      toast.error(t('エラー'), { description: t('通信エラーが発生しました。') });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSave = async (continueAdding: boolean) => {
    setSubmitMode(continueAdding ? 'continue' : 'finish');
    
    let finalTags = formData.tags;
    if (tagInput.trim()) {
      const newTags = tagInput.split(',').map(t => t.trim()).filter(t => t && !finalTags.includes(t));
      if (newTags.length > 0) {
        finalTags = [...finalTags, ...newTags];
      }
    }
    
    const { error, data: newPerson } = await supabase
      .from('people')
      .insert({
        name: formData.name.trim(),
        avatar_url: formData.avatarUrl?.trim() || null,
        tags: finalTags,
        met_at: formData.metAt || null,
        country_code: formData.country,
        contact_modes: formData.contactModes.length > 0 ? formData.contactModes : null,
        closeness: formData.closeness,
        age_raw: formData.ageInfo.trim() || null,
        gender: formData.gender || null,
        memo: formData.memo.trim() || null,
        custom_order: Date.now(),
      })
      .select()
      .single();

    if (error) {
      setSubmitMode(null);
      console.error('Error saving person:', error.message || error);
      toast.error(t('エラー'), { description: error.message || t('保存に失敗しました') });
      return;
    }

    if (formData.ageInfo.trim() && newPerson) {
      // Fire and forget AI parsing
      fetch('/api/parse-age', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personId: newPerson.id, ageRawText: formData.ageInfo.trim() })
      }).catch(err => console.error('Background AI parsing failed:', err));
    }

    // 思い出も追加する場合
    if (memories.length > 0) {
      const validMemories = memories.filter(m => m.title.trim() || m.description.trim() || m.happenedAt || m.location.trim() || m.imageUrls.length > 0);
      
      if (validMemories.length > 0) {
        const memoryRecords = validMemories.map((m, index) => ({
          person_id: newPerson.id,
          title: m.title.trim() || null,
          happened_at: m.happenedAt || null,
          location: m.location.trim() || null,
          description: m.description.trim() || null,
          image_urls: m.imageUrls.length > 0 ? m.imageUrls : null,
          thumbnail_url: m.thumbnailUrl || null,
          shared_with_ids: [],
          custom_order: Date.now() - index * 1000,
        }));
        
        const { data: insertedMemories, error: memoryError } = await supabase
          .from('memories')
          .insert(memoryRecords)
          .select();
        
        if (memoryError) {
          console.error('Error saving memory:', memoryError);
          toast.error(t('エラー'), { description: t('思い出の保存に一部失敗しました') });
        } else if (insertedMemories && insertedMemories.length > 0) {
          mutate('all-memories', (currentMemories: any) => {
            if (!Array.isArray(currentMemories)) return undefined;
            const newMemories = [...insertedMemories, ...currentMemories];
            return newMemories.sort((a: any, b: any) => {
              const dateA = getSortValueFromDateString(a.happened_at);
              const dateB = getSortValueFromDateString(b.happened_at);
              return dateB - dateA;
            });
          }, { revalidate: false });
          
          mutate(`memories-${newPerson.id}`, (currentMemories: any) => {
            if (!Array.isArray(currentMemories)) return insertedMemories;
            const newMemories = [...insertedMemories, ...currentMemories];
            return newMemories.sort((a: any, b: any) => {
              const dateA = getSortValueFromDateString(a.happened_at);
              const dateB = getSortValueFromDateString(b.happened_at);
              return dateB - dateA;
            });
          }, { revalidate: false });
        }
      }
    }
    
    // キャッシュを即座に更新する
    mutate('people', (currentPeople: any) => {
      if (!currentPeople || !Array.isArray(currentPeople)) return undefined;
      return [newPerson, ...currentPeople];
    });
    
    // 確実に再フェッチさせる
    mutate('people');
    
    if (continueAdding) {
      setSubmitMode(null);
      toast.success(t('成功'), { 
        description: `${formData.name.trim()} ${t('さんを追加しました')}`,
        action: {
          label: t('見る'),
          onClick: () => router.push(`/person/${newPerson.id}`)
        }
      });
      // フォームをリセット
      sessionStorage.removeItem(DRAFT_KEY);
      setFormData({
        name: '',
        avatarUrl: '',
        tags: [],
        country: 'JP',
        metAt: '',
        gender: '',
        contactModes: [],
        ageInfo: '',
        closeness: 'none',
        memo: ''
      });
      setTagInput('');
      setMemories([]);
      setAiInputText('');
      setTimeout(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 100);
    } else {
      sessionStorage.removeItem(DRAFT_KEY);
      toast.success(t('成功'), { 
        description: `${formData.name.trim()} ${t('さんを追加しました')}`,
        action: {
          label: t('見る'),
          onClick: () => router.push(`/person/${newPerson.id}`)
        }
      });
      // 保存後は前の画面へ戻る
      router.back();
    }
  };

  return (
    <PageContainer title={t('新しく出会った人')} onBack={() => router.back()}>
      {submitMode !== null && (
        <div className="fixed inset-0 z-[9999] bg-white/30 dark:bg-black/30 cursor-wait backdrop-blur-[1px]" />
      )}

      {/* タブナビゲーション */}
      <div className="flex bg-foreground/5 p-1 rounded-full mb-2 max-w-sm mx-auto w-full">
        <div className="flex-1 flex items-center justify-center py-2 px-2 text-center text-sm font-bold rounded-full bg-white dark:bg-gray-800 text-foreground shadow-sm whitespace-nowrap">
          {t('単体追加')}
        </div>
        <Link href="/person/bulk-add" className="flex-1 flex items-center justify-center py-2 px-2 text-center text-sm font-bold rounded-full hover:opacity-80 transition-opacity whitespace-nowrap">
          {t('一括追加')}
        </Link>
      </div>

      <div className="flex flex-col gap-6">
        <Card>
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2 mb-2 text-primary">
              <Icon name="smart_toy" size={24} />
              <h2 className="text-lg font-bold">{t('AIで自動振り分け')}</h2>
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {t('出会った時のメモや音声文字起こしなどを入力すると、AIが下の項目に自動で振り分けます。')}
            </p>
            <Textarea 
              label="" 
              placeholder={t('例：昨日、ハッカソンで山田太郎さんと出会った。連絡先はLINEで交換した。年は22歳でアメリカ出身。またぜひ会いたい！')} 
              value={aiInputText}
              onChange={(e) => setAiInputText(e.target.value)}
              rows={4}
            />
            <div className="flex flex-col sm:flex-row gap-2 mt-2">
              <Button 
                type="button" 
                onClick={handleAnalyze} 
                disabled={isAnalyzing || !aiInputText.trim()}
                className="flex-1"
              >
                {isAnalyzing ? (
                  <><Icon name="sync" className="animate-spin mr-2" />{t('解析中...')}</>
                ) : (
                  <><Icon name="auto_awesome" className="mr-2" />{t('AIで解析して入力')}</>
                )}
              </Button>
            </div>
          </div>
        </Card>

        <Card>
          <div ref={manualInputRef} className="flex flex-col gap-6 scroll-mt-20">
            <h2 className="text-lg font-bold mb-2">{t('手動入力・確認')}</h2>
            
            <PersonFormFields 
              data={formData}
              onChange={setFormData}
              onEnterPress={() => handleSave(true)}
              onAvatarClick={() => fileInputRef.current?.click()}
              onAvatarDrop={handleAvatarDrop}
              isUploadingImage={isUploadingImage}
              tagInput={tagInput}
              onTagInputChange={setTagInput}
            />

            {/* Hidden file input for Avatar */}
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileChange} 
              accept="image/jpeg, image/png, image/webp, image/gif, image/heic"
              className="hidden" 
            />

            <div className="border-t border-gray-200 dark:border-gray-800 pt-6 mt-2">
              <h3 className="text-md font-bold mb-4">{t('思い出')}</h3>
              
              <div className="flex flex-col gap-6">
                {memories.map((memory, index) => (
                  <MemoryInputBlock 
                    key={memory.id} 
                    memory={memory} 
                    onChange={(updated) => setMemories(prev => prev.map(m => m.id === updated.id ? updated : m))}
                    onRemove={() => setMemories(prev => prev.filter(m => m.id !== memory.id))}
                    index={index}
                  />
                ))}
              </div>
              
              <button 
                type="button" 
                onClick={() => {
                  setMemories([...memories, { id: crypto.randomUUID(), title: '', happenedAt: '', location: '', description: '', imageUrls: [] }]);
                }}
                className="flex items-center gap-2 text-primary font-bold hover:opacity-80 transition-opacity w-full text-left mt-4"
              >
                <Icon name="add_circle" size={24} />
                <span>{memories.length > 0 ? t('さらに思い出を追加する') : t('思い出も一緒に追加する')}</span>
              </button>
            </div>
          </div>
        </Card>

        <div className="flex gap-4 mt-4">
          <Button 
            type="button" 
            className="flex-1 py-4 text-lg bg-gray-200 text-gray-800 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600" 
            disabled={submitMode !== null}
            onClick={() => handleSave(true)}
          >
            {submitMode === 'continue' ? <><Icon name="sync" className="animate-spin mr-2" />{t('保存中...')}</> : t('保存して次へ')}
          </Button>
          <Button 
            type="button" 
            className="flex-1 py-4 text-lg" 
            disabled={submitMode !== null}
            onClick={() => handleSave(false)}
          >
            {submitMode === 'finish' ? <><Icon name="sync" className="animate-spin mr-2" />{t('保存中...')}</> : t('保存して終了')}
          </Button>
        </div>
      </div>

      <ImageCropperModal
        isOpen={isCropperOpen}
        imageSrc={cropImageSrc}
        onClose={handleCropClose}
        onCropCompleteAction={handleCropComplete}
      />
    </PageContainer>
  );
}


function MemoryInputBlock({ 
  memory, 
  onChange, 
  onRemove,
  index 
}: { 
  memory: MemoryData;
  onChange: (m: MemoryData) => void;
  onRemove: () => void;
  index: number;
}) {
  const { t } = useLanguage();
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  const [isCropping, setIsCropping] = useState(false);

  const handleCropComplete = async (croppedFile: File) => {
    setIsCropping(true);
    const url = await compressAndUploadImage(croppedFile, { imageType: 'memory' });
    if (url) {
      onChange({ ...memory, thumbnailUrl: url });
      toast.success(t('サムネイルを設定しました'));
    } else {
      toast.error(t('サムネイルのアップロードに失敗しました'));
    }
    setIsCropping(false);
    setCropImageSrc(null);
  };



  const processFiles = async (files: File[]) => {
    if (files.length === 0) return;
    
    const availableSlots = 5 - memory.imageUrls.length;
    const filesToUpload = files.slice(0, availableSlots);
    
    if (files.length > availableSlots) {
      toast.warning(t('制限'), { description: t('画像は最大5枚までです。') + `${filesToUpload.length}` + t('枚のみアップロードします。') });
    }
    
    setIsUploading(true);
    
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
      onChange({ ...memory, imageUrls: [...memory.imageUrls, ...newUrls] });
    }
    
    setIsUploading(false);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    await processFiles(files);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="flex flex-col gap-4 pl-3 border-l-2 border-primary/30 relative group pb-4 border-b border-gray-100 dark:border-gray-800 last:border-0">
      <button 
        type="button" 
        onClick={onRemove}
        className="absolute -right-2 -top-2 w-8 h-8 flex items-center justify-center rounded-full bg-red-100 text-red-500 hover:bg-red-200 transition-colors md:opacity-0 md:group-hover:opacity-100 focus:opacity-100"
        title={t('削除')}
      >
        <Icon name="close" size={16} />
      </button>

      <Input 
        label={t('タイトル')} 
        placeholder={t('例: はじめてのご飯')} 
        value={memory.title}
        onChange={(e) => onChange({ ...memory, title: e.target.value })}
      />
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <div className="relative z-40">
            <Input 
              label={t('いつ')} 
              type="text"
              placeholder={t('例: 2024年夏')}
              value={memory.happenedAt}
              onChange={(e) => onChange({ ...memory, happenedAt: e.target.value })}
              onClear={() => onChange({ ...memory, happenedAt: '' })}
              rightElement={
                <DatePicker 
                  value={memory.happenedAt} 
                  onChange={(val) => onChange({ ...memory, happenedAt: val })} 
                />
              }
            />
          </div>
        </div>
        <div className="flex-1">
          <Input 
            label={t('どこで')} 
            placeholder={t('例: 渋谷のカフェ')} 
            value={memory.location}
            onChange={(e) => onChange({ ...memory, location: e.target.value })}
          />
        </div>
      </div>
      <Textarea 
        label={t('どんな思い出だったか')} 
        placeholder={t('自由に記述...')} 
        value={memory.description}
        className="min-h-[160px] max-h-[400px] overflow-y-auto"
        onChange={(e) => onChange({ ...memory, description: e.target.value })}
      />
      
      <div className="flex flex-col gap-2 mt-2">
        <div className="flex justify-between items-end mb-1">
          <label className="text-sm font-bold">{t('思い出の画像 (最大5枚)')}</label>
          <span className="text-xs text-foreground/60 font-medium">{memory.imageUrls.length} / 5 {t('枚')}</span>
        </div>
        
        {memory.imageUrls.length > 0 && (
          <div className="flex flex-col gap-3">
            <div className="flex items-start gap-3 bg-foreground/5 p-3 rounded-xl border border-foreground/10">
              <div className="w-20 h-20 rounded-lg overflow-hidden bg-foreground/10 relative shrink-0 shadow-sm">
                <img 
                  src={memory.thumbnailUrl || memory.imageUrls[0]} 
                  alt="Thumbnail" 
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex flex-col flex-1 py-1">
                <span className="text-sm font-bold text-foreground">{t('表紙画像')}</span>
                <span className="text-xs text-foreground/60 leading-tight mt-0.5 mb-2.5">{t('一覧画面で表示される画像です')}</span>
                
                {memory.imageUrls.length > 1 && (
                  <div className="flex gap-2 mb-3 overflow-x-auto p-1">
                    {memory.imageUrls.map((url, idx) => (
                      <button
                        key={url}
                        type="button"
                        onClick={() => onChange({ ...memory, thumbnailUrl: url })}
                        className={`relative shrink-0 transition-all ${
                          (memory.thumbnailUrl === url || (!memory.thumbnailUrl && idx === 0))
                            ? 'opacity-100' 
                            : 'opacity-50 hover:opacity-80'
                        }`}
                        title={t('この画像を表紙にする')}
                      >
                        <div className={`w-10 h-10 rounded-md overflow-hidden ${
                          (memory.thumbnailUrl === url || (!memory.thumbnailUrl && idx === 0))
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
                  onClick={() => setCropImageSrc(memory.thumbnailUrl || memory.imageUrls[0])}
                >
                  <Icon name="crop" size={14} className="mr-1.5 opacity-80" />
                  {t('位置を調整')}
                </button>
              </div>
            </div>

            <SortableImageList 
              images={memory.imageUrls} 
              onChange={(newUrls) => onChange({ ...memory, imageUrls: newUrls })} 
            />
          </div>
        )}

        {memory.imageUrls.length < 5 && (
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
              disabled={isUploading}
            >
              {isUploading ? <Icon name="sync" className="animate-spin" /> : <><Icon name="upload" className="mr-2" />{t('画像をアップロード')}</>}
            </Button>
          </ImageDropzone>
        )}
      </div>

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
    </div>
  );
}
