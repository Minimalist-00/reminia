"use client";

import React, { useState, useEffect, Suspense, useRef, useMemo } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { LazyImage } from '@/components/LazyImage';
import { Icon } from '@/components/Icon';
import { PageContainer } from '@/components/PageContainer';
import { useLanguage } from '@/contexts/LanguageContext';
import { FeedbackModal } from '@/components/FeedbackModal';
import { MultiPersonSelectModal } from '@/components/MultiPersonSelectModal';
import { getSortValueFromDateString } from '@/utils/date';
import { MemoryModal } from '@/components/MemoryModal';
import { YearMonthPickerModal } from '@/components/YearMonthPickerModal';
import { TutorialModal } from '@/components/TutorialModal';
import { useAllMemories } from '@/hooks/useAllMemories';
import { usePeople } from '@/hooks/usePeople';
import { useProfile } from '@/hooks/useProfile';
import { Database } from '@/types/database.types';
import { toast } from 'sonner';
import { supabase } from '@/utils/supabase/client';
import { mutate } from 'swr';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragOverlay,
  defaultDropAnimationSideEffects,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

type Memory = Database['public']['Tables']['memories']['Row'];

function SortableMemoryListCard({ memory, onClick, onToggleFavorite, t, isDimmed }: { memory: Memory, onClick: () => void, onToggleFavorite: (m: Memory, e: React.MouseEvent) => void, t: any, isDimmed?: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: memory.id });
  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
    zIndex: isDragging ? 10 : undefined,
    WebkitTouchCallout: 'none',
  };
  const displayableTitle = memory.title || t('タイトルなし');

  return (
    <Card 
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`select-none cursor-pointer flex items-center gap-3 p-3 transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-lg hover:scale-[1.01] active:scale-[0.99] active:translate-y-0 relative ${isDragging ? 'opacity-90 ring-2 ring-primary shadow-2xl scale-105 z-50' : ''} ${isDimmed ? 'opacity-30 grayscale pointer-events-none' : ''}`}
      onClick={(e) => {
        if (!isDragging) {
           onClick();
        }
      }}
    >
      <div className="flex-1 flex items-center gap-3 min-w-0 pointer-events-none">
        <div className="w-16 h-16 rounded-xl flex items-center justify-center flex-shrink-0 overflow-hidden relative">
          {memory.thumbnail_url || (memory.image_urls && memory.image_urls.length > 0) ? (
            <LazyImage src={memory.thumbnail_url || memory.image_urls![0]} alt={displayableTitle} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-1 bg-white dark:bg-[#2a2a2a] border border-black/8 dark:border-white/10 shadow-[inset_0_1px_3px_rgba(0,0,0,0.06)] rounded-xl">
              <Icon name="photo" size={22} className="opacity-25" />
            </div>
          )}
          {memory.image_urls && memory.image_urls.length > 1 && (
            <div className="absolute bottom-1 right-1 bg-black/60 text-white text-[10px] px-1 rounded-sm flex items-center gap-0.5">
              <Icon name="collections" size={10} /> {memory.image_urls.length}
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0 pr-8">
          <h2 className="text-sm font-bold truncate pr-4">{displayableTitle}</h2>
          <div className="flex items-center gap-x-2 text-xs opacity-70 mt-1">
            {memory.happened_at && (
              <span className="flex items-center gap-0.5 shrink-0">
                <Icon name="calendar_today" size={12} /> {memory.happened_at}
              </span>
            )}
            {memory.location && (
              <span className="flex items-center gap-0.5 min-w-0 flex-1">
                <Icon name="location_on" size={12} className="shrink-0" />
                <span className="truncate">{memory.location}</span>
              </span>
            )}
          </div>
          {memory.categories && memory.categories.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-1.5">
              {memory.categories.map((cat: string, idx: number) => (
                <span key={idx} className="tag-badge text-[10px] px-1.5 py-0.5">
                  #{cat}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
      <button
        type="button"
        onClick={(e) => onToggleFavorite(memory, e)}
        className={`absolute top-2 right-2 w-8 h-8 flex items-center justify-center rounded-full transition-colors z-10 ${
          memory.is_favorite 
            ? 'bg-black/5 dark:bg-white/10 text-yellow-500 hover:bg-black/10 dark:hover:bg-white/20' 
            : 'bg-black/5 dark:bg-white/10 text-[var(--foreground)]/20 hover:bg-black/10 dark:hover:bg-white/20 hover:text-[var(--foreground)]/60'
        }`}
      >
        <Icon name="star" filled={memory.is_favorite} size={24} />
      </button>
    </Card>
  );
}

function SortableMemoryGridCard({ memory, onClick, onToggleFavorite, t, isDimmed }: { memory: Memory, onClick: () => void, onToggleFavorite: (m: Memory, e: React.MouseEvent) => void, t: any, isDimmed?: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: memory.id });
  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
    zIndex: isDragging ? 10 : undefined,
    WebkitTouchCallout: 'none',
  };
  const displayableTitle = memory.title || t('タイトルなし');

  return (
    <div 
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`group select-none aspect-square bg-foreground/5 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow relative cursor-pointer ${isDragging ? 'opacity-50 ring-2 ring-primary shadow-2xl scale-105 z-50' : ''} ${isDimmed ? 'opacity-30 grayscale pointer-events-none' : ''}`}
      onClick={(e) => {
        if (!isDragging) {
           onClick();
        }
      }}
    >
      {memory.thumbnail_url || (memory.image_urls && memory.image_urls.length > 0) ? (
        <LazyImage src={memory.thumbnail_url || memory.image_urls![0]} alt={displayableTitle} className="w-full h-full object-cover pointer-events-none" />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-foreground/10 pointer-events-none">
          <Icon name="photo" className="opacity-30" />
        </div>
      )}
      <div className="absolute bottom-0 inset-x-0 h-2/5 bg-gradient-to-t from-black/70 via-black/40 to-transparent pb-2 px-1 flex justify-center items-end pointer-events-none">
        <span className="text-white text-[11px] font-medium text-center line-clamp-2 leading-tight drop-shadow-md">
          {displayableTitle}
        </span>
      </div>
      {memory.image_urls && memory.image_urls.length > 1 && (
        <div className="absolute top-1.5 left-1.5 bg-black/60 text-white text-[10px] px-1 rounded-sm flex items-center gap-0.5 pointer-events-none z-10">
          <Icon name="collections" size={10} /> {memory.image_urls.length}
        </div>
      )}
      <button
        type="button"
        onClick={(e) => onToggleFavorite(memory, e)}
        className={`absolute top-1.5 right-1.5 w-7 h-7 md:w-9 md:h-9 flex items-center justify-center rounded-full transition-all duration-200 z-10 ${
          memory.is_favorite 
            ? 'bg-black/20 backdrop-blur-sm text-yellow-400 opacity-100 hover:bg-black/40 hover:scale-110' 
            : 'bg-black/20 backdrop-blur-sm text-white opacity-0 group-hover:opacity-100 hover:bg-black/40 hover:scale-110'
        }`}
      >
        <Icon name="star" filled className="!text-[18px] md:!text-[22px] !w-auto !h-auto" />
      </button>
    </div>
  );
}

function MemoryListCardOverlay({ memory, t }: { memory: Memory, t: any }) {
  const displayableTitle = memory.title || t('タイトルなし');
  return (
    <Card className="select-none flex items-center gap-3 p-3 relative ring-2 ring-primary shadow-2xl opacity-90 scale-[1.02] cursor-grabbing">
      <div className="flex-1 flex items-center gap-3 min-w-0">
        <div className="w-16 h-16 rounded-xl flex items-center justify-center flex-shrink-0 overflow-hidden relative">
          {memory.thumbnail_url || (memory.image_urls && memory.image_urls.length > 0) ? (
            <LazyImage src={memory.thumbnail_url || memory.image_urls![0]} alt={displayableTitle} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-1 bg-white dark:bg-[#2a2a2a] border border-black/8 dark:border-white/10 shadow-[inset_0_1px_3px_rgba(0,0,0,0.06)] rounded-xl">
              <Icon name="photo" size={22} className="opacity-25" />
            </div>
          )}
          {memory.image_urls && memory.image_urls.length > 1 && (
            <div className="absolute bottom-1 right-1 bg-black/60 text-white text-[10px] px-1 rounded-sm flex items-center gap-0.5">
              <Icon name="collections" size={10} /> {memory.image_urls.length}
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0 pr-8">
          <h2 className="text-sm font-bold truncate">{displayableTitle}</h2>
          <div className="flex items-center gap-x-2 text-xs opacity-70 mt-1">
            {memory.happened_at && (
              <span className="flex items-center gap-0.5 shrink-0">
                <Icon name="calendar_today" size={12} /> {memory.happened_at}
              </span>
            )}
            {memory.location && (
              <span className="flex items-center gap-0.5 min-w-0 flex-1">
                <Icon name="location_on" size={12} className="shrink-0" />
                <span className="truncate">{memory.location}</span>
              </span>
            )}
          </div>
          {memory.categories && memory.categories.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-1.5">
              {memory.categories.map((cat: string, idx: number) => (
                <span key={idx} className="tag-badge text-[10px] px-1.5 py-0.5">
                  #{cat}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}

function MemoryGridCardOverlay({ memory, t }: { memory: Memory, t: any }) {
  const displayableTitle = memory.title || t('タイトルなし');
  return (
    <div className="select-none aspect-square bg-foreground/5 rounded-2xl overflow-hidden shadow-2xl relative ring-2 ring-primary scale-105 opacity-90 cursor-grabbing">
      {memory.thumbnail_url || (memory.image_urls && memory.image_urls.length > 0) ? (
        <LazyImage src={memory.thumbnail_url || memory.image_urls![0]} alt={displayableTitle} className="w-full h-full object-cover pointer-events-none" />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-foreground/10 pointer-events-none">
          <Icon name="photo" className="opacity-30" />
        </div>
      )}
      <div className="absolute bottom-0 inset-x-0 h-2/5 bg-gradient-to-t from-black/70 via-black/40 to-transparent pb-2 px-1 flex justify-center items-end pointer-events-none">
        <span className="text-white text-[11px] font-medium text-center line-clamp-2 leading-tight drop-shadow-md">
          {displayableTitle}
        </span>
      </div>
      {memory.image_urls && memory.image_urls.length > 1 && (
        <div className="absolute top-1 right-1 bg-black/60 text-white text-[10px] px-1 rounded-sm flex items-center gap-0.5 pointer-events-none">
          <Icon name="collections" size={10} /> {memory.image_urls.length}
        </div>
      )}
    </div>
  );
}

export function MemoriesClient({ initialMemories }: { initialMemories: Memory[] }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<string>('happened_at_desc');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedYearMonth, setSelectedYearMonth] = useState<string>('');
  const [isFavoritesOnly, setIsFavoritesOnly] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'list' | 'card'>('list');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isYearMonthPickerOpen, setIsYearMonthPickerOpen] = useState(false);
  const [isSpeedDialOpen, setIsSpeedDialOpen] = useState(false);
  const [navigatingAction, setNavigatingAction] = useState<'memory' | 'person' | null>(null);
  const dndId = React.useId();
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [isTutorialModalOpen, setIsTutorialModalOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [selectedMemory, setSelectedMemory] = useState<Memory | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const lastOpenedMemoryId = useRef<string | null>(null);

  const { t, language } = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();
  const memoryIdQuery = searchParams.get('memoryId');

  const { memories, isLoading: loadingMemories, mutate: mutateAllMemories } = useAllMemories(initialMemories);
  const { people } = usePeople();
  const { profile } = useProfile();

  const [isRestored, setIsRestored] = useState(false);
  const [isRestoringModal, setIsRestoringModal] = useState(() => {
    if (typeof window !== 'undefined') {
      return !!sessionStorage.getItem('reminia_reopenMemoryId');
    }
    return false;
  });

  useEffect(() => {
    const handleScroll = () => {
      if (!selectedMemory && document.body.style.overflow !== 'hidden') {
        sessionStorage.setItem(`reminia_scroll_${window.location.pathname}`, window.scrollY.toString());
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [selectedMemory]);

  useEffect(() => {
    if (memories.length > 0 && !loadingMemories) {
      const savedScroll = sessionStorage.getItem(`reminia_scroll_${window.location.pathname}`);
      if (savedScroll) {
        const y = parseInt(savedScroll, 10);
        if (!isNaN(y)) {
          setTimeout(() => window.scrollTo(0, y), 10);
          setTimeout(() => window.scrollTo(0, y), 100);
          setTimeout(() => window.scrollTo(0, y), 300); // 念のため少し後でも強制
        }
      }
    }
  }, [memories.length, loadingMemories]);

  useEffect(() => {
    if (memoryIdQuery && memories.length > 0 && !loadingMemories) {
      if (lastOpenedMemoryId.current !== memoryIdQuery) {
        const mem = memories.find(m => m.id === memoryIdQuery);
        if (mem) {
          setSelectedMemory(mem);
          setCurrentImageIndex(0);
          lastOpenedMemoryId.current = memoryIdQuery;
        }
      }
    } else if (!memoryIdQuery) {
      lastOpenedMemoryId.current = null;
    }
    
    // 編集画面から戻ってきた際の再表示処理
    if (memories.length > 0 && !loadingMemories) {
      const reopenId = sessionStorage.getItem('reminia_reopenMemoryId');
      if (reopenId) {
        const mem = memories.find(m => m.id === reopenId);
        if (mem) {
          setSelectedMemory(mem);
          setCurrentImageIndex(0);
          sessionStorage.removeItem('reminia_reopenMemoryId');
          // モーダルの描画とスクロール復元を少し待ってからオーバーレイを解除
          setTimeout(() => setIsRestoringModal(false), 150);
        } else {
          setIsRestoringModal(false);
          sessionStorage.removeItem('reminia_reopenMemoryId');
        }
      } else {
        setIsRestoringModal(false);
      }
    }
  }, [memoryIdQuery, memories, loadingMemories]);

  const handleCloseMemoryModal = () => {
    setSelectedMemory(null);
    if (memoryIdQuery) {
      const params = new URLSearchParams(searchParams.toString());
      params.delete('memoryId');
      const newUrl = params.toString() ? `/memories?${params.toString()}` : `/memories`;
      router.replace(newUrl, { scroll: false });
    }
  };

  const handleToggleFavorite = async (memory: Memory, e: React.MouseEvent) => {
    e.stopPropagation();
    const newIsFavorite = !memory.is_favorite;
    
    // Optimistic update
    mutateAllMemories((currentMemories: any) => {
      if (!Array.isArray(currentMemories)) return memories.map((m: any) => m.id === memory.id ? { ...m, is_favorite: newIsFavorite } : m);
      return currentMemories.map((m: any) => m.id === memory.id ? { ...m, is_favorite: newIsFavorite } : m);
    }, { revalidate: false });

    if (memory.person_id) {
      mutate(`memories-${memory.person_id}`, (currentMemories: any) => {
        if (!Array.isArray(currentMemories)) return currentMemories;
        return currentMemories.map((m: any) => m.id === memory.id ? { ...m, is_favorite: newIsFavorite } : m);
      }, { revalidate: false });
    }
    
    const { error } = await supabase
      .from('memories')
      .update({ is_favorite: newIsFavorite })
      .eq('id', memory.id);
      
    if (error) {
      // Revert if error
      mutateAllMemories();
      if (memory.person_id) mutate(`memories-${memory.person_id}`);
      toast.error(t('エラー'), { description: t('更新に失敗しました') });
    }
  };

  const handleDeleteMemory = (memoryId: string) => {
    toast(t('この思い出を削除してもよろしいですか？'), {
      description: t('この操作は取り消せません。'),
      action: {
        label: t('削除する'),
        onClick: async () => {
          const { error } = await supabase
            .from('memories')
            .delete()
            .eq('id', memoryId);

          if (error) {
            console.error('Error deleting memory:', error);
            toast.error(t('エラー'), { description: t('思い出の削除に失敗しました') });
            return;
          }

          setSelectedMemory(null);
          mutateAllMemories((currentMemories: any) => {
            const baseArray = Array.isArray(currentMemories) ? currentMemories : memories;
            if (!Array.isArray(baseArray)) return baseArray;
            return baseArray.filter((m: any) => m.id !== memoryId);
          });
          toast.success(t('思い出の削除が完了しました'));
        }
      },
      cancel: {
        label: t('キャンセル'),
        onClick: () => {}
      }
    });
  };

  // マウント時にセッションストレージから復元
  useEffect(() => {
    const savedSearchQuery = localStorage.getItem('reminia_memory_searchQuery');
    const savedSortBy = localStorage.getItem('reminia_memory_sortBy');
    const savedViewMode = localStorage.getItem('reminia_memory_viewMode');
    const savedCategory = localStorage.getItem('reminia_memory_category');
    const savedYearMonth = localStorage.getItem('reminia_memory_yearMonth');
    const savedFavoritesOnly = localStorage.getItem('reminia_memory_favoritesOnly');

    if (savedSearchQuery) setSearchQuery(savedSearchQuery);
    if (savedSortBy) setSortBy(savedSortBy);
    if (savedViewMode === 'card' || savedViewMode === 'list') setViewMode(savedViewMode);
    if (savedCategory) setSelectedCategory(savedCategory);
    if (savedYearMonth) setSelectedYearMonth(savedYearMonth);
    if (savedFavoritesOnly === 'true') setIsFavoritesOnly(true);

    setIsRestored(true);
  }, []);

  // 状態が変わるたびにセッションストレージに保存
  useEffect(() => {
    if (!isRestored) return;
    localStorage.setItem('reminia_memory_searchQuery', searchQuery);
    localStorage.setItem('reminia_memory_sortBy', sortBy);
    localStorage.setItem('reminia_memory_viewMode', viewMode);
    localStorage.setItem('reminia_memory_category', selectedCategory);
    localStorage.setItem('reminia_memory_yearMonth', selectedYearMonth);
    localStorage.setItem('reminia_memory_favoritesOnly', isFavoritesOnly.toString());
  }, [searchQuery, sortBy, viewMode, selectedCategory, selectedYearMonth, isFavoritesOnly, isRestored]);

  const totalMemoriesCount = memories.length;

  const sortLabels: Record<string, string> = {
    'custom': t('カスタム順 (並び替え)'),
    'happened_at_desc': t('日付順 (新)'),
    'happened_at_asc': t('日付順 (古)'),
    'created_at_desc': t('追加順 (新)'),
    'created_at_asc': t('追加順 (古)'),
  };

  const availableCategories = useMemo(() => {
    const cats = new Set<string>();
    memories.forEach(m => {
      if (m.categories) {
        m.categories.forEach(c => cats.add(c));
      }
    });
    return Array.from(cats).sort();
  }, [memories]);



  const activeFilters = [];
  if (selectedCategory) {
    activeFilters.push({
      id: 'category',
      label: `${t('カテゴリ')}: ${selectedCategory}`,
      onClear: () => setSelectedCategory('')
    });
  }
  if (selectedYearMonth) {
    const yearStr = selectedYearMonth.substring(0, 4);
    const monthNum = selectedYearMonth.length > 4 ? parseInt(selectedYearMonth.substring(5, 7), 10) : null;
    const ymLabel = monthNum 
      ? (language === 'en' ? `${t(`${monthNum}月`)} ${yearStr}` : `${yearStr}年${monthNum}月`)
      : (language === 'en' ? yearStr : `${yearStr}年`);
    activeFilters.push({
      id: 'yearMonth',
      label: `${t('時期')}: ${ymLabel}`,
      onClear: () => setSelectedYearMonth('')
    });
  }
  if (isFavoritesOnly) {
    activeFilters.push({
      id: 'favorites',
      label: t('お気に入りのみ'),
      onClear: () => setIsFavoritesOnly(false)
    });
  }

  const filteredMemories = memories.filter(memory => {
    const displayableTitle = memory.title || t('タイトルなし');
    const matchesTitle = displayableTitle.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCategory = selectedCategory ? memory.categories?.includes(selectedCategory) : true;
    const matchesFavorites = isFavoritesOnly ? memory.is_favorite === true : true;
    
    let matchesYearMonth = true;
    if (selectedYearMonth) {
      if (!memory.happened_at) {
        matchesYearMonth = false;
      } else {
        const normalizedDate = memory.happened_at.replace(/\//g, '-');
        matchesYearMonth = normalizedDate.startsWith(selectedYearMonth);
      }
    }

    return matchesTitle && matchesCategory && matchesYearMonth && matchesFavorites;
  });

  const sortedMemories = useMemo(() => {
    const fallback = (a: any, b: any) => (a.id || '').localeCompare(b.id || '');
    const arr = [...filteredMemories];
    
    arr.sort((a, b) => {
      if (sortBy === 'custom') {
        const orderA = a.custom_order ?? (new Date(a.created_at || 0).getTime());
        const orderB = b.custom_order ?? (new Date(b.created_at || 0).getTime());
        const diff = orderB - orderA; // Descending order
        return diff !== 0 ? diff : fallback(a, b);
      }
      
      const dateKey = sortBy.startsWith('created_at') ? 'created_at' : 'happened_at';
      const hasDateA = !!a[dateKey];
      const hasDateB = !!b[dateKey];
      
      const isAsc = sortBy.endsWith('_asc');

      if (hasDateA && hasDateB) {
        const valA = getSortValueFromDateString(a[dateKey]!);
        const valB = getSortValueFromDateString(b[dateKey]!);
        const diff = valA - valB;
        if (diff !== 0) return isAsc ? diff : -diff;
        
        if (dateKey === 'happened_at') {
          const orderA = a.custom_order ?? (new Date(a.created_at || 0).getTime());
          const orderB = b.custom_order ?? (new Date(b.created_at || 0).getTime());
          const customDiff = orderB - orderA;
          if (customDiff !== 0) return isAsc ? -customDiff : customDiff;
        }

        const createdDiff = new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
        return createdDiff !== 0 ? createdDiff : fallback(a, b);
      }
      if (hasDateA && !hasDateB) return -1;
      if (!hasDateA && hasDateB) return 1;
      const createdDiff = new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
      return createdDiff !== 0 ? createdDiff : fallback(a, b);
    });
    
    return arr || [];
  }, [filteredMemories, sortBy]);

  const activeItemDate = useMemo(() => {
    if (!activeId) return null;
    return sortedMemories.find(m => m.id === activeId)?.happened_at || null;
  }, [activeId, sortedMemories]);

  const isSortableMode = sortBy === 'custom' || sortBy === 'happened_at_desc' || sortBy === 'happened_at_asc';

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

  const sensors = useSensors(
    useSensor(MouseSensor, {
      activationConstraint: { distance: 10 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 250, tolerance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = event;
    
    if (over && (active.id as string) !== over.id) {
      const activeItem = sortedMemories.find(m => m.id === (active.id as string));
      const overItem = sortedMemories.find(m => m.id === (over.id as string));

      if (sortBy === 'happened_at_desc' || sortBy === 'happened_at_asc') {
        if (activeItem?.happened_at !== overItem?.happened_at) {
          return;
        }
      }

      const oldIndex = sortedMemories.findIndex((m) => m.id === (active.id as string));
      const newIndex = sortedMemories.findIndex((m) => m.id === (over.id as string));
      
      if (oldIndex !== -1 && newIndex !== -1) {
        const newArray = arrayMove(sortedMemories, oldIndex, newIndex);
        const prevItem = newArray[newIndex - 1];
        const nextItem = newArray[newIndex + 1];
        
        const getOrder = (item: any) => item?.custom_order ?? (new Date(item?.created_at || 0).getTime());
        
        let newCustomOrder = 0;
        let prevOrder = prevItem ? getOrder(prevItem) : null;
        let nextOrder = nextItem ? getOrder(nextItem) : null;

        if (prevOrder !== null && nextOrder !== null) {
          if (prevOrder > nextOrder) {
            newCustomOrder = (prevOrder + nextOrder) / 2;
          } else {
            newCustomOrder = prevOrder; // Force collision to be handled by cascade
          }
        } else if (prevOrder !== null) {
          newCustomOrder = prevOrder - 1000;
        } else if (nextOrder !== null) {
          newCustomOrder = nextOrder + 1000;
        } else {
          newCustomOrder = Date.now();
        }

        const tentativelyUpdatedArray = newArray.map(m => 
          m.id === active.id ? { ...m, custom_order: newCustomOrder } : m
        );

        const finalArray = [...tentativelyUpdatedArray];
        const updatesToBackend: { id: string, custom_order: number }[] = [];

        // Enforce strict descending order to fix any identical custom_order collisions
        for (let i = 1; i < finalArray.length; i++) {
           let prevObjOrder = getOrder(finalArray[i - 1]);
           let currentObjOrder = getOrder(finalArray[i]);
           
           if (currentObjOrder >= prevObjOrder) {
               const fixedOrder = prevObjOrder - 0.001;
               finalArray[i] = { ...finalArray[i], custom_order: fixedOrder };
               if (finalArray[i].id !== active.id) {
                 updatesToBackend.push({ id: finalArray[i].id as string, custom_order: fixedOrder });
               }
           }
        }
        
        updatesToBackend.push({ 
          id: active.id as string, 
          custom_order: finalArray.find(m => m.id === active.id)!.custom_order 
        });

        // Optimistically update local SWR state
        mutateAllMemories((current: any) => {
          const baseArray = Array.isArray(current) ? current : memories;
          if (!Array.isArray(baseArray)) return baseArray;
          return baseArray.map(m => {
             const finalM = finalArray.find(f => f.id === m.id);
             if (finalM) return { ...m, custom_order: finalM.custom_order };
             return m;
          });
        }, { revalidate: false });
        
        // Ensure we are in custom sort mode, but keep happened_at_* if we are sorting on the same day
        // 一時的にカスタムモードをオフにしているため、自動切り替えをコメントアウト
        /*
        if (sortBy !== 'custom' && sortBy !== 'happened_at_desc' && sortBy !== 'happened_at_asc') {
          setSortBy('custom');
        }
        */

        // Send to backend
        const results = await Promise.all(updatesToBackend.map(update => 
          supabase.from('memories').update({ custom_order: update.custom_order }).eq('id', update.id)
        ));
        
        const hasError = results.some(r => r.error);
        if (hasError) {
          console.error("Sort update error:", results.find(r => r.error)?.error);
          toast.error(t('エラー'), { description: t('並び替えの保存に失敗しました') });
          mutateAllMemories(); // Revert
        }
      }
    }
  };

  return (
    <DndContext 
      id={dndId}
      sensors={sensors} 
      collisionDetection={closestCenter} 
      onDragStart={(event) => setActiveId(event.active.id as string)}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveId(null)}
    >
      {/* ドラッグ中のヒント */}
      {activeId && (sortBy === 'happened_at_desc' || sortBy === 'happened_at_asc') && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 bg-[var(--foreground)] text-[var(--background)] px-4 py-2 rounded-full text-sm font-bold shadow-lg z-[100] animate-in fade-in slide-in-from-top-4 pointer-events-none">
          {t('同じ日だけ並び替えできます')}
        </div>
      )}

      {/* 画面切り替わりのチラつき防止用オーバーレイ */}
      {isRestoringModal && (
        <div className="fixed inset-0 z-[100] bg-background"></div>
      )}
      <PageContainer
      isWide={true}
      onTitleClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      headerLeftElement={
        <Link 
          href="/" 
          className="flex items-center gap-2.5 -ml-2 hover:opacity-80 transition-opacity"
        >
          <img src="/icon.png" alt="Reminia Logo" className="w-8 h-8 rounded-lg shadow-sm" />
          <span className="text-xl font-bold tracking-tight">Reminia</span>
        </Link>
      }
      headerRightElement={
        <div className="flex items-center gap-1 md:hidden">
        </div>
      }
    >
      {/* 検索バーとフィルター */}
      <div className="relative z-10 flex flex-col gap-3">
        <div className="flex items-center h-11 pl-4 pr-3 bg-[var(--filter-bg)] border border-black/10 dark:border-white/10 rounded-full shadow-[0_2px_8px_rgba(74,107,101,0.08)] focus-within:border-[var(--primary)] focus-within:ring-2 focus-within:ring-[var(--focus-ring-color)] transition-all duration-200">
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

          {/* お気に入りフィルター切り替えボタン */}
          <button
            type="button"
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors flex-shrink-0 cursor-pointer mr-1 ${
              isFavoritesOnly
                ? "bg-yellow-100/50 dark:bg-yellow-900/30 text-yellow-500"
                : "text-[var(--foreground)]/60 hover:bg-[var(--btn-icon-hover-bg)] hover:text-[var(--foreground)]"
            }`}
            onClick={() => setIsFavoritesOnly(!isFavoritesOnly)}
            aria-label={t('お気に入りのみ')}
          >
            <Icon name="star" filled={isFavoritesOnly} size={18} />
          </button>
          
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
            aria-label={t('フィルターを開く')}
          >
            <Icon name="tune" size={18} />
          </button>
        </div>
        
        {isFilterOpen && (
          <div className="flex flex-col gap-3 p-4 bg-[var(--filter-bg)] rounded-2xl shadow-sm border border-black/5 dark:border-white/10 animate-in fade-in slide-in-from-top-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold opacity-80">{t('詳細フィルター')} ({t('全')} {totalMemoriesCount} {t('件', totalMemoriesCount)})</span>
              {activeFilters.length > 0 && (
                <button 
                  onClick={() => {
                    setSortBy('happened_at_desc');
                    setSelectedCategory('');
                    setSelectedYearMonth('');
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
                {/* 一時的にカスタムを非表示にする
                <option value="custom">{t('カスタム順 (並び替え)')}</option>
                */}
                <option value="happened_at_desc">{t('日付順 (新)')}</option>
                <option value="happened_at_asc">{t('日付順 (古)')}</option>
                <option value="created_at_desc">{t('追加順 (新)')}</option>
                <option value="created_at_asc">{t('追加順 (古)')}</option>
              </select>
            </div>

            {/* カテゴリセクション */}
            {availableCategories.length > 0 && (
              <div className="flex flex-col gap-2 mt-2">
                <span className="text-xs font-bold opacity-60 flex items-center gap-1">
                  <Icon name="label" size={14} /> {t('カテゴリ')}
                </span>
                <select 
                  className="filter-select text-sm px-3 py-2 w-full !bg-white/50 dark:!bg-black/20"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                >
                  <option value="">{t('すべて')}</option>
                  {availableCategories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
            )}

            {/* 年月セクション */}
            <div className="flex flex-col gap-2 mt-2">
              <span className="text-xs font-bold opacity-60 flex items-center gap-1">
                <Icon name="calendar_month" size={14} /> {t('時期')}
              </span>
              <button 
                type="button"
                className="filter-select text-sm px-3 py-2 w-full !bg-white/50 dark:!bg-black/20 text-left flex items-center justify-between"
                onClick={() => setIsYearMonthPickerOpen(true)}
              >
                <span>
                  {selectedYearMonth 
                    ? (selectedYearMonth.length === 4 
                        ? (language === 'en' ? selectedYearMonth : `${selectedYearMonth}年`) 
                        : (language === 'en' 
                            ? `${t(`${parseInt(selectedYearMonth.substring(5, 7), 10)}月`)} ${selectedYearMonth.substring(0, 4)}` 
                            : `${selectedYearMonth.substring(0, 4)}年${parseInt(selectedYearMonth.substring(5, 7), 10)}月`))
                    : t('すべて')}
                </span>
                <Icon name="expand_more" size={18} className="opacity-50" />
              </button>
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 -mt-3">
          {(() => {
            const content = sortBy === 'custom' ? (
              sortedMemories.map(memory => (
                <SortableMemoryListCard 
                  key={memory.id} 
                  memory={memory} 
                  t={t} 
                  onToggleFavorite={handleToggleFavorite}
                  isDimmed={!!activeItemDate && memory.happened_at !== activeItemDate}
                  onClick={() => { setSelectedMemory(memory); setCurrentImageIndex(0); }} 
                />
              ))
            ) : (() => {
              const yearGroups: { yearStr: string; months: { monthStr: string; items: any[] }[] }[] = [];
              sortedMemories.forEach(memory => {
                const dateToUse = sortBy.startsWith('created_at') ? memory.created_at : memory.happened_at;
                let yearStr = t('不明');
                let monthStr = '';
                if (dateToUse) {
                  const yearMatch = dateToUse.match(/(20\d{2})/);
                  if (yearMatch) {
                    yearStr = yearMatch[1];
                    const monthMatch = dateToUse.match(/^\d{4}[-/.年](\d{1,2})(?:月)?/);
                    if (monthMatch) {
                      monthStr = `${parseInt(monthMatch[1], 10)}月`;
                    } else if (!/^\d{4}$/.test(dateToUse.trim())) {
                      const d = new Date(dateToUse);
                      if (!isNaN(d.getTime())) monthStr = `${d.getMonth() + 1}月`;
                    }
                  }
                }
                let yGroup = yearGroups.find(g => g.yearStr === yearStr);
                if (!yGroup) {
                  yGroup = { yearStr, months: [] };
                  yearGroups.push(yGroup);
                }
                let mGroup = yGroup.months.find(m => m.monthStr === monthStr);
                if (!mGroup) {
                  mGroup = { monthStr, items: [] };
                  yGroup.months.push(mGroup);
                }
                mGroup.items.push(memory);
              });

              return yearGroups.map((yGroup, yIndex) => (
                <React.Fragment key={yGroup.yearStr}>
                  <div className={`col-span-full flex items-center gap-4 mb-1 ${yIndex > 0 ? 'mt-6' : ''}`}>
                    <div className="text-xl font-bold opacity-90">{yGroup.yearStr}{yGroup.yearStr !== t('不明') ? (language === 'en' ? '' : '年') : ''}</div>
                    <div className="flex-1 h-[2px] bg-foreground/10"></div>
                  </div>
                  {yGroup.months.map((mGroup, mIndex) => (
                    <React.Fragment key={mGroup.monthStr}>
                      {mGroup.monthStr && (
                        <div className={`col-span-full flex items-center gap-4 mb-0 ${mIndex === 0 ? '-mt-2' : 'mt-4'}`}>
                          <div className="text-sm font-bold opacity-75">{t(mGroup.monthStr)}</div>
                        </div>
                      )}
                      {mGroup.items.map(memory => {
                        const displayableTitle = memory.title || t('タイトルなし');
                        if (isSortableMode) {
                          return (
                            <SortableMemoryListCard 
                              key={memory.id} 
                              memory={memory} 
                              t={t} 
                              onToggleFavorite={handleToggleFavorite}
                              isDimmed={!!activeItemDate && memory.happened_at !== activeItemDate}
                              onClick={() => { setSelectedMemory(memory); setCurrentImageIndex(0); }} 
                            />
                          );
                        }
                        return (
                          <React.Fragment key={memory.id}>
                    <Card 
                      className="flex items-center gap-3 cursor-pointer p-3 transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-lg hover:scale-[1.01] active:scale-[0.99] active:translate-y-0 relative"
                      onClick={() => {
                        setSelectedMemory(memory);
                        setCurrentImageIndex(0);
                      }}
                    >
                      <div className="w-16 h-16 rounded-xl flex items-center justify-center flex-shrink-0 overflow-hidden relative">
                        {memory.thumbnail_url || (memory.image_urls && memory.image_urls.length > 0) ? (
                          <LazyImage src={memory.thumbnail_url || memory.image_urls![0]} alt={displayableTitle} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center gap-1 bg-white dark:bg-[#2a2a2a] border border-black/8 dark:border-white/10 shadow-[inset_0_1px_3px_rgba(0,0,0,0.06)] rounded-xl">
                            <Icon name="photo" size={22} className="opacity-25" />
                          </div>
                        )}
                        {memory.image_urls && memory.image_urls.length > 1 && (
                          <div className="absolute bottom-1 right-1 bg-black/60 text-white text-[10px] px-1 rounded-sm flex items-center gap-0.5">
                            <Icon name="collections" size={10} /> {memory.image_urls.length}
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0 pr-8">
                        <h2 className="text-sm font-bold truncate pr-4">{displayableTitle}</h2>
                        <div className="flex items-center gap-x-2 text-xs opacity-70 mt-1">
                          {memory.happened_at && (
                            <span className="flex items-center gap-0.5 shrink-0">
                              <Icon name="calendar_today" size={12} /> {memory.happened_at}
                            </span>
                          )}
                          {memory.location && (
                            <span className="flex items-center gap-0.5 min-w-0 flex-1">
                              <Icon name="location_on" size={12} className="shrink-0" />
                              <span className="truncate">{memory.location}</span>
                            </span>
                          )}
                        </div>
                        {memory.categories && memory.categories.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {memory.categories.map((cat: string, idx: number) => (
                              <span key={idx} className="tag-badge text-[10px] px-1.5 py-0.5">
                                #{cat}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={(e) => handleToggleFavorite(memory, e)}
                        className={`absolute top-2 right-2 w-8 h-8 flex items-center justify-center rounded-full transition-colors z-10 ${
                          memory.is_favorite 
                            ? 'bg-black/5 dark:bg-white/10 text-yellow-500 hover:bg-black/10 dark:hover:bg-white/20' 
                            : 'bg-black/5 dark:bg-white/10 text-[var(--foreground)]/20 hover:bg-black/10 dark:hover:bg-white/20 hover:text-[var(--foreground)]/60'
                        }`}
                      >
                        <Icon name="star" filled={memory.is_favorite} size={24} />
                      </button>
                    </Card>
                          </React.Fragment>
                        );
                      })}
                    </React.Fragment>
                  ))}
                </React.Fragment>
              ));
            })();

            return isSortableMode ? (
              <SortableContext items={sortedMemories.map(m => m.id)} strategy={rectSortingStrategy}>
                {content}
              </SortableContext>
            ) : content;
          })()}
        </div>
      ) : (
        // === カード表示 (グリッド) ===
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4 -mt-3">
          {(() => {
            const content = sortBy === 'custom' ? (
              sortedMemories.map(memory => (
                <SortableMemoryGridCard 
                  key={memory.id} 
                  memory={memory} 
                  t={t} 
                  onToggleFavorite={handleToggleFavorite}
                  isDimmed={!!activeItemDate && memory.happened_at !== activeItemDate}
                  onClick={() => { setSelectedMemory(memory); setCurrentImageIndex(0); }} 
                />
              ))
            ) : (() => {
              const yearGroups: { yearStr: string; months: { monthStr: string; items: any[] }[] }[] = [];
              sortedMemories.forEach(memory => {
                const dateToUse = sortBy.startsWith('created_at') ? memory.created_at : memory.happened_at;
                let yearStr = t('不明');
                let monthStr = '';
                if (dateToUse) {
                  const yearMatch = dateToUse.match(/(20\d{2})/);
                  if (yearMatch) {
                    yearStr = yearMatch[1];
                    const monthMatch = dateToUse.match(/^\d{4}[-/.年](\d{1,2})(?:月)?/);
                    if (monthMatch) {
                      monthStr = `${parseInt(monthMatch[1], 10)}月`;
                    } else if (!/^\d{4}$/.test(dateToUse.trim())) {
                      const d = new Date(dateToUse);
                      if (!isNaN(d.getTime())) monthStr = `${d.getMonth() + 1}月`;
                    }
                  }
                }
                let yGroup = yearGroups.find(g => g.yearStr === yearStr);
                if (!yGroup) {
                  yGroup = { yearStr, months: [] };
                  yearGroups.push(yGroup);
                }
                let mGroup = yGroup.months.find(m => m.monthStr === monthStr);
                if (!mGroup) {
                  mGroup = { monthStr, items: [] };
                  yGroup.months.push(mGroup);
                }
                mGroup.items.push(memory);
              });

              return yearGroups.map((yGroup, yIndex) => (
                <React.Fragment key={yGroup.yearStr}>
                  <div className={`col-span-full flex items-center gap-4 mb-1 ${yIndex > 0 ? 'mt-6' : ''}`}>
                    <div className="text-xl font-bold opacity-90">{yGroup.yearStr}{yGroup.yearStr !== t('不明') ? (language === 'en' ? '' : '年') : ''}</div>
                    <div className="flex-1 h-[2px] bg-foreground/10"></div>
                  </div>
                  {yGroup.months.map((mGroup, mIndex) => (
                    <React.Fragment key={mGroup.monthStr}>
                      {mGroup.monthStr && (
                        <div className={`col-span-full flex items-center gap-4 mb-0 ${mIndex === 0 ? '-mt-2' : 'mt-4'}`}>
                          <div className="text-sm font-bold opacity-75">{t(mGroup.monthStr)}</div>
                        </div>
                      )}
                      {mGroup.items.map(memory => {
                        if (isSortableMode) {
                          return (
                            <SortableMemoryGridCard 
                              key={memory.id} 
                              memory={memory} 
                              t={t} 
                              onToggleFavorite={handleToggleFavorite}
                              isDimmed={!!activeItemDate && memory.happened_at !== activeItemDate}
                              onClick={() => { setSelectedMemory(memory); setCurrentImageIndex(0); }} 
                            />
                          );
                        }
                        return (
                          <React.Fragment key={memory.id}>
                    <div 
                      className="group aspect-square rounded-2xl overflow-hidden cursor-pointer shadow-sm relative transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-xl hover:scale-[1.03] active:scale-[0.98] active:translate-y-0"
                      onClick={() => {
                        setSelectedMemory(memory);
                        setCurrentImageIndex(0);
                      }}
                    >
                      {memory.thumbnail_url || (memory.image_urls && memory.image_urls.length > 0) ? (
                        <>
                          <LazyImage src={memory.thumbnail_url || memory.image_urls![0]} alt={memory.title || t('思い出')} className="w-full h-full object-cover" />
                          {/* タイトル表示（画像あり） */}
                          <div className="absolute bottom-0 inset-x-0 h-2/5 bg-gradient-to-t from-black/70 via-black/40 to-transparent pb-2 px-1 flex justify-center items-end">
                            <span className="text-white text-[11px] font-medium text-center line-clamp-2 leading-tight drop-shadow-md">
                              {memory.title || t('タイトルなし')}
                            </span>
                          </div>
                        </>
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-white dark:bg-[#232323] border-2 border-dashed border-black/10 dark:border-white/10 rounded-2xl">
                          <Icon name="photo" size={28} className="opacity-20" />
                          <span className="text-[11px] font-medium text-center line-clamp-2 leading-tight px-2 opacity-60">
                            {memory.title || t('タイトルなし')}
                          </span>
                        </div>
                      )}
                      {memory.image_urls && memory.image_urls.length > 1 && (
                        <div className="absolute top-2 left-2 bg-black/60 text-white text-[10px] px-1.5 py-0.5 rounded-md flex items-center gap-0.5 shadow-sm z-10">
                          <Icon name="collections" size={12} /> {memory.image_urls.length}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={(e) => handleToggleFavorite(memory, e)}
                        className={`absolute top-1.5 right-1.5 w-7 h-7 md:w-9 md:h-9 flex items-center justify-center rounded-full transition-all duration-200 z-10 ${
                          memory.is_favorite 
                            ? 'bg-black/20 backdrop-blur-sm text-yellow-400 opacity-100 hover:bg-black/40 hover:scale-110' 
                            : 'bg-black/20 backdrop-blur-sm text-white opacity-0 group-hover:opacity-100 hover:bg-black/40 hover:scale-110'
                        }`}
                      >
                        <Icon name="star" filled className="!text-[18px] md:!text-[22px] !w-auto !h-auto" />
                      </button>
                    </div>
                          </React.Fragment>
                        );
                      })}
                    </React.Fragment>
                  ))}
                </React.Fragment>
              ));
            })();

            return isSortableMode ? (
              <SortableContext items={sortedMemories.map(m => m.id)} strategy={rectSortingStrategy}>
                {content}
              </SortableContext>
            ) : content;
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
      <div className="fixed bottom-24 md:bottom-8 right-6 md:right-12 z-30 pointer-events-none flex justify-end">
        <div className="relative pointer-events-auto flex flex-col items-center gap-3">
          {/* 展開されるメニュー */}
          {isSpeedDialOpen && (
            <div className="flex flex-col gap-4 mb-2 items-center">
              <Link href="/memory/add" className="relative flex items-center justify-center group animate-in slide-in-from-bottom-8 fade-in zoom-in-90 duration-300 fill-mode-both" onClick={() => setNavigatingAction('memory')}>
                <span className="absolute right-full mr-4 top-1/2 -translate-y-1/2 whitespace-nowrap bg-foreground dark:bg-gray-800 text-white text-sm font-bold px-3 py-1.5 rounded-lg shadow-sm border border-white dark:border-gray-700 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity block before:content-[''] before:absolute before:top-1/2 before:-translate-y-1/2 before:left-full before:border-y-[6px] before:border-y-transparent before:border-l-[6px] before:border-l-white dark:before:border-l-gray-700 before:border-r-0 after:content-[''] after:absolute after:top-1/2 after:-translate-y-1/2 after:left-[calc(100%-1px)] after:border-y-[5px] after:border-y-transparent after:border-l-[5px] after:border-l-foreground dark:after:border-l-gray-800 after:border-r-0">{t('思い出を追加')}</span>
                <Button variant="icon" className="w-12 h-12 !p-0 !rounded-full shadow-md !bg-white dark:!bg-gray-800 hover:!bg-gray-100 dark:hover:!bg-gray-700 border border-foreground/5 transition-transform hover:scale-105">
                  {navigatingAction === 'memory' ? (
                    <Icon name="sync" size={24} className="text-primary animate-spin" />
                  ) : (
                    <Icon name="history_edu" size={24} className="text-primary" />
                  )}
                </Button>
              </Link>
              <Link href="/person/add" prefetch={true} className="relative flex items-center justify-center group animate-in slide-in-from-bottom-4 fade-in zoom-in-90 duration-200 fill-mode-both" onClick={() => setNavigatingAction('person')}>
                <span className="absolute right-full mr-4 top-1/2 -translate-y-1/2 whitespace-nowrap bg-foreground dark:bg-gray-800 text-white text-sm font-bold px-3 py-1.5 rounded-lg shadow-sm border border-white dark:border-gray-700 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity block before:content-[''] before:absolute before:top-1/2 before:-translate-y-1/2 before:left-full before:border-y-[6px] before:border-y-transparent before:border-l-[6px] before:border-l-white dark:before:border-l-gray-700 before:border-r-0 after:content-[''] after:absolute after:top-1/2 after:-translate-y-1/2 after:left-[calc(100%-1px)] after:border-y-[5px] after:border-y-transparent after:border-l-[5px] after:border-l-foreground dark:after:border-l-gray-800 after:border-r-0">{t('人物を追加')}</span>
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

      <YearMonthPickerModal
        isOpen={isYearMonthPickerOpen}
        onClose={() => setIsYearMonthPickerOpen(false)}
        initialYearMonth={selectedYearMonth}
        onSelect={setSelectedYearMonth}
      />

      {selectedMemory && (
        <MemoryModal
          memory={selectedMemory}
          onClose={handleCloseMemoryModal}
          people={people}
          onDelete={handleDeleteMemory}
        />
      )}
      <TutorialModal 
        isOpen={isTutorialModalOpen} 
        onClose={() => setIsTutorialModalOpen(false)} 
      />
    </PageContainer>
    <DragOverlay dropAnimation={{ sideEffects: defaultDropAnimationSideEffects({ styles: { active: { opacity: '0.4' } } }) }}>
      {activeId ? (
        viewMode === 'list' 
          ? <MemoryListCardOverlay memory={sortedMemories.find(m => m.id === activeId)!} t={t} />
          : <MemoryGridCardOverlay memory={sortedMemories.find(m => m.id === activeId)!} t={t} />
      ) : null}
    </DragOverlay>
    </DndContext>
  );
}

