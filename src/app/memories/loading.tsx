"use client";

import { PageContainer } from '@/components/PageContainer';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { useEffect, useState } from 'react';

export default function Loading() {
  // SSR時は 'list' をデフォルトとし、クライアントサイドで localStorage を読み取って反映させる
  const [viewMode, setViewMode] = useState<'list' | 'card' | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('reminia_memory_viewMode');
    setViewMode(saved === 'card' ? 'card' : 'list');
  }, []);

  return (
    <PageContainer
      isWide={true}
      headerLeftElement={
        <div className="flex items-center gap-2.5 -ml-2 opacity-80">
          <div className="w-8 h-8 rounded-lg bg-black/10 dark:bg-white/10 animate-pulse" />
          <span className="text-xl font-bold tracking-tight text-transparent bg-black/10 dark:bg-white/10 rounded animate-pulse w-24 h-6"></span>
        </div>
      }
    >
      {/* 検索バーのスケルトン */}
      <div className="relative md:sticky md:top-[84px] z-10 flex flex-col gap-3">
        <div className="h-11 rounded-full bg-black/5 dark:bg-white/5 animate-pulse" />
      </div>

      {/* カードのスケルトン（リストビュー） */}
      <div className={viewMode === 'card' ? 'hidden' : 'block'}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 -mt-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <Card key={i} className="flex items-center gap-3 p-3 animate-pulse shadow-sm h-[88px]">
              <div className="w-16 h-16 rounded-xl bg-black/5 dark:bg-white/10 flex-shrink-0 flex items-center justify-center border border-black/5 dark:border-white/5">
                <Icon name="photo" className="text-black/15 dark:text-white/20" size={24} />
              </div>
              <div className="flex-1 space-y-2 py-1">
                <div className="h-4 bg-black/5 dark:bg-white/10 rounded w-2/3"></div>
                <div className="h-3 bg-black/5 dark:bg-white/10 rounded w-1/3 mt-2"></div>
                <div className="flex gap-1 mt-1">
                  <div className="h-3 bg-black/5 dark:bg-white/10 rounded w-10"></div>
                  <div className="h-3 bg-black/5 dark:bg-white/10 rounded w-12"></div>
                </div>
              </div>
              <div className="w-12 h-full flex items-center justify-center">
                <div className="w-6 h-6 bg-black/5 dark:bg-white/10 rounded-full" />
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* カードのスケルトン（カードビュー） */}
      <div className={viewMode === 'card' ? 'block' : 'hidden'}>
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4 -mt-3">
          {Array.from({ length: 15 }).map((_, i) => (
            <div key={i} className="aspect-square bg-foreground/5 rounded-2xl overflow-hidden shadow-sm animate-pulse flex items-center justify-center border border-black/5 dark:border-white/5">
              <Icon name="photo" className="text-black/15 dark:text-white/20" size={32} />
            </div>
          ))}
        </div>
      </div>
    </PageContainer>
  );
}
