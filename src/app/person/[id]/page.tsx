"use client";

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';

// モックの思い出データ
const mockMemories = [
  { id: '1', title: 'ハッカソン優勝', happened_at: '2023-11-16', location: 'Tokyo', image_url: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=500&auto=format&fit=crop&q=60' },
  { id: '2', title: '打ち上げ', happened_at: '2023-11-17', location: 'Shibuya', image_url: 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=500&auto=format&fit=crop&q=60' },
  { id: '3', title: 'カフェで作業', happened_at: '2023-12-05', location: 'Shinjuku', image_url: 'https://images.unsplash.com/photo-1497935586351-b67a49e012bf?w=500&auto=format&fit=crop&q=60' },
  { id: '4', title: '新年会', happened_at: '2024-01-10', location: 'Asakusa', image_url: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=500&auto=format&fit=crop&q=60' },
];

export default function PersonDetailPage() {
  const params = useParams();
  const { id } = params;
  
  const [selectedMemory, setSelectedMemory] = useState<any | null>(null);

  // モックデータ (実運用ではidを元に取得する)
  const person = {
    name: id === '1' ? 'Alice Smith' : '田中 太郎',
    tags: ['startup', 'engineer'],
    country_code: 'JP',
    memo: 'ハッカソンで一緒だった。最高なエンジニア。',
    closeness: 'special',
  };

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
        
        <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center text-4xl mb-4 shadow-sm z-10">
          <span>{person.country_code === 'JP' ? '🇯🇵' : '🌍'}</span>
        </div>
        
        <h1 className="text-2xl font-bold mb-2 z-10">{person.name}</h1>
        
        <div className="flex gap-2 mb-4 z-10">
          {person.tags.map(tag => (
            <span key={tag} className="text-xs bg-white text-foreground px-3 py-1 rounded-full shadow-sm">
              #{tag}
            </span>
          ))}
        </div>
        
        <p className="text-sm opacity-80 z-10">{person.memo}</p>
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
          {mockMemories.map(memory => (
            <div 
              key={memory.id} 
              className="aspect-square bg-gray-100 rounded-xl overflow-hidden cursor-pointer shadow-sm hover:shadow-md transition-shadow"
              onClick={() => setSelectedMemory(memory)}
            >
              <img src={memory.image_url} alt={memory.title} className="w-full h-full object-cover" />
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
            <img src={selectedMemory.image_url} alt={selectedMemory.title} className="w-full h-64 object-cover" />
            <div className="p-6">
              <h3 className="text-xl font-bold mb-2">{selectedMemory.title}</h3>
              <div className="flex items-center gap-2 text-sm opacity-70 mb-4">
                <Icon name="calendar_today" size={16} />
                <span>{selectedMemory.happened_at}</span>
                <Icon name="location_on" size={16} className="ml-2" />
                <span>{selectedMemory.location}</span>
              </div>
              <p className="text-sm">一緒にハッカソンに参加して最高の思い出になった。また来年も出たい。</p>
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
