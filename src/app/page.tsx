"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card } from '@/components/Card';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Database } from '@/types/database.types';
import { supabase } from '@/utils/supabase/client';

type Person = Database['public']['Tables']['people']['Row'];

export default function Home() {
  const [searchQuery, setSearchQuery] = useState('');
  const [people, setPeople] = useState<Person[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPeople = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('people')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching people:', error);
      } else {
        setPeople(data || []);
      }
      setLoading(false);
    };

    fetchPeople();
  }, []);
  
  const filteredPeople = people.filter(person => 
    person.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <main className="flex-1 p-6 relative pb-24">
      <header className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold">Timeless Encounters</h1>
      </header>

      {/* 検索バー */}
      <div className="mb-6 sticky top-6 z-10">
        <div className="relative">
          <Input 
            placeholder="名前で検索..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 shadow-sm"
          />
          <Icon name="search" size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
        </div>
      </div>

      {/* 人物一覧 */}
      <div className="flex flex-col gap-4">
        {loading ? (
          <div className="text-center py-10 opacity-50">読み込み中...</div>
        ) : filteredPeople.length === 0 ? (
          <div className="text-center py-10 opacity-50">
            {searchQuery ? '見つかりませんでした' : 'まだ誰も登録されていません'}
          </div>
        ) : (
          filteredPeople.map((person) => (
            <Link href={`/person/${person.id}`} key={person.id} className="block">
              <Card className="flex items-center gap-4 cursor-pointer">
                <div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 text-xl overflow-hidden shadow-sm">
                  {person.avatar_url ? (
                    <img src={person.avatar_url} alt={person.name} className="w-full h-full object-cover" />
                  ) : (
                    <span>{person.country_code === 'JP' ? '🇯🇵' : person.country_code === 'US' ? '🇺🇸' : '🌍'}</span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="text-lg font-bold truncate">{person.name}</h2>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {person.tags?.map(tag => (
                      <span key={tag} className="text-xs bg-white text-foreground px-2 py-0.5 rounded-full shadow-sm">
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2 text-primary">
                  {person.closeness === 'special' && <Icon name="favorite" size={20} className="text-pink-400" />}
                  {person.closeness === 'level_3' && <Icon name="stars" size={20} />}
                  {person.closeness === 'level_2' && <Icon name="star" size={20} />}
                </div>
              </Card>
            </Link>
          ))
        )}
      </div>

      {/* 追加ボタン (FAB) */}
      <div className="fixed bottom-8 right-8 z-20">
        <Link href="/person/add">
          <Button variant="primary" className="w-14 h-14 !p-0 !rounded-full shadow-lg">
            <Icon name="add" size={28} />
          </Button>
        </Link>
      </div>
    </main>
  );
}
