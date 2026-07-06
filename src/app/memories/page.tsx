"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { PageContainer } from '@/components/PageContainer';
import { useLanguage } from '@/contexts/LanguageContext';
import { FeedbackModal } from '@/components/FeedbackModal';
import { useAllMemories } from '@/hooks/useAllMemories';
import { usePeople } from '@/hooks/usePeople';
import { Database } from '@/types/database.types';

type Memory = Database['public']['Tables']['memories']['Row'];

export default function MemoriesPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<string>('happened_at_desc');
  const [viewMode, setViewMode] = useState<'list' | 'card'>('list');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isSpeedDialOpen, setIsSpeedDialOpen] = useState(false);
  const [navigatingAction, setNavigatingAction] = useState<'memory' | 'person' | null>(null);
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [selectedMemory, setSelectedMemory] = useState<Memory | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const { t } = useLanguage();
  const router = useRouter();

  const { memories, isLoading: loadingMemories } = useAllMemories();
  const { people } = usePeople();

  const [isRestored, setIsRestored] = useState(false);

  // マウント時にセッションストレージから復元
  useEffect(() => {
    const savedSearchQuery = sessionStorage.getItem('timeless_memory_searchQuery');
    const savedSortBy = sessionStorage.getItem('timeless_memory_sortBy');
    const savedViewMode = sessionStorage.getItem('timeless_memory_viewMode');

    if (savedSearchQuery) setSearchQuery(savedSearchQuery);
    if (savedSortBy) setSortBy(savedSortBy);
    if (savedViewMode === 'card' || savedViewMode === 'list') setViewMode(savedViewMode);

    setIsRestored(true);
  }, []);

  // 状態が変わるたびにセッションストレージに保存
  useEffect(() => {
    if (!isRestored) return;
    sessionStorage.setItem('timeless_memory_searchQuery', searchQuery);
    sessionStorage.setItem('timeless_memory_sortBy', sortBy);
    sessionStorage.setItem('timeless_memory_viewMode', viewMode);
  }, [searchQuery, sortBy, viewMode, isRestored]);

  const totalMemoriesCount = memories.length;

  const sortLabels: Record<string, string> = {
    'happened_at_desc': t('日付順 (新)'),
    'happened_at_asc': t('日付順 (古)'),
    'created_at_desc': t('追加順 (新)'),
    'created_at_asc': t('追加順 (古)'),
  };

  const activeFilters = [];
  if (sortBy !== 'happened_at_desc') {
    activeFilters.push({
      id: 'sort',
      label: `${t('並び替え')}: ${sortLabels[sortBy]}`,
      onClear: () => setSortBy('happened_at_desc')
    });
  }

  const filteredMemories = memories.filter(memory => {
    const displayableTitle = memory.title || t('タイトルなし');
    const matchesTitle = displayableTitle.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTitle;
  });

  const sortedMemories = [...filteredMemories].sort((a, b) => {
    const fallback = (a.id || '').localeCompare(b.id || '');
    switch (sortBy) {
      case 'happened_at_desc': {
        const hasDateA = !!a.happened_at;
        const hasDateB = !!b.happened_at;
        if (hasDateA && hasDateB) {
          const diff = new Date(b.happened_at!).getTime() - new Date(a.happened_at!).getTime();
          return diff !== 0 ? diff : fallback;
        }
        if (hasDateA && !hasDateB) return -1;
        if (!hasDateA && hasDateB) return 1;
        return fallback;
      }
      case 'happened_at_asc': {
        const hasDateA = !!a.happened_at;
        const hasDateB = !!b.happened_at;
        if (hasDateA && hasDateB) {
          const diff = new Date(a.happened_at!).getTime() - new Date(b.happened_at!).getTime();
          return diff !== 0 ? diff : fallback;
        }
        if (hasDateA && !hasDateB) return 1;
        if (!hasDateA && hasDateB) return -1;
        return fallback;
      }
      case 'created_at_desc': {
        const diff = new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
        return diff !== 0 ? diff : fallback;
      }
      case 'created_at_asc': {
        const diff = new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime();
        return diff !== 0 ? diff : fallback;
      }
      default:
        return fallback;
    }
  });

  const handleNextImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedMemory?.image_urls) {
      setCurrentImageIndex((prev) => (prev + 1) % selectedMemory.image_urls!.length);
    }
  };

  const handlePrevImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedMemory?.image_urls) {
      setCurrentImageIndex((prev) => (prev - 1 + selectedMemory.image_urls!.length) % selectedMemory.image_urls!.length);
    }
  };

  return (
    <PageContainer
      isWide={true}
      title="Timeless Encounters"
      onTitleClick={() => {
        setSearchQuery('');
        setSortBy('happened_at_desc');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      headerLeftElement={
        <Link 
          href="/" 
          className="flex items-center justify-center w-10 h-10 -ml-2 hover:opacity-80 transition-opacity"
          onClick={(e) => e.stopPropagation()}
        >
          <img src="/icon.png" alt="Timeless Encounters Logo" className="w-8 h-8 rounded-lg shadow-sm" />
        </Link>
      }
      headerRightElement={
        <div className="flex items-center gap-1">
          <Link href="/" className="btn-icon text-foreground opacity-60 hover:opacity-100 transition-opacity" aria-label="人一覧">
            <Icon name="groups" size={24} />
          </Link>
          <Link href="/memories" className="btn-icon btn-icon-active" aria-label="アルバム">
            <Icon name="photo_album" size={24} />
          </Link>
          <button 
            className="btn-icon text-foreground opacity-60 hover:opacity-100 transition-opacity"
            onClick={() => setIsFeedbackModalOpen(true)}
            aria-label="フィードバックを送信"
          >
            <Icon name="mail" size={24} />
          </button>
          <Link href="/settings" className="btn-icon text-foreground opacity-60 hover:opacity-100 transition-opacity -mr-2" aria-label="設定">
            <Icon name="settings" size={24} />
          </Link>
        </div>
      }
    >
      {/* 検索バーとフィルター */}
      <div className="sticky top-[84px] z-10 flex flex-col gap-3">
        <div className="flex items-center h-11 pl-4 pr-3 bg-[var(--input-bg)] border border-black/10 dark:border-white/10 rounded-full shadow-[0_2px_8px_rgba(74,107,101,0.08)] focus-within:border-[var(--primary)] focus-within:ring-2 focus-within:ring-[var(--focus-ring-color)] transition-all duration-200">
          <Icon name="search" size={20} className="text-gray-400 mr-2 flex-shrink-0" />
          <input 
            type="text"
            placeholder={t('思い出を検索...')} 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 min-w-0 bg-transparent border-none outline-none h-full text-sm text-[var(--foreground)] placeholder-gray-400/80"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="w-5 h-5 rounded-full bg-black/10 dark:bg-white/15 flex items-center justify-center text-[var(--foreground)]/60 hover:text-[var(--foreground)] hover:bg-black/20 dark:hover:bg-white/25 transition-all flex-shrink-0 cursor-pointer ml-1"
              aria-label={t('検索をクリア')}
            >
              <Icon name="close" size={14} />
            </button>
          )}
          <div className="w-[1px] h-5 bg-black/10 dark:bg-white/15 mx-2 flex-shrink-0" />
          
          {/* 表示形式切り替えボタン */}
          <button
            type="button"
            className="w-8 h-8 rounded-full flex items-center justify-center transition-colors flex-shrink-0 cursor-pointer text-[var(--foreground)]/60 hover:bg-[var(--btn-icon-hover-bg)] hover:text-[var(--foreground)] mr-1"
            onClick={() => setViewMode(viewMode === 'list' ? 'card' : 'list')}
            aria-label={viewMode === 'list' ? t('カード表示に切り替え') : t('リスト表示に切り替え')}
          >
            <Icon name={viewMode === 'list' ? 'grid_view' : 'view_list'} size={18} />
          </button>

          <button 
            type="button"
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors flex-shrink-0 cursor-pointer ${
              isFilterOpen
                ? "bg-[var(--foreground)]/10 text-[var(--foreground)]"
                : "text-[var(--foreground)]/60 hover:bg-[var(--btn-icon-hover-bg)] hover:text-[var(--foreground)]"
            }`}
            onClick={() => setIsFilterOpen(!isFilterOpen)}
            aria-label="フィルターを開く"
          >
            <Icon name="tune" size={18} />
          </button>
        </div>
        
        {isFilterOpen && (
          <div className="flex flex-col gap-3 p-4 bg-[var(--card-bg)] rounded-2xl shadow-sm border border-black/5 dark:border-white/10 animate-in fade-in slide-in-from-top-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold opacity-80">{t('詳細フィルター')} ({t('全')} {totalMemoriesCount} {t('件', totalMemoriesCount)})</span>
              {activeFilters.length > 0 && (
                <button 
                  onClick={() => {
                    setSortBy('happened_at_desc');
                  }}
                  className="text-xs font-bold text-primary hover:opacity-80 transition-opacity"
                >
                  {t('リセット')}
                </button>
              )}
            </div>
            
            {/* 並び替えセクション */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold opacity-60 flex items-center gap-1">
                <Icon name="sort" size={14} /> {t('並び替え')}
              </span>
              <select 
                className="filter-select text-sm px-3 py-2 w-full !bg-white/50 dark:!bg-black/20"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="happened_at_desc">{t('日付順 (新)')}</option>
                <option value="happened_at_asc">{t('日付順 (古)')}</option>
                <option value="created_at_desc">{t('追加順 (新)')}</option>
                <option value="created_at_asc">{t('追加順 (古)')}</option>
              </select>
            </div>
          </div>
        )}

        {activeFilters.length > 0 && !isFilterOpen && (
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <span className="text-sm font-bold opacity-70">{t('適用中:')}</span>
            {activeFilters.map(filter => (
              <div key={filter.id} className="flex items-center gap-1 bg-primary/20 text-foreground px-3 py-1.5 rounded-full text-sm font-bold border border-primary/30 shadow-sm">
                <span>{filter.label}</span>
                <button 
                  onClick={filter.onClear}
                  className="ml-1 hover:bg-foreground/10 rounded-full p-0.5 flex items-center justify-center transition-colors cursor-pointer aspect-square"
                  aria-label={t('条件解除')}
                >
                  <Icon name="close" size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 思い出一覧 */}
      {loadingMemories ? (
        <div className="text-center py-10 opacity-50">{t('読み込み中...')}</div>
      ) : sortedMemories.length === 0 ? (
        <div className="text-center py-10 opacity-50">
          {searchQuery ? t('見つかりませんでした') : t('まだ思い出が登録されていません')}
        </div>
      ) : viewMode === 'list' ? (
        // === リスト表示 ===
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(() => {
            let currentYear = '';
            return sortedMemories.map((memory) => {
              const displayableTitle = memory.title || t('タイトルなし');
              
              const dateToUse = sortBy.startsWith('created_at') ? memory.created_at : memory.happened_at;
              const memoryYear = dateToUse ? dateToUse.substring(0, 4) : t('不明');
              const showYearSeparator = memoryYear !== currentYear;
              if (showYearSeparator) currentYear = memoryYear;

              return (
                <React.Fragment key={memory.id}>
                  {showYearSeparator && (
                    <div className="col-span-full flex items-center gap-4 mt-4 mb-2">
                      <div className="text-lg font-bold opacity-80">{memoryYear}{memoryYear !== t('不明') ? t('年') : ''}</div>
                      <div className="flex-1 h-[1px] bg-foreground/10"></div>
                    </div>
                  )}
                  <Card 
                    className="flex items-center gap-3 cursor-pointer hover:shadow-md transition-shadow p-3"
                    onClick={() => {
                      setSelectedMemory(memory);
                      setCurrentImageIndex(0);
                    }}
                  >
                    <div className="w-16 h-16 bg-foreground/10 rounded-xl flex items-center justify-center flex-shrink-0 overflow-hidden relative">
                      {memory.image_urls && memory.image_urls.length > 0 ? (
                        <img src={memory.image_urls[0]} alt={displayableTitle} className="w-full h-full object-cover" />
                      ) : (
                        <Icon name="photo" size={24} className="opacity-40" />
                      )}
                      {memory.image_urls && memory.image_urls.length > 1 && (
                        <div className="absolute bottom-1 right-1 bg-black/60 text-white text-[10px] px-1 rounded-sm flex items-center gap-0.5">
                          <Icon name="collections" size={10} /> {memory.image_urls.length}
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h2 className="text-sm font-bold truncate">{displayableTitle}</h2>
                      <div className="flex flex-wrap items-center gap-x-2 text-xs opacity-70 mt-1">
                        {memory.happened_at && (
                          <span className="flex items-center gap-0.5">
                            <Icon name="calendar_today" size={12} /> {memory.happened_at}
                          </span>
                        )}
                        {memory.location && (
                          <span className="flex items-center gap-0.5 truncate max-w-[100px]">
                            <Icon name="location_on" size={12} /> {memory.location}
                          </span>
                        )}
                      </div>
                    </div>
                  </Card>
                </React.Fragment>
              );
            });
          })()}
        </div>
      ) : (
        // === カード表示 (グリッド) ===
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
          {(() => {
            let currentYear = '';
            return sortedMemories.map(memory => {
              const dateToUse = sortBy.startsWith('created_at') ? memory.created_at : memory.happened_at;
              const memoryYear = dateToUse ? dateToUse.substring(0, 4) : t('不明');
              const showYearSeparator = memoryYear !== currentYear;
              if (showYearSeparator) currentYear = memoryYear;

              return (
                <React.Fragment key={memory.id}>
                  {showYearSeparator && (
                    <div className="col-span-full flex items-center gap-4 mt-2 mb-1">
                      <div className="text-sm font-bold opacity-80">{memoryYear}{memoryYear !== t('不明') ? t('年') : ''}</div>
                      <div className="flex-1 h-[1px] bg-foreground/10"></div>
                    </div>
                  )}
                  <div 
                    className="aspect-square bg-foreground/5 rounded-2xl overflow-hidden cursor-pointer shadow-sm hover:shadow-md transition-shadow relative"
                    onClick={() => {
                      setSelectedMemory(memory);
                      setCurrentImageIndex(0);
                    }}
                  >
                    {memory.image_urls && memory.image_urls.length > 0 ? (
                      <img src={memory.image_urls[0]} alt={memory.title || t('思い出')} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-foreground/10">
                        <Icon name="photo" className="opacity-30" />
                      </div>
                    )}
                    {memory.image_urls && memory.image_urls.length > 1 && (
                      <div className="absolute top-2 right-2 bg-black/60 text-white text-[10px] px-1.5 py-0.5 rounded-md flex items-center gap-0.5 shadow-sm">
                        <Icon name="collections" size={12} /> {memory.image_urls.length}
                      </div>
                    )}
                    {/* タイトル表示 */}
                    <div className="absolute bottom-0 inset-x-0 h-2/5 bg-gradient-to-t from-black/70 via-black/40 to-transparent pb-2 px-1 flex justify-center items-end">
                      <span className="text-white text-[11px] font-medium text-center line-clamp-2 leading-tight drop-shadow-md">
                        {memory.title || t('タイトルなし')}
                      </span>
                    </div>
                  </div>
                </React.Fragment>
              );
            });
          })()}
        </div>
      )}

      {/* スピードダイヤル用背景オーバーレイ */}
      {isSpeedDialOpen && (
        <div 
          className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-20 animate-in fade-in duration-300"
          onClick={() => setIsSpeedDialOpen(false)}
        />
      )}

      {/* 追加ボタン (スピードダイヤル) */}
      <div className="fixed bottom-8 right-6 md:right-12 z-30 pointer-events-none flex justify-end">
        <div className="relative pointer-events-auto flex flex-col items-center gap-3">
          {/* 展開されるメニュー */}
          {isSpeedDialOpen && (
            <div className="flex flex-col gap-4 mb-2 items-center">
              <Link href="/memory/add" className="relative flex items-center justify-center group animate-in slide-in-from-bottom-8 fade-in zoom-in-90 duration-300 fill-mode-both" onClick={() => setNavigatingAction('memory')}>
                <span className="absolute right-full mr-4 top-1/2 -translate-y-1/2 whitespace-nowrap bg-background dark:bg-gray-800 text-foreground dark:text-white text-sm font-bold px-3 py-1.5 rounded-lg shadow-sm border border-foreground/5 dark:border-gray-700 opacity-0 group-hover:opacity-100 transition-opacity hidden sm:block">{t('思い出を追加')}</span>
                <Button variant="icon" className="w-12 h-12 !p-0 !rounded-full shadow-md !bg-white dark:!bg-gray-800 hover:!bg-gray-100 dark:hover:!bg-gray-700 border border-foreground/5 transition-transform hover:scale-105">
                  {navigatingAction === 'memory' ? (
                    <Icon name="sync" size={24} className="text-primary animate-spin" />
                  ) : (
                    <Icon name="history_edu" size={24} className="text-primary" />
                  )}
                </Button>
              </Link>
              <Link href="/person/add" className="relative flex items-center justify-center group animate-in slide-in-from-bottom-4 fade-in zoom-in-90 duration-200 fill-mode-both" onClick={() => setNavigatingAction('person')}>
                <span className="absolute right-full mr-4 top-1/2 -translate-y-1/2 whitespace-nowrap bg-background dark:bg-gray-800 text-foreground dark:text-white text-sm font-bold px-3 py-1.5 rounded-lg shadow-sm border border-foreground/5 dark:border-gray-700 opacity-0 group-hover:opacity-100 transition-opacity hidden sm:block">{t('人物を追加')}</span>
                <Button variant="icon" className="w-12 h-12 !p-0 !rounded-full shadow-md !bg-white dark:!bg-gray-800 hover:!bg-gray-100 dark:hover:!bg-gray-700 border border-foreground/5 transition-transform hover:scale-105">
                  {navigatingAction === 'person' ? (
                    <Icon name="sync" size={24} className="text-primary animate-spin" />
                  ) : (
                    <Icon name="person_add" size={24} className="text-primary" />
                  )}
                </Button>
              </Link>
            </div>
          )}
          
          {/* メインボタン */}
          <Button 
            variant="primary" 
            className={`w-14 h-14 !p-0 !rounded-full shadow-lg transition-all duration-300 ease-out ${
              isSpeedDialOpen 
                ? 'rotate-[135deg] !bg-white hover:!bg-gray-100 dark:!bg-gray-800 dark:hover:!bg-gray-700 !text-foreground !border-transparent scale-110 shadow-xl' 
                : 'hover:scale-105 hover:shadow-xl'
            }`}
            onClick={() => setIsSpeedDialOpen(!isSpeedDialOpen)}
          >
            <Icon name="add" size={28} />
          </Button>
        </div>
      </div>

      <FeedbackModal
        isOpen={isFeedbackModalOpen}
        onClose={() => setIsFeedbackModalOpen(false)}
      />

      {/* 思い出詳細ポップアップ */}
      {selectedMemory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-background/80 backdrop-blur-sm" onClick={() => setSelectedMemory(null)}>
          <Card className="w-full max-w-sm overflow-hidden p-0" noHover={true} onClick={e => e.stopPropagation()}>
            {selectedMemory.image_urls && selectedMemory.image_urls.length > 0 ? (
              <div className="relative w-full h-64 group">
                <img src={selectedMemory.image_urls[currentImageIndex]} alt={selectedMemory.title || ''} className="w-full h-full object-cover transition-opacity duration-300" />
                
                {selectedMemory.image_urls.length > 1 && (
                  <>
                    <div 
                      className="absolute left-0 top-0 w-[30%] h-full z-10 cursor-pointer"
                      onClick={handlePrevImage}
                    />
                    <div 
                      className="absolute right-0 top-0 w-[30%] h-full z-10 cursor-pointer"
                      onClick={handleNextImage}
                    />
                    
                    <button 
                      onClick={handlePrevImage} 
                      className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full p-1 transition-all shadow-sm z-20 pointer-events-none md:pointer-events-auto"
                    >
                      <Icon name="chevron_left" />
                    </button>
                    <button 
                      onClick={handleNextImage} 
                      className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full p-1 transition-all shadow-sm z-20 pointer-events-none md:pointer-events-auto"
                    >
                      <Icon name="chevron_right" />
                    </button>
                    
                    <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5 z-20 pointer-events-none">
                      {selectedMemory.image_urls.map((_, idx) => (
                        <div 
                          key={idx} 
                          className={`w-2 h-2 rounded-full transition-colors shadow-sm ${idx === currentImageIndex ? 'bg-white' : 'bg-white/50'}`}
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="w-full h-64 flex items-center justify-center bg-foreground/5">
                <Icon name="photo" size={48} className="opacity-20" />
              </div>
            )}
            <div className="p-6">
              <h3 className="text-xl font-bold mb-2">{selectedMemory.title || t('タイトルなし')}</h3>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm opacity-70 mb-4">
                {selectedMemory.happened_at && (
                  <div className="flex items-center gap-1">
                    <Icon name="calendar_today" size={16} />
                    <span>{selectedMemory.happened_at}</span>
                  </div>
                )}
                {selectedMemory.location && (
                  <div className="flex items-center gap-1">
                    <Icon name="location_on" size={16} />
                    <span>{selectedMemory.location}</span>
                  </div>
                )}
              </div>
              {selectedMemory.description && <p className="text-sm whitespace-pre-wrap break-words">{selectedMemory.description}</p>}
              
              {/* 参加者の表示 */}
              <div className="mt-4 pt-4 border-t border-foreground/5">
                <span className="text-xs font-bold opacity-60 mb-2 block">{t('この思い出を共にしたひと')}</span>
                <div className="flex flex-wrap gap-2">
                  {/* メインの関連人物（person_id） */}
                  {(() => {
                    const mainPerson = people.find(p => p.id === selectedMemory.person_id);
                    if (mainPerson) {
                      return (
                        <Link 
                          href={`/person/${mainPerson.id}`}
                          className="flex items-center gap-1.5 bg-primary/10 hover:bg-primary/20 px-2 py-1 rounded-full border border-primary/20 transition-colors"
                        >
                          <div className="w-5 h-5 rounded-full overflow-hidden bg-primary/20 flex-shrink-0 flex items-center justify-center">
                            {mainPerson.avatar_url ? (
                              <img src={mainPerson.avatar_url} alt={mainPerson.name} className="w-full h-full object-cover" />
                            ) : (
                              <Icon name="person" size={12} className="opacity-70" />
                            )}
                          </div>
                          <span className="text-xs font-bold truncate max-w-[100px]">
                            {mainPerson.name}
                          </span>
                        </Link>
                      );
                    }
                    return null;
                  })()}
                  {/* 共有された人物（shared_with_ids） */}
                  {selectedMemory.shared_with_ids && selectedMemory.shared_with_ids
                    .filter(pid => pid !== selectedMemory.person_id)
                    .map(participantId => {
                      const participant = people.find(p => p.id === participantId);
                      if (!participant) return null;
                      return (
                        <Link 
                          key={participantId} 
                          href={`/person/${participantId}`}
                          className="flex items-center gap-1.5 bg-primary/10 hover:bg-primary/20 px-2 py-1 rounded-full border border-primary/20 transition-colors"
                        >
                          <div className="w-5 h-5 rounded-full overflow-hidden bg-primary/20 flex-shrink-0 flex items-center justify-center">
                            {participant.avatar_url ? (
                              <img src={participant.avatar_url} alt={participant.name} className="w-full h-full object-cover" />
                            ) : (
                              <Icon name="person" size={12} className="opacity-70" />
                            )}
                          </div>
                          <span className="text-xs font-bold truncate max-w-[100px]">
                            {participant.name}
                          </span>
                        </Link>
                      );
                    })}
                </div>
              </div>
            </div>
            <div className="p-4 border-t border-foreground/5 flex justify-between items-center">
              <div className="flex gap-2">
                <Link href={`/person/${selectedMemory.person_id}/memory/${selectedMemory.id}/edit`}>
                  <Button 
                    variant="icon" 
                    className="text-foreground hover:bg-foreground/10 transition-colors"
                    title={t('思い出を編集')}
                  >
                    <Icon name="edit" />
                  </Button>
                </Link>
              </div>
              <Button variant="primary" onClick={() => setSelectedMemory(null)}>{t('閉じる')}</Button>
            </div>
          </Card>
        </div>
      )}
    </PageContainer>
  );
}
