import { PageContainer } from '@/components/PageContainer';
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
      <div className="settings-content mt-2">
        {/* プロフィール設定のスケルトン */}
        <div className="settings-card animate-pulse shadow-sm">
          <div className="h-6 bg-black/5 dark:bg-white/10 rounded w-1/3 mb-4"></div>
          <div className="settings-card-divider" />
          
          <div className="flex flex-col items-center mb-6">
            <div className="w-24 h-24 rounded-full bg-black/5 dark:bg-white/10 border-4 border-white dark:border-gray-800 shadow-sm"></div>
          </div>

          <div className="space-y-6">
            <div className="settings-field-group">
              <div className="h-4 bg-black/5 dark:bg-white/10 rounded w-16 mb-2"></div>
              <div className="h-11 bg-black/5 dark:bg-white/5 rounded-xl w-full border border-black/5 dark:border-white/5"></div>
            </div>
            <div className="settings-field-group">
              <div className="h-4 bg-black/5 dark:bg-white/10 rounded w-24 mb-2"></div>
              <div className="h-11 bg-black/5 dark:bg-white/5 rounded-xl w-full border border-black/5 dark:border-white/5"></div>
            </div>
          </div>
        </div>
        
        {/* アカウント設定などのスケルトン */}
        <div className="settings-card animate-pulse shadow-sm mt-6">
          <div className="h-6 bg-black/5 dark:bg-white/10 rounded w-1/4 mb-4"></div>
          <div className="settings-card-divider" />
          <div className="space-y-2">
            <div className="flex justify-between items-center py-3">
              <div className="h-5 bg-black/5 dark:bg-white/10 rounded w-1/3"></div>
              <div className="h-6 bg-black/5 dark:bg-white/10 rounded-full w-12"></div>
            </div>
            <div className="flex justify-between items-center py-3 border-t border-black/5 dark:border-white/5">
              <div className="h-5 bg-black/5 dark:bg-white/10 rounded w-1/2"></div>
              <div className="h-8 bg-black/5 dark:bg-white/10 rounded-lg w-24"></div>
            </div>
            <div className="flex justify-between items-center py-3 border-t border-black/5 dark:border-white/5">
              <div className="h-5 bg-black/5 dark:bg-white/10 rounded w-2/5"></div>
              <div className="h-8 bg-black/5 dark:bg-white/10 rounded-lg w-20"></div>
            </div>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
