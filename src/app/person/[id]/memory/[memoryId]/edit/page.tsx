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
import { showAlert } from '@/utils/alert';

export default function EditMemoryPage() {
  const params = useParams();
  const router = useRouter();
  const personId = typeof params.id === 'string' ? params.id : '';
  const memoryId = typeof params.memoryId === 'string' ? params.memoryId : '';
  
  const [title, setTitle] = useState('');
  const [happenedAt, setHappenedAt] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrlsStr, setImageUrlsStr] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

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
        showAlert('エラー', 'データの取得に失敗しました', 'error');
        router.push(`/person/${personId}`);
        return;
      }
      
      setTitle(data.title || '');
      setHappenedAt(data.happened_at || '');
      setLocation(data.location || '');
      setDescription(data.description || '');
      setImageUrlsStr((data.image_urls || []).join(', '));
      setIsLoading(false);
    };
    
    fetchMemory();
  }, [memoryId, personId, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!personId || !memoryId) return;
    
    setIsSubmitting(true);
    
    const imageUrls = imageUrlsStr
      .split(',')
      .map(url => url.trim())
      .filter(url => url.length > 0);

    const { error, data: updatedMemory } = await supabase
      .from('memories')
      .update({
        title: title.trim() || null,
        happened_at: happenedAt || null,
        location: location.trim() || null,
        description: description.trim() || null,
        image_urls: imageUrls.length > 0 ? imageUrls : null,
      })
      .eq('id', memoryId)
      .select()
      .single();

    setIsSubmitting(false);

    if (error) {
      console.error('Error updating memory:', error);
      showAlert('エラー', '更新に失敗しました', 'error');
      return;
    }
    
    // キャッシュを即座に更新し、日付の降順でソートする
    mutate(`memories-${personId}`, (currentMemories: any) => {
      if (!Array.isArray(currentMemories)) return [updatedMemory];
      const newMemories = currentMemories.map((m: any) => m.id === memoryId ? updatedMemory : m);
      return newMemories.sort((a: any, b: any) => {
        const dateA = a.happened_at ? new Date(a.happened_at).getTime() : 0;
        const dateB = b.happened_at ? new Date(b.happened_at).getTime() : 0;
        return dateB - dateA;
      });
    });
    
    // 保存後は人物詳細ページへ戻る
    router.push(`/person/${personId}`);
  };

  if (isLoading) {
    return <div className="p-6 text-center">読み込み中...</div>;
  }

  return (
    <main className="flex-1 p-6 relative pb-24">
      <header className="flex items-center gap-4 mb-8">
        <Link href={`/person/${personId}`}>
          <Button variant="icon">
            <Icon name="arrow_back" />
          </Button>
        </Link>
        <h1 className="text-2xl font-bold">思い出を編集</h1>
      </header>

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        <Card>
          <div className="flex flex-col gap-6">
            <Input 
              label="タイトル" 
              placeholder="例: はじめてのご飯" 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />

            <Input 
              label="いつ" 
              type="date"
              value={happenedAt}
              onChange={(e) => setHappenedAt(e.target.value)}
            />

            <Input 
              label="どこで" 
              placeholder="例: 渋谷のカフェ" 
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />

            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold ml-1">どんな思い出だったか</label>
              <textarea 
                className="input-field min-h-[100px] resize-none"
                placeholder="自由に記述..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            
            <Input 
              label="写真URL (複数ある場合はカンマ区切り)" 
              placeholder="例: https://example.com/photo1.jpg, https://example.com/photo2.jpg" 
              value={imageUrlsStr}
              onChange={(e) => setImageUrlsStr(e.target.value)}
            />
          </div>
        </Card>

        <Button type="submit" className="w-full py-4 text-lg mt-4" disabled={isSubmitting}>
          {isSubmitting ? '更新中...' : '更新する'}
        </Button>
      </form>
    </main>
  );
}
