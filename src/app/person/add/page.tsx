"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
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
import { compressAndUploadImage } from '@/utils/imageUpload';
import { showAlert } from '@/utils/alert';
import { ImageCropperModal } from '@/components/ImageCropperModal';
import { useRecentTags } from '@/hooks/useRecentTags';

type ClosenessLevel = Database['public']['Enums']['closeness_level'];

export default function AddPersonPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const recentTags = useRecentTags(5);
  const [country, setCountry] = useState('JP');
  const [closeness, setCloseness] = useState<ClosenessLevel>('none');
  const [ageInfo, setAgeInfo] = useState('');
  const [memo, setMemo] = useState('');
  
  // New fields
  const [avatarUrl, setAvatarUrl] = useState('');
  const [metAt, setMetAt] = useState('');
  const [gender, setGender] = useState<Database['public']['Enums']['gender_type'] | ''>('');
  const [contactModes, setContactModes] = useState<string[]>([]);
  
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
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
      showAlert('エラー', '画像のアップロードに失敗しました', 'error');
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
    
    setIsSubmitting(true);
    
    let birth_year: number | null = null;
    if (ageInfo.trim()) {
      const result = await parseAgeInfo(ageInfo.trim());
      birth_year = result.birthYear;
    }

    const { error, data: newPerson } = await supabase
      .from('people')
      .insert({
        name: name.trim(),
        avatar_url: avatarUrl.trim() || null,
        tags: tags,
        met_at: metAt || null,
        country_code: country,
        contact_modes: contactModes.length > 0 ? contactModes : null,
        closeness: closeness,
        birth_year: birth_year,
        gender: gender || null,
        memo: memo.trim() || null,
      })
      .select()
      .single();

    setIsSubmitting(false);

    if (error) {
      console.error('Error saving person:', error);
      showAlert('エラー', '保存に失敗しました', 'error');
      return;
    }
    
    // キャッシュを即座に更新する
    mutate('people', (currentPeople: any) => {
      if (!Array.isArray(currentPeople)) return [newPerson];
      return [newPerson, ...currentPeople];
    });
    
    // 保存後はトップへ戻る
    router.push('/');
  };

  return (
    <main className="flex-1 p-6 relative pb-24">
      <header className="flex items-center gap-4 mb-8">
        <Link href="/">
          <Button variant="icon">
            <Icon name="arrow_back" />
          </Button>
        </Link>
        <h1 className="text-2xl font-bold">新しく出会った人</h1>
      </header>

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        <Card>
          <div className="flex flex-col gap-6">
            <Input 
              label="名前" 
              placeholder="例: Alice Smith" 
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            
            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold ml-1">プロフィール画像 (任意)</label>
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
                    {isUploadingImage ? <Icon name="sync" className="animate-spin" /> : <><Icon name="upload" className="mr-2" />画像をアップロード</>}
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold ml-1">出会ったきっかけ (タグ)</label>
              <div className="flex gap-2">
                <Input 
                  placeholder="例: 留学, ハッカソン" 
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
                  <span className="text-xs text-gray-500 my-auto">最近:</span>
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

            <Input 
              label="国籍 (国旗表示用 e.g. JP)" 
              placeholder="例: JP, US" 
              value={country}
              onChange={(e) => setCountry(e.target.value.toUpperCase())}
            />

            <Input 
              label="いつ出会ったか" 
              type="date"
              value={metAt}
              onChange={(e) => setMetAt(e.target.value)}
            />

            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold ml-1">性別</label>
              <div className="flex gap-4 ml-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="gender" value="" checked={gender === ''} onChange={() => setGender('')} className="accent-primary" />
                  <span>未設定</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="gender" value="male" checked={gender === 'male'} onChange={() => setGender('male')} className="accent-primary" />
                  <span>男性</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="gender" value="female" checked={gender === 'female'} onChange={() => setGender('female')} className="accent-primary" />
                  <span>女性</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="gender" value="other" checked={gender === 'other'} onChange={() => setGender('other')} className="accent-primary" />
                  <span>その他</span>
                </label>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold ml-1">連絡手段</label>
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
              label="年齢・年齢差情報 (AIが自動計算します)" 
              placeholder="例: 22歳, 3歳年下, 2000年生まれ" 
              value={ageInfo}
              onChange={(e) => setAgeInfo(e.target.value)}
            />
            
            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold ml-1">親密度</label>
              <select 
                className="input-field appearance-none"
                value={closeness}
                onChange={(e) => setCloseness(e.target.value as ClosenessLevel)}
              >
                <option value="none">無 (連絡をとる気がない)</option>
                <option value="level_1">★ (繋がりがある)</option>
                <option value="level_2">★★ (会う機会があれば)</option>
                <option value="level_3">★★★ (会いたい！)</option>
                <option value="special">特別 (特別な存在)</option>
              </select>
            </div>
            
            <Textarea 
              label="メモ" 
              placeholder="自由に記述..." 
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
            />
          </div>
        </Card>

        <Button type="submit" className="w-full py-4 text-lg mt-4" disabled={isSubmitting}>
          {isSubmitting ? '保存中...' : '保存する'}
        </Button>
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
