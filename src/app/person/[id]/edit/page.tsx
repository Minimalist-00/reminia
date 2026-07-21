"use client";

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { mutate } from 'swr';
import { Input } from '@/components/Input';
import { Textarea } from '@/components/Textarea';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { supabase } from '@/utils/supabase/client';
import { Database } from '@/types/database.types';
import { usePerson } from '@/hooks/usePerson';
import { useRecentTags } from '@/hooks/useRecentTags';
import { compressAndUploadImage } from '@/utils/imageUpload';
import { toast } from 'sonner';
import { ImageCropperModal } from '@/components/ImageCropperModal';
import { CountrySelect } from '@/components/CountrySelect';
import { getAgeDisplayString } from '@/utils/age';
import { useLanguage } from '@/contexts/LanguageContext';
import { PageContainer } from '@/components/PageContainer';
import { ImageDropzone } from '@/components/ImageDropzone';
import { DatePicker } from '@/components/DatePicker';

type ClosenessLevel = Database['public']['Enums']['closeness_level'];

export default function EditPersonPage() {
  const router = useRouter();
  const params = useParams();
  const id = typeof params.id === 'string' ? params.id : '';
  const { t } = useLanguage();
  
  const { person, isLoading } = usePerson(id);
  const [userBirthDateStr, setUserBirthDateStr] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const recentTags = useRecentTags(5);
  const [country, setCountry] = useState('JP');
  const [closeness, setCloseness] = useState<ClosenessLevel>('none');
  const [ageInfo, setAgeInfo] = useState('');
  const [memo, setMemo] = useState('');
  
  const [avatarUrl, setAvatarUrl] = useState('');
  const [metAt, setMetAt] = useState('');
  const [gender, setGender] = useState<Database['public']['Enums']['gender_type'] | ''>('');
  const [contactModes, setContactModes] = useState<string[]>([]);
  
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  
  const [isCropperOpen, setIsCropperOpen] = useState(false);
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  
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
      setAvatarUrl(publicUrl);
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

  // --- Form Draft ---
  const DRAFT_KEY = `draft_person_edit_${id}`;
  const [isDataInitialized, setIsDataInitialized] = useState(false);
  const [isBirthDateLoaded, setIsBirthDateLoaded] = useState(false);

  useEffect(() => {
    const fetchUserBirthDate = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { data } = await supabase
          .from('profiles')
          .select('birth_date')
          .eq('id', session.user.id)
          .maybeSingle();
        if (data?.birth_date) setUserBirthDateStr(data.birth_date);
      }
      setIsBirthDateLoaded(true);
    };
    fetchUserBirthDate();
  }, []);

  useEffect(() => {
    if (!person || !isBirthDateLoaded || isDataInitialized) return;

    const saved = sessionStorage.getItem(DRAFT_KEY);
    let useDraft = false;
    
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Avoid using corrupted empty drafts caused by the previous bug
        if (parsed.name || !person.name) {
          if (parsed.name !== undefined) setName(parsed.name);
          if (parsed.tagInput !== undefined) setTagInput(parsed.tagInput);
          if (parsed.tags !== undefined) setTags(parsed.tags);
          if (parsed.country !== undefined) setCountry(parsed.country);
          if (parsed.closeness !== undefined) setCloseness(parsed.closeness);
          if (parsed.ageInfo !== undefined) setAgeInfo(parsed.ageInfo);
          if (parsed.memo !== undefined) setMemo(parsed.memo);
          if (parsed.avatarUrl !== undefined) setAvatarUrl(parsed.avatarUrl);
          if (parsed.metAt !== undefined) setMetAt(parsed.metAt);
          if (parsed.gender !== undefined) setGender(parsed.gender);
          if (parsed.contactModes !== undefined) setContactModes(parsed.contactModes);
          useDraft = true;
        }
      } catch(e) {}
    }

    if (!useDraft) {
      setName(person.name || '');
      setTags(person.tags || []);
      setCountry(person.country_code || 'JP');
      setCloseness(person.closeness || 'none');
      setAgeInfo(person.age_raw || getAgeDisplayString(person, userBirthDateStr));
      setMemo(person.memo || '');
      setAvatarUrl(person.avatar_url || '');
      setMetAt(person.met_at || '');
      setGender(person.gender || '');
      setContactModes(person.contact_modes || []);
    }
    
    setIsDataInitialized(true);
  }, [person, isBirthDateLoaded, userBirthDateStr, isDataInitialized, id]);

  useEffect(() => {
    if (!isDataInitialized || !person) return;
    const state = { name, tagInput, tags, country, closeness, ageInfo, memo, avatarUrl, metAt, gender, contactModes };
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(state));
  }, [isDataInitialized, person, name, tagInput, tags, country, closeness, ageInfo, memo, avatarUrl, metAt, gender, contactModes, id]);

  const toggleContactMode = (mode: string) => {
    if (contactModes.includes(mode)) {
      setContactModes(contactModes.filter(m => m !== mode));
    } else {
      setContactModes([...contactModes, mode]);
    }
  };
  
  const handleAddTag = () => {
    if (tagInput.trim()) {
      const newTags = tagInput.split(',').map(t => t.trim()).filter(t => t && !tags.includes(t));
      if (newTags.length > 0) {
        setTags([...tags, ...newTags]);
      }
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || isSubmitting) return;
    
    setIsSubmitting(true);
    
    let finalTags = tags;
    if (tagInput.trim()) {
      const newTags = tagInput.split(',').map(t => t.trim()).filter(t => t && !finalTags.includes(t));
      if (newTags.length > 0) {
        finalTags = [...finalTags, ...newTags];
        setTags(finalTags);
        setTagInput('');
      }
    }
    
    const isAgeChanged = ageInfo.trim() !== (person?.age_raw || getAgeDisplayString(person || {}, userBirthDateStr));

    const { error, data: updatedPerson } = await supabase
      .from('people')
      .update({
        name: name.trim(),
        avatar_url: avatarUrl.trim() || null,
        tags: finalTags,
        met_at: metAt || null,
        country_code: country,
        contact_modes: contactModes.length > 0 ? contactModes : null,
        closeness: closeness,
        age_raw: ageInfo.trim() || null,
        gender: gender || null,
        memo: memo.trim() || null,
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      setIsSubmitting(false);
      console.error('Error updating person:', error);
      toast.error(t('エラー'), { description: t('更新に失敗しました') });
      return;
    }
    
    if (isAgeChanged) {
      fetch('/api/parse-age', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personId: id, ageRawText: ageInfo.trim() })
      }).catch(err => console.error('Background AI parsing failed:', err));
    }
    
    // キャッシュを即座に更新する
    mutate(`person-${id}`, updatedPerson);
    mutate('people', (currentPeople: any) => {
      if (!Array.isArray(currentPeople)) return currentPeople;
      return currentPeople.map((p: any) => p.id === id ? updatedPerson : p);
    });
    
    // 確実に再フェッチさせる
    mutate('people');
    
    sessionStorage.removeItem(DRAFT_KEY);
    router.push(`/person/${id}?updated=true`);
  };

  const handleDelete = () => {
    toast(t('本当に削除しますか？'), {
      description: t('この操作は取り消せません。'),
      action: {
        label: t('削除する'),
        onClick: async () => {
          if (isDeleting) return;
          setIsDeleting(true);
          
          // Delete memories first due to foreign key
          await supabase.from('memories').delete().eq('person_id', id);
          const { error } = await supabase.from('people').delete().eq('id', id);
          
          if (error) {
            setIsDeleting(false);
            console.error('Error deleting person:', error);
            toast.error(t('エラー'), { description: t('削除に失敗しました') });
            return;
          }
          
          mutate('people', (currentPeople: any) => {
            if (!Array.isArray(currentPeople)) return currentPeople;
            return currentPeople.filter((p: any) => p.id !== id);
          });
          
          // 確実に再フェッチさせる
          mutate('people');
          toast.success(t('削除が完了しました'));
          router.push('/');
          router.refresh();
        }
      },
      cancel: {
        label: t('キャンセル'),
        onClick: () => {}
      }
    });
  };

  if (isLoading) {
    return (
      <PageContainer title={t('情報を編集')} backHref={`/person/${id}`}>
        <div className="flex items-center justify-center h-[calc(100vh-120px)]">
          <div className="opacity-50 text-lg">{t('読み込み中...')}</div>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer title={t('情報を編集')} backHref={`/person/${id}`}>
      {(isSubmitting || isDeleting) && (
        <div className="fixed inset-0 z-[9999] bg-white/30 dark:bg-black/30 cursor-wait backdrop-blur-[1px]" />
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        <Card>
          <div className="flex flex-col gap-6">
            <Input 
              label={t('名前')} 
              placeholder={t('例: Alice Smith')} 
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            
            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold">{t('プロフィール画像 (任意)')}</label>
              <div className="flex flex-col gap-3">
                {avatarUrl && (
                  <div className="w-20 h-20 bg-gray-100 rounded-full overflow-hidden shadow-sm mx-auto">
                    <img src={avatarUrl} alt="Preview" className="w-full h-full object-cover" />
                  </div>
                )}
                <ImageDropzone onDrop={handleAvatarDrop} className="flex justify-center">
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileChange} 
                    accept="image/jpeg, image/png, image/webp, image/gif, image/heic"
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
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold">{t('タグ (カンマ区切り)')}</label>
              <div className="flex items-start gap-2">
                <Input 
                  placeholder={t('例: 留学, ハッカソン')} 
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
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
                        if (!tags.includes(tag)) {
                          setTags([...tags, tag]);
                        }
                      }}
                      className="text-xs px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              )}
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {tags.map(tag => (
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
              value={country}
              onChange={setCountry}
            />

            <div className="relative z-40">
              <Input 
                label={t('いつ出会ったか')} 
                type="text"
                placeholder={t('例: 2024年、20歳の時')}
                value={metAt}
                onChange={(e) => setMetAt(e.target.value)}
                rightElement={
                  <DatePicker 
                    value={metAt} 
                    onChange={setMetAt} 
                  />
                }
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold">{t('性別')}</label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="gender" value="" checked={gender === ''} onChange={() => setGender('')} className="accent-primary" />
                  <span>{t('未設定')}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="gender" value="male" checked={gender === 'male'} onChange={() => setGender('male')} className="accent-primary" />
                  <span>{t('男性')}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="gender" value="female" checked={gender === 'female'} onChange={() => setGender('female')} className="accent-primary" />
                  <span>{t('女性')}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="gender" value="other" checked={gender === 'other'} onChange={() => setGender('other')} className="accent-primary" />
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
                      checked={contactModes.includes(mode)} 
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
              value={ageInfo}
              onChange={(e) => setAgeInfo(e.target.value)}
            />
            
            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold">{t('親密度')}</label>
              <select 
                className="input-field appearance-none w-full"
                value={closeness}
                onChange={(e) => setCloseness(e.target.value as ClosenessLevel)}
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
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
            />
          </div>
        </Card>

        <div className="flex flex-col gap-3 mt-4">
          <Button type="submit" className="w-full py-2.5 text-base" disabled={isSubmitting}>
            {isSubmitting ? <><Icon name="sync" className="animate-spin mr-2" />{t('保存中...')}</> : t('更新する')}
          </Button>
          
          <Button variant="danger" type="button" onClick={handleDelete} className="w-full py-2.5 text-base mt-2" disabled={isDeleting}>
            {isDeleting ? <><Icon name="sync" className="animate-spin mr-2" />{t('削除中...')}</> : t('このつながりにさよならをする')}
          </Button>
        </div>
      </form>

      <ImageCropperModal
        isOpen={isCropperOpen}
        imageSrc={cropImageSrc}
        onClose={handleCropClose}
        onCropCompleteAction={handleCropComplete}
      />
    </PageContainer>
  );
}
