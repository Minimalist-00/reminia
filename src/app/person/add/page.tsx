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
import { PageContainer } from '@/components/PageContainer';
import { supabase } from '@/utils/supabase/client';
import { Database } from '@/types/database.types';
import { parseAgeInfo } from '@/app/actions/parseAge';
import { compressAndUploadImage } from '@/utils/imageUpload';
import { toast } from 'sonner';
import { ImageCropperModal } from '@/components/ImageCropperModal';
import { useRecentTags } from '@/hooks/useRecentTags';
import { parsePersonInfo } from '@/app/actions/parsePersonInfo';
import { CountrySelect } from '@/components/CountrySelect';
import { useLanguage } from '@/contexts/LanguageContext';

type ClosenessLevel = Database['public']['Enums']['closeness_level'];

export default function AddPersonPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [name, setName] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const recentTags = useRecentTags(5);
  const [country, setCountry] = useState('JP');
  const [closeness, setCloseness] = useState<ClosenessLevel>('none');
  const [ageInfo, setAgeInfo] = useState('');
  const [memo, setMemo] = useState('');
  
  // 思い出追加用 fields
  const [isAddMemoryOpen, setIsAddMemoryOpen] = useState(false);
  const [memoryTitle, setMemoryTitle] = useState('');
  const [memoryDate, setMemoryDate] = useState('');
  const [memoryDescription, setMemoryDescription] = useState('');
  
  // New fields
  const [avatarUrl, setAvatarUrl] = useState('');
  const [metAt, setMetAt] = useState('');
  const [gender, setGender] = useState<Database['public']['Enums']['gender_type'] | ''>('');
  const [contactModes, setContactModes] = useState<string[]>([]);
  
  // AI入力用
  const [aiInputText, setAiInputText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [submitMode, setSubmitMode] = useState<'continue' | 'finish' | null>(null);
  
  const [isCropperOpen, setIsCropperOpen] = useState(false);
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  
  const manualInputRef = React.useRef<HTMLDivElement>(null);
  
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

  const handleAnalyze = async () => {
    if (!aiInputText.trim()) return;
    
    setIsAnalyzing(true);
    try {
      const result = await parsePersonInfo(aiInputText);
      if (result) {
        if (result.name) setName(result.name);
        if (result.country_code) setCountry(result.country_code);
        if (result.met_at) setMetAt(result.met_at);
        if (result.gender) setGender(result.gender);
        if (result.contact_modes && result.contact_modes.length > 0) {
          setContactModes(result.contact_modes);
        }
        if (result.ageInfoText) {
          setAgeInfo(result.ageInfoText);
        }
        if (result.memo) {
          // 既存のメモとマージ
          setMemo(prev => prev ? `${prev}\n\n${result.memo}` : result.memo);
        }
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
    
    let finalBirthDate: string | null = null;
    let finalBirthMonthDay: string | null = null;
    let finalAgeDiff: number | null = null;
    
    if (ageInfo.trim()) {
      const result = await parseAgeInfo(ageInfo.trim());
      finalBirthDate = result.birthDate;
      finalBirthMonthDay = result.birthMonthDay;
      finalAgeDiff = result.ageDifference;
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
        birth_date: finalBirthDate,
        birth_month_day: finalBirthMonthDay,
        age_difference: finalAgeDiff,
        gender: gender || null,
        memo: memo.trim() || null,
      })
      .select()
      .single();

    if (error) {
      setSubmitMode(null);
      console.error('Error saving person:', error);
      toast.error(t('エラー'), { description: t('保存に失敗しました') });
      return;
    }

    // 思い出も追加する場合
    if (isAddMemoryOpen && (memoryTitle.trim() || memoryDescription.trim() || memoryDate)) {
      const { error: memoryError } = await supabase
        .from('memories')
        .insert({
          person_id: newPerson.id,
          title: memoryTitle.trim() || t('無題の思い出'),
          happened_at: memoryDate || null,
          description: memoryDescription.trim() || null,
          shared_with_ids: [],
        });
      
      if (memoryError) {
        console.error('Error saving memory:', memoryError);
        toast.error(t('エラー'), { description: t('思い出の保存に一部失敗しました') });
      } else {
        mutate('memories');
      }
    }
    
    // キャッシュを即座に更新する
    mutate('people', (currentPeople: any) => {
      if (!Array.isArray(currentPeople)) return [newPerson];
      return [newPerson, ...currentPeople];
    });
    
    if (continueAdding) {
      setSubmitMode(null);
      toast.success(t('成功'), { description: `${name.trim()} ${t('さんを追加しました')}` });
      // フォームをリセット
      setName('');
      setTagInput('');
      setTags([]);
      setCountry('JP');
      setCloseness('none');
      setAgeInfo('');
      setMemo('');
      setMemoryTitle('');
      setMemoryDate('');
      setMemoryDescription('');
      setIsAddMemoryOpen(false);
      setAvatarUrl('');
      setMetAt('');
      setGender('');
      setContactModes([]);
      setAiInputText('');
      setTimeout(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 100);
    } else {
      toast.success(t('成功'), { description: `${name.trim()} ${t('さんを追加しました')}` });
      // 保存後はトップへ戻る
      router.push('/');
    }
  };

  return (
    <PageContainer title={t('新しく出会った人')} backHref="/">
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
            <Input 
              label={t('名前')} 
              placeholder={t('例: Alice Smith')} 
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSave(true);
                }
              }}
            />
            
            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold">{t('プロフィール画像 (任意)')}</label>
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
              <label className="text-sm font-bold">{t('コミュニティ / 共通点 (タグ)')}</label>
              <div className="flex items-start gap-2">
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

            <Input 
              label={t('いつ出会ったか')} 
              type="text"
              placeholder={t('例: 2024年、20歳の時、10年前')}
              value={metAt}
              onChange={(e) => setMetAt(e.target.value)}
            />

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

            <div className="border-t border-gray-200 dark:border-gray-800 pt-6 mt-2">
              <button 
                type="button" 
                onClick={() => setIsAddMemoryOpen(!isAddMemoryOpen)}
                className="flex items-center gap-2 text-primary font-bold hover:opacity-80 transition-opacity w-full text-left"
              >
                <Icon name={isAddMemoryOpen ? "keyboard_arrow_up" : "add_circle"} size={24} />
                <span>{t('思い出も一緒に追加する')}</span>
              </button>
              
              {isAddMemoryOpen && (
                <div className="flex flex-col gap-4 mt-4 pl-3 border-l-2 border-primary/30">
                  <Input 
                    label={t('思い出のタイトル')} 
                    placeholder={t('例: 初めて会ったハッカソン')} 
                    value={memoryTitle}
                    onChange={(e) => setMemoryTitle(e.target.value)}
                  />
                  <Input 
                    label={t('思い出の日付')} 
                    type="date"
                    value={memoryDate}
                    onChange={(e) => setMemoryDate(e.target.value)}
                  />
                  <Textarea 
                    label={t('思い出の詳細')} 
                    placeholder={t('どんな出来事があったか、エピソードなど')} 
                    value={memoryDescription}
                    onChange={(e) => setMemoryDescription(e.target.value)}
                  />
                </div>
              )}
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
