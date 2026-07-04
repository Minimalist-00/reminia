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
import { parseAgeInfo } from '@/app/actions/parseAge';
import { usePerson } from '@/hooks/usePerson';
import { compressAndUploadImage } from '@/utils/imageUpload';
import { toast } from 'sonner';
import { ImageCropperModal } from '@/components/ImageCropperModal';
import { CountrySelect } from '@/components/CountrySelect';
import { getAgeDisplayString } from '@/utils/age';
import { useLanguage } from '@/contexts/LanguageContext';

type ClosenessLevel = Database['public']['Enums']['closeness_level'];

export default function EditPersonPage() {
  const router = useRouter();
  const params = useParams();
  const id = typeof params.id === 'string' ? params.id : '';
  const { t } = useLanguage();
  
  const { person, isLoading } = usePerson(id);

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

  const handleCropComplete = async (croppedFile: File) => {
    setIsCropperOpen(false);
    setIsUploadingImage(true);
    
    const publicUrl = await compressAndUploadImage(croppedFile);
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

  useEffect(() => {
    if (person) {
      setName(person.name || '');
      setTags(person.tags || []);
      setCountry(person.country_code || 'JP');
      setCloseness(person.closeness || 'none');
      setAgeInfo(getAgeDisplayString(person));
      setMemo(person.memo || '');
      setAvatarUrl(person.avatar_url || '');
      setMetAt(person.met_at || '');
      setGender(person.gender || '');
      setContactModes(person.contact_modes || []);
    }
  }, [person]);

  const toggleContactMode = (mode: string) => {
    if (contactModes.includes(mode)) {
      setContactModes(contactModes.filter(m => m !== mode));
    } else {
      setContactModes([...contactModes, mode]);
    }
  };
  
  const handleAddTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    
    setIsSubmitting(true);
    
    let finalBirthDate: string | null = person?.birth_date || null;
    let finalBirthMonthDay: string | null = person?.birth_month_day || null;
    let finalAgeDiff: number | null = person?.age_difference ?? null;

    if (ageInfo.trim() && ageInfo.trim() !== getAgeDisplayString(person || {})) {
      const result = await parseAgeInfo(ageInfo.trim());
      finalBirthDate = result.birthDate;
      finalBirthMonthDay = result.birthMonthDay;
      finalAgeDiff = result.ageDifference;
    }

    const { error, data: updatedPerson } = await supabase
      .from('people')
      .update({
        name: name.trim(),
        avatar_url: avatarUrl.trim() || null,
        tags: tags,
        met_at: metAt || null,
        country_code: country,
        contact_modes: contactModes.length > 0 ? contactModes : null,
        closeness: closeness,
        birth_date: finalBirthDate,
        birth_month_day: finalBirthMonthDay,
        age_difference: finalAgeDiff,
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
    
    // キャッシュを即座に更新する
    mutate(`person-${id}`, updatedPerson);
    mutate('people', (currentPeople: any) => {
      if (!Array.isArray(currentPeople)) return currentPeople;
      return currentPeople.map((p: any) => p.id === id ? updatedPerson : p);
    });
    
    router.push(`/person/${id}?updated=true`);
  };

  const handleDelete = async () => {
    const isConfirmed = window.confirm(t('本当に削除しますか？この操作は取り消せません。'));
    if (!isConfirmed) return;
    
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
    
    mutate('people');
    router.push('/');
    router.refresh();
  };

  if (isLoading) {
    return (
      <main className="flex-1 p-6 relative pb-24">
        <header className="sticky top-0 z-50 flex items-center justify-between bg-background/80 backdrop-blur-md pt-6 pb-4 -mt-6 -mx-6 px-6 mb-6 border-b border-foreground/5 shadow-sm">
          <div className="flex items-center gap-3">
            <Link href={`/person/${id}`} className="flex items-center justify-center w-10 h-10 -ml-2">
              <Button variant="icon" className="w-10 h-10 !p-0">
                <Icon name="arrow_back" />
              </Button>
            </Link>
            <h1 className="text-xl font-bold">{t('情報を編集')}</h1>
          </div>
        </header>
        <div className="flex items-center justify-center h-[calc(100vh-120px)]">
          <div className="opacity-50 text-lg">{t('読み込み中...')}</div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 p-6 relative pb-24">
      <header className="sticky top-0 z-50 flex items-center justify-between bg-background/80 backdrop-blur-md pt-6 pb-4 -mt-6 -mx-6 px-6 mb-6 border-b border-foreground/5 shadow-sm">
        <div className="flex items-center gap-3">
          <Link href={`/person/${id}`} className="flex items-center justify-center w-10 h-10 -ml-2">
            <Button variant="icon" className="w-10 h-10 !p-0">
              <Icon name="arrow_back" />
            </Button>
          </Link>
          <h1 className="text-xl font-bold">{t('情報を編集')}</h1>
        </div>
      </header>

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
              <label className="text-sm font-bold ml-1">{t('プロフィール画像 (任意)')}</label>
              <div className="flex flex-col gap-3">
                {avatarUrl && (
                  <div className="w-20 h-20 bg-gray-100 rounded-full overflow-hidden shadow-sm mx-auto">
                    <img src={avatarUrl} alt="Preview" className="w-full h-full object-cover" />
                  </div>
                )}
                <div className="flex justify-center">
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileChange} 
                    accept="image/*" 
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
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold ml-1">{t('コミュニティ / 共通点 (タグ)')}</label>
              <div className="flex gap-2">
                <Input 
                  placeholder={t('例: 留学, ハッカソン')} 
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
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
                      <button type="button" onClick={() => removeTag(tag)} className="opacity-50 hover:opacity-100">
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

            <Input 
              label={t('いつ出会ったか')} 
              type="date"
              value={metAt}
              onChange={(e) => setMetAt(e.target.value)}
            />

            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold ml-1">{t('性別')}</label>
              <div className="flex gap-4 ml-1">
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
              <label className="text-sm font-bold ml-1">{t('連絡手段')}</label>
              <div className="flex flex-wrap gap-3 ml-1">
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
              <label className="text-sm font-bold ml-1">{t('親密度')}</label>
              <select 
                className="input-field appearance-none w-[100%]"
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
          <Button type="submit" className="w-full py-4 text-lg" disabled={isSubmitting}>
            {isSubmitting ? <><Icon name="sync" className="animate-spin mr-2" />{t('保存中...')}</> : t('更新する')}
          </Button>
          
          <Button variant="danger" type="button" onClick={handleDelete} className="w-full py-4 text-lg mt-8" disabled={isDeleting}>
            {isDeleting ? <><Icon name="sync" className="animate-spin mr-2" />{t('削除中...')}</> : t('このつながりを削除')}
          </Button>
        </div>
      </form>

      <ImageCropperModal
        isOpen={isCropperOpen}
        imageSrc={cropImageSrc}
        onClose={handleCropClose}
        onCropCompleteAction={handleCropComplete}
      />
    </main>
  );
}
