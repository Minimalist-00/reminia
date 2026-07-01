"use client";

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { supabase } from '@/utils/supabase/client';
import { Database } from '@/types/database.types';

type Person = Database['public']['Tables']['people']['Row'];
type Memory = Database['public']['Tables']['memories']['Row'];

export default function PersonDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = typeof params.id === 'string' ? params.id : '';
  
  const [person, setPerson] = useState<Person | null>(null);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMemory, setSelectedMemory] = useState<Memory | null>(null);

  useEffect(() => {
    if (!id) return;

    const fetchData = async () => {
      setLoading(true);
      
      // 人物情報の取得
      const { data: personData, error: personError } = await supabase
        .from('people')
        .select('*')
        .eq('id', id)
        .single();

      if (personError) {
        console.error('Error fetching person:', personError);
        router.push('/');
        return;
      }
      
      setPerson(personData);

      // 思い出の取得
      const { data: memoriesData, error: memoriesError } = await supabase
        .from('memories')
        .select('*')
        .eq('person_id', id)
        .order('happened_at', { ascending: false });

      if (memoriesError) {
        console.error('Error fetching memories:', memoriesError);
      } else {
        setMemories(memoriesData || []);
      }

      setLoading(false);
    };

    fetchData();
  }, [id, router]);

  if (loading) {
    return (
      <main className="flex-1 p-6 flex items-center justify-center h-screen">
        <div className="opacity-50 text-lg">読み込み中...</div>
      </main>
    );
  }

  if (!person) {
    return (
      <main className="flex-1 p-6 flex items-center justify-center h-screen">
        <div className="opacity-50 text-lg">データが見つかりません</div>
      </main>
    );
  }

  return (
    <main className="flex-1 p-6 relative pb-24">
      <header className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Link href="/">
            <Button variant="icon">
              <Icon name="arrow_back" />
            </Button>
          </Link>
          <span className="text-xl font-bold truncate">プロフィール</span>
        </div>
        <Button variant="icon">
          <Icon name="edit" />
        </Button>
      </header>

      {/* プロフィールヘッダー */}
      <Card className="mb-8 flex flex-col items-center text-center relative overflow-hidden">
        {/* 背景の装飾 */}
        <div className="absolute -top-10 -right-10 w-32 h-32 bg-primary/20 rounded-full blur-2xl"></div>
        <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-blue-200/30 rounded-full blur-2xl"></div>
        
        <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center text-4xl mb-4 shadow-sm z-10 overflow-hidden">
          {person.avatar_url ? (
            <img src={person.avatar_url} alt={person.name} className="w-full h-full object-cover" />
          ) : (
            <span>{person.country_code === 'JP' ? '🇯🇵' : person.country_code === 'US' ? '🇺🇸' : '🌍'}</span>
          )}
        </div>
        
        <h1 className="text-2xl font-bold mb-2 z-10">{person.name}</h1>
        
        {person.tags && person.tags.length > 0 && (
          <div className="flex flex-wrap justify-center gap-2 mb-4 z-10">
            {person.tags.map(tag => (
              <span key={tag} className="text-xs bg-white text-foreground px-3 py-1 rounded-full shadow-sm">
                #{tag}
              </span>
            ))}
          </div>
        )}
        
        {person.memo && <p className="text-sm opacity-80 z-10">{person.memo}</p>}
      </Card>

      {/* 思い出 (アルバム) */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">特別な思い出</h2>
          <Button variant="icon" className="bg-primary/20">
            <Icon name="add" />
          </Button>
        </div>
        
        <div className="grid grid-cols-3 gap-2">
          {memories.map(memory => (
            <div 
              key={memory.id} 
              className="aspect-square bg-gray-100 rounded-xl overflow-hidden cursor-pointer shadow-sm hover:shadow-md transition-shadow"
              onClick={() => setSelectedMemory(memory)}
            >
              {memory.image_urls && memory.image_urls.length > 0 ? (
                <img src={memory.image_urls[0]} alt={memory.title || '思い出'} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gray-200">
                  <Icon name="photo" className="opacity-30" />
                </div>
              )}
            </div>
          ))}
          {/* 追加用ダミー */}
          <div className="aspect-square bg-black/5 rounded-xl flex items-center justify-center cursor-pointer hover:bg-black/10 transition-colors border-2 border-dashed border-black/10">
            <Icon name="add" size={32} className="opacity-30" />
          </div>
        </div>
      </div>

      {/* 思い出詳細ポップアップ */}
      {selectedMemory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-background/80 backdrop-blur-sm" onClick={() => setSelectedMemory(null)}>
          <Card className="w-full max-w-sm overflow-hidden p-0" onClick={e => e.stopPropagation()}>
            {selectedMemory.image_urls && selectedMemory.image_urls.length > 0 ? (
              <img src={selectedMemory.image_urls[0]} alt={selectedMemory.title || ''} className="w-full h-64 object-cover" />
            ) : (
              <div className="w-full h-64 flex items-center justify-center bg-gray-100">
                <Icon name="photo" size={48} className="opacity-20" />
              </div>
            )}
            <div className="p-6">
              <h3 className="text-xl font-bold mb-2">{selectedMemory.title || 'タイトルなし'}</h3>
              <div className="flex items-center gap-2 text-sm opacity-70 mb-4">
                {selectedMemory.happened_at && (
                  <>
                    <Icon name="calendar_today" size={16} />
                    <span>{selectedMemory.happened_at}</span>
                  </>
                )}
                {selectedMemory.location && (
                  <>
                    <Icon name="location_on" size={16} className="ml-2" />
                    <span>{selectedMemory.location}</span>
                  </>
                )}
              </div>
              {selectedMemory.description && <p className="text-sm">{selectedMemory.description}</p>}
            </div>
            <div className="p-4 border-t border-black/5 flex justify-end">
              <Button variant="primary" onClick={() => setSelectedMemory(null)}>閉じる</Button>
            </div>
          </Card>
        </div>
      )}
    </main>
  );
}
