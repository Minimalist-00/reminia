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
import { compressAndUploadImage } from '@/utils/imageUpload';

export default function EditMemoryPage() {
  const params = useParams();
  const router = useRouter();
  const personId = typeof params.id === 'string' ? params.id : '';
  const memoryId = typeof params.memoryId === 'string' ? params.memoryId : '';
  
  const [title, setTitle] = useState('');
  const [happenedAt, setHappenedAt] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    
    const availableSlots = 5 - imageUrls.length;
    const filesToUpload = files.slice(0, availableSlots);
    
    if (files.length > availableSlots) {
      showAlert('制限', `画像は最大5枚までです。${filesToUpload.length}枚のみアップロードします。`, 'warning');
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
      showAlert('エラー', '一部の画像のアップロードに失敗しました', 'error');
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
        showAlert('エラー', 'データの取得に失敗しました', 'error');
        router.push(`/person/${personId}`);
        return;
      }
      
      setTitle(data.title || '');
      setHappenedAt(data.happened_at || '');
      setLocation(data.location || '');
      setDescription(data.description || '');
      setImageUrls(data.image_urls || []);
      setIsLoading(false);
    };
    
    fetchMemory();
  }, [memoryId, personId, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!personId || !memoryId) return;
    
    setIsSubmitting(true);
    
    setIsSubmitting(true);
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
    
    // 保存後はつながり詳細ページへ戻る
    router.push(`/person/${personId}`);
  };

  if (isLoading) {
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
        <div className="flex items-center justify-center h-[calc(100vh-120px)]">
          <div className="opacity-50 text-lg">読み込み中...</div>
        </div>
      </main>
    );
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
            
            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-end ml-1 mb-1">
                <label className="text-sm font-bold">思い出の画像 (最大5枚)</label>
                <span className="text-xs text-foreground/60 font-medium">{imageUrls.length} / 5 枚</span>
              </div>
              
              <div className="flex flex-wrap gap-2">
                {imageUrls.map((url, i) => (
                  <div key={i} className="relative w-20 h-20 bg-gray-100 rounded-2xl overflow-hidden shadow-sm">
                    <img src={url} alt="Memory" className="w-full h-full object-cover" />
                    <button 
                      type="button" 
                      onClick={() => setImageUrls(imageUrls.filter((_, index) => index !== i))} 
                      className="absolute top-1 right-1 bg-black/50 text-white rounded-full p-1 hover:bg-black/70 transition-colors"
                    >
                      <Icon name="close" size={14} />
                    </button>
                  </div>
                ))}
              </div>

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
                    {isUploadingImage ? <Icon name="sync" className="animate-spin" /> : <><Icon name="upload" className="mr-2" />画像をアップロード</>}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </Card>

        <Button type="submit" className="w-full py-4 text-lg mt-4" disabled={isSubmitting}>
          {isSubmitting ? '更新中...' : '更新する'}
        </Button>
      </form>
    </main>
  );
}
