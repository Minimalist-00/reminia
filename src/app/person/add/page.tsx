"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { mutate } from 'swr';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { supabase } from '@/utils/supabase/client';
import { Database } from '@/types/database.types';
import { parseAgeInfo } from '@/app/actions/parseAge';

type ClosenessLevel = Database['public']['Enums']['closeness_level'];

export default function AddPersonPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [country, setCountry] = useState('JP');
  const [closeness, setCloseness] = useState<ClosenessLevel>('none');
  const [ageInfo, setAgeInfo] = useState('');
  const [memo, setMemo] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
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
    if (!name.trim()) return;
    
    setIsSubmitting(true);
    
    let birth_year: number | null = null;
    if (ageInfo.trim()) {
      const result = await parseAgeInfo(ageInfo.trim());
      birth_year = result.birthYear;
    }

    const { error } = await supabase
      .from('people')
      .insert({
        name: name.trim(),
        tags: tags,
        country_code: country,
        closeness: closeness,
        birth_year: birth_year,
        memo: memo.trim() || null,
      });

    setIsSubmitting(false);

    if (error) {
      console.error('Error saving person:', error);
      alert('保存に失敗しました');
      return;
    }
    
    // キャッシュを破棄して再取得させる
    mutate('people');
    
    // 保存後はトップへ戻る
    router.push('/');
    router.refresh();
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
              label="名前 (必須)" 
              placeholder="例: Alice Smith" 
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />

            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold ml-1">出会ったきっかけ (タグ)</label>
              <div className="flex gap-2">
                <Input 
                  placeholder="例: 留学, ハッカソン" 
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
                />
                <Button type="button" onClick={handleAddTag}>追加</Button>
              </div>
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {tags.map(tag => (
                    <span key={tag} className="text-sm bg-primary/20 text-foreground px-3 py-1 rounded-full flex items-center gap-1">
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
              label="年齢・年齢差情報 (AIが自動計算します)" 
              placeholder="例: 22歳, 3歳年下, 2000年生まれ" 
              value={ageInfo}
              onChange={(e) => setAgeInfo(e.target.value)}
            />
            
            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold ml-1">親密度</label>
              <select 
                className="input-field appearance-none bg-white"
                value={closeness}
                onChange={(e) => setCloseness(e.target.value as ClosenessLevel)}
              >
                <option value="none">無 (連絡をとる気がない)</option>
                <option value="level_1">☆ (繋がりがある)</option>
                <option value="level_2">☆☆ (会う機会があれば)</option>
                <option value="level_3">☆☆☆ (会いたい！)</option>
                <option value="special">特別 (特別な存在)</option>
              </select>
            </div>
            
            <Input 
              label="メモ" 
              placeholder="自由に記述..." 
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
            />
          </div>
        </Card>

        <Button type="submit" className="w-full py-4 text-lg mt-4" disabled={isSubmitting || !name.trim()}>
          {isSubmitting ? '保存中...' : '保存する'}
        </Button>
      </form>
    </main>
  );
}
