import { PageContainer } from '@/components/PageContainer';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import Link from 'next/link';

export default function Loading() {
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

      {/* カードのスケルトン */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mt-2">
        {Array.from({ length: 9 }).map((_, i) => (
          <Card key={i} className="flex items-center gap-3 p-3 h-[72px] animate-pulse shadow-sm">
            <div className="w-10 h-10 bg-primary/10 dark:bg-white/10 rounded-full flex-shrink-0 flex items-center justify-center">
              <Icon name="person" className="text-black/15 dark:text-white/20" size={20} />
            </div>
            <div className="flex-1 space-y-2.5 py-1">
              <div className="h-4 bg-black/5 dark:bg-white/10 rounded w-1/2"></div>
              <div className="flex gap-1 mt-1">
                <div className="h-3 bg-black/5 dark:bg-white/10 rounded w-8"></div>
                <div className="h-3 bg-black/5 dark:bg-white/10 rounded w-12"></div>
              </div>
            </div>
            <div className="w-8 h-8 flex items-center justify-center">
               <div className="w-4 h-4 bg-black/5 dark:bg-white/10 rounded-full" />
            </div>
          </Card>
        ))}
      </div>
    </PageContainer>
  );
}
