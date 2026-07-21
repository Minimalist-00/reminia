"use client";

import React, { useState, useEffect, Suspense, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/Card';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { PageContainer } from '@/components/PageContainer';

import { getFlagEmoji, getCountryNameEn } from '@/utils/country';
import { usePeople } from '@/hooks/usePeople';
import { useDisplaySettings } from '@/hooks/useDisplaySettings';
import { mutate } from 'swr';
import { supabase } from '@/utils/supabase/client';
import { compressAndUploadImage } from '@/utils/imageUpload';
import { toast } from 'sonner';
import { useLanguage } from '@/contexts/LanguageContext';
import { FeedbackModal } from '@/components/FeedbackModal';
import { ImageCropperModal } from '@/components/ImageCropperModal';
import { BetaWelcomeModal } from '@/components/BetaWelcomeModal';
import { TutorialModal } from '@/components/TutorialModal';
import { useAutoModal } from '@/hooks/useAutoModal';
import { useProfile } from '@/hooks/useProfile';

import { Database } from '@/types/database.types';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

type Person = Database['public']['Tables']['people']['Row'];

function SortablePersonCard({ 
  person, 
  displayableName, 
  navigatingPersonId, 
  uploadingPersonId, 
  hideIntimacy, 
  t, 
  onAvatarClick, 
  onCardClick 
}: any) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: person.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : 1,
    opacity: isDragging ? 0.8 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="relative group h-full">
      <div
        className="block h-full"
        onClick={onCardClick}
      >
        <Card className={`flex items-center gap-3 cursor-pointer pr-10 h-full ${navigatingPersonId === person.id ? 'is-navigating' : ''} ${isDragging ? 'shadow-lg border-primary/50' : ''}`}>
          <div 
            className={`w-10 h-10 bg-primary/20 rounded-full flex items-center justify-center flex-shrink-0 text-base overflow-hidden shadow-sm relative group/avatar ${uploadingPersonId === person.id ? 'opacity-50 pointer-events-none' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              onAvatarClick(e, person.id);
            }}
          >
            {uploadingPersonId === person.id && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/20 z-20">
                <Icon name="progress_activity" size={20} className="animate-spin text-white" />
              </div>
            )}
            {person.avatar_url ? (
              <img src={person.avatar_url} alt={displayableName} className="w-full h-full object-cover group-hover/avatar:opacity-50 transition-opacity" loading="lazy" decoding="async" />
            ) : (
              <Icon name="mood" size={24} className="opacity-70 group-hover/avatar:opacity-40 transition-opacity" />
            )}
            <div className="absolute inset-0 bg-black/40 hidden group-hover/avatar:flex items-center justify-center rounded-full transition-opacity z-10">
              <Icon name="edit" size={18} className="text-white opacity-90" />
            </div>
          </div>
          <div className="flex-1 min-w-0 py-2">
            <div className="flex items-baseline gap-1.5">
              {person.country_code && <span className="text-sm" title={person.country_code}>{getFlagEmoji(person.country_code)}</span>}
              <h2 className="text-base font-bold truncate">{displayableName}</h2>
            </div>
            <div className="flex flex-wrap gap-1 mt-1">
              {person.tags?.map((tag: string) => (
                <span 
                  key={tag} 
                  className="tag-badge text-[10px] px-1.5 py-0.5"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>
          <div className="flex flex-col items-end gap-1.5 justify-center h-full py-0.5 mr-8">
            {!hideIntimacy && (
              <div className="flex gap-0.5 text-yellow-400">
                {person.closeness === 'special' && (
                  <div className="flex items-center gap-0.5 bg-pink-100 text-pink-600 px-1.5 py-0.5 rounded-full text-[9px] font-bold border border-pink-200 shadow-sm">
                    <Icon name="favorite" size={12} />
                    {t('特別')}
                  </div>
                )}
                {person.closeness === 'level_3' && <><Icon name="star" size={14} /><Icon name="star" size={14} /><Icon name="star" size={14} /></>}
                {person.closeness === 'level_2' && <><Icon name="star" size={14} /><Icon name="star" size={14} /></>}
                {person.closeness === 'level_1' && <Icon name="star" size={14} />}
              </div>
            )}
          </div>
        </Card>
      </div>

      <div 
        {...attributes} 
        {...listeners} 
        className="absolute right-0 top-0 bottom-0 w-10 flex items-center justify-center cursor-grab active:cursor-grabbing text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 opacity-60 hover:opacity-100 transition-opacity touch-none z-10"
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
        }}
      >
        <Icon name="drag_indicator" size={20} />
      </div>
    </div>
  );
}

export function HomeClient({ initialPeople }: { initialPeople: Person[] }) {
  const { profile } = useProfile();
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );
  
  const dndId = React.useId();

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    
    if (over && (active.id as string) !== over.id) {
      // Find current indices in sortedPeople
      const oldIndex = sortedPeople.findIndex((p) => p.id === (active.id as string));
      const newIndex = sortedPeople.findIndex((p) => p.id === (over.id as string));
      
      if (oldIndex !== -1 && newIndex !== -1) {
        // We only support custom ordering in 'custom' sort mode. 
        // If they drag in another mode, we could just ignore or force switch to custom.
        // Let's assume we allow it and force switch to custom later if needed, 
        // but for now, we just update custom_order.
        
        const newArray = arrayMove(sortedPeople, oldIndex, newIndex);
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

        const tentativelyUpdatedArray = newArray.map(p => 
          p.id === active.id ? { ...p, custom_order: newCustomOrder } : p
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
          custom_order: finalArray.find(p => p.id === active.id)!.custom_order 
        });

        // Optimistically update local SWR state
        mutate('people', (current: any) => {
          const baseArray = Array.isArray(current) ? current : initialPeople;
          if (!Array.isArray(baseArray)) return baseArray;
          return baseArray.map(p => {
             const finalP = finalArray.find(f => f.id === p.id);
             if (finalP) return { ...p, custom_order: finalP.custom_order };
             return p;
          });
        }, { revalidate: false });
        
        // Ensure we are in custom sort mode
        if (sortBy !== 'custom') {
          setSortBy('custom');
        }

        // Send to backend
        const results = await Promise.all(updatesToBackend.map(update => 
          supabase.from('people').update({ custom_order: update.custom_order }).eq('id', update.id)
        ));
        
        const hasError = results.some(r => r.error);
        if (hasError) {
          console.error("Sort update error:", results.find(r => r.error)?.error);
          toast.error(t('エラー'), { description: t('並び替えの保存に失敗しました') });
          mutate('people'); // Revert
        }
      }
    }
  };

  const [searchQuery, setSearchQuery] = useState('');
  const [filterCountry, setFilterCountry] = useState<string[]>([]);
  const [filterCloseness, setFilterCloseness] = useState<string[]>([]);
  const [filterTag, setFilterTag] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<string>('custom');
  const [showAllCountries, setShowAllCountries] = useState(false);
  const [showAllTags, setShowAllTags] = useState(false);
  const [backFromTag, setBackFromTag] = useState<string | null>(null);
  const { t } = useLanguage();
  const router = useRouter();
  
  const [isRestored, setIsRestored] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isSpeedDialOpen, setIsSpeedDialOpen] = useState(false);
  const [navigatingAction, setNavigatingAction] = useState<'memory' | 'person' | null>(null);
  const [isExportingPeople, setIsExportingPeople] = useState(false);
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [isManualTutorialModalOpen, setIsManualTutorialModalOpen] = useState(false);

  // Auto modals
  const betaWelcome = useAutoModal('reminia_beta_welcome');
  const tutorial = useAutoModal('reminia_tutorial');
  
  // Tutorial is open if auto sequence reached it, or if manually opened
  const isAutoTutorialOpen = betaWelcome.isCompleted && tutorial.isOpen;
  const isTutorialModalOpen = isAutoTutorialOpen || isManualTutorialModalOpen;

  const handleTutorialClose = () => {
    if (isAutoTutorialOpen) {
      tutorial.handleClose();
    }
    setIsManualTutorialModalOpen(false);
  };

  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const targetPersonIdRef = React.useRef<string | null>(null);
  const [uploadingPersonId, setUploadingPersonId] = useState<string | null>(null);
  const [isCropperOpen, setIsCropperOpen] = useState(false);
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  const [navigatingPersonId, setNavigatingPersonId] = useState<string | null>(null);
  
  const { people, isLoading: loading } = usePeople(initialPeople);
  const { hideIntimacy, setHideIntimacy } = useDisplaySettings();

  // マウント時にセッションストレージから復元
  useEffect(() => {
    const savedSearchQuery = sessionStorage.getItem('reminia_searchQuery');
    const savedFilterCountry = sessionStorage.getItem('reminia_filterCountry');
    const savedFilterCloseness = sessionStorage.getItem('reminia_filterCloseness');
    const savedFilterTag = sessionStorage.getItem('reminia_filterTag');
    const savedSortBy = sessionStorage.getItem('reminia_sortBy');
    const savedBackFromTag = sessionStorage.getItem('reminia_backFromTag');

    if (savedSearchQuery) setSearchQuery(savedSearchQuery);
    if (savedFilterCountry) {
      try {
        const parsed = JSON.parse(savedFilterCountry);
        setFilterCountry(Array.isArray(parsed) ? parsed : (savedFilterCountry ? [savedFilterCountry] : []));
      } catch (e) {
        setFilterCountry(savedFilterCountry ? [savedFilterCountry] : []);
      }
    }
    if (savedFilterCloseness) {
      try {
        const parsed = JSON.parse(savedFilterCloseness);
        setFilterCloseness(Array.isArray(parsed) ? parsed : (savedFilterCloseness ? [savedFilterCloseness] : []));
      } catch (e) {
        setFilterCloseness(savedFilterCloseness ? [savedFilterCloseness] : []);
      }
    }
    if (savedFilterTag) {
      try {
        const parsed = JSON.parse(savedFilterTag);
        setFilterTag(Array.isArray(parsed) ? parsed : (savedFilterTag ? [savedFilterTag] : []));
      } catch (e) {
        setFilterTag(savedFilterTag ? [savedFilterTag] : []);
      }
    }
    if (savedSortBy) setSortBy(savedSortBy);
    if (savedBackFromTag) setBackFromTag(savedBackFromTag);
    
    setIsRestored(true);
  }, []);

  // 状態が変わるたびにセッションストレージに保存
  useEffect(() => {
    if (!isRestored) return; // 復元前は保存しない（初期値で上書きしてしまうため）
    sessionStorage.setItem('reminia_searchQuery', searchQuery);
    sessionStorage.setItem('reminia_filterCountry', JSON.stringify(filterCountry));
    sessionStorage.setItem('reminia_filterCloseness', JSON.stringify(filterCloseness));
    sessionStorage.setItem('reminia_filterTag', JSON.stringify(filterTag));
    sessionStorage.setItem('reminia_sortBy', sortBy);
  }, [searchQuery, filterCountry, filterCloseness, filterTag, sortBy, isRestored]);

  // 人のリストがロードされたらスクロール位置を復元
  useEffect(() => {
    if (!loading && isRestored) {
      const savedScrollPos = sessionStorage.getItem('reminia_scrollPos');
      if (savedScrollPos) {
        requestAnimationFrame(() => {
          window.scrollTo(0, parseInt(savedScrollPos, 10));
          sessionStorage.removeItem('reminia_scrollPos'); // 一度復元したら削除
        });
      }
    }
  }, [loading, isRestored]);

  const checkMatchesName = (person: any) => {
    const displayableName = person.name || 'Unknown';
    return displayableName.toLowerCase().includes(searchQuery.toLowerCase());
  };

  const checkMatchesCountry = (person: any) => {
    return filterCountry.length > 0 ? (person.country_code ? filterCountry.includes(person.country_code) : false) : true;
  };

  const checkMatchesCloseness = (person: any) => {
    if (filterCloseness.length === 0) return true;
    const pCloseness = person.closeness || 'none';
    return filterCloseness.includes(pCloseness);
  };

  const checkMatchesTag = (person: any) => {
    return filterTag.length > 0 ? (person.tags ? filterTag.some((t: string) => person.tags!.includes(t)) : false) : true;
  };

  // unique countries for the filter dropdown
  const uniqueCountries = Array.from(new Set(people.map(p => p.country_code).filter(Boolean))) as string[];
  
  // unique tags for the filter dropdown
  const uniqueTags = Array.from(new Set(people.flatMap(p => p.tags || []).filter(Boolean)));
  
  const closenessOptions = ['none', 'level_1', 'level_2', 'level_3', 'special'];

  const totalPeopleCount = people.length;
  
  const sortLabels: Record<string, string> = {
    'custom': t('カスタム'),
    'created_at_desc': t('追加順 (新)'),
    'created_at_asc': t('追加順 (古)'),
    'met_at_desc': t('出会った順 (新)'),
    'met_at_asc': t('出会った順 (古)'),
    'closeness_desc': t('親密度 (高)'),
    'closeness_asc': t('親密度 (低)'),
  };

  const closenessLabels: Record<string, string> = {
    'none': t('無'),
    'level_1': '1',
    'level_2': '2',
    'level_3': '3',
    'special': t('特別')
  };

  const activeFilters = [];
  if (sortBy !== 'custom') {
    activeFilters.push({
      id: 'sort',
      label: `${t('並び替え')}: ${sortLabels[sortBy]}`,
      onClear: () => setSortBy('custom')
    });
  }
  if (filterCountry.length > 0) {
    activeFilters.push({
      id: 'country',
      label: `${t('国')}: ${filterCountry.map(c => getFlagEmoji(c)).join(' ')}`,
      onClear: () => setFilterCountry([])
    });
  }
  if (filterCloseness.length > 0) {
    activeFilters.push({
      id: 'closeness',
      label: `${t('親密度')}: ${filterCloseness.map(c => closenessLabels[c]).join(' ')}`,
      onClear: () => setFilterCloseness([])
    });
  }
  if (filterTag.length > 0) {
    activeFilters.push({
      id: 'tag',
      label: `${t('タグ')}: ${filterTag.map(t => '#' + t).join(' ')}`,
      onClear: () => setFilterTag([])
    });
  }

  const filteredPeople = useMemo(() => people.filter(person => 
    checkMatchesName(person) && 
    checkMatchesCountry(person) && 
    checkMatchesCloseness(person) && 
    checkMatchesTag(person)
  ), [people, searchQuery, filterCountry, filterCloseness, filterTag]);

  const sortedPeople = useMemo(() => {
    return [...filteredPeople].sort((a, b) => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const aName = (a.name || 'Unknown').toLowerCase();
      const bName = (b.name || 'Unknown').toLowerCase();
      const aExactMatch = aName === q;
      const bExactMatch = bName === q;
      
      if (aExactMatch && !bExactMatch) return -1;
      if (!aExactMatch && bExactMatch) return 1;
    }

    const fallback = (a.id || '').localeCompare(b.id || '');
    switch (sortBy) {
      case 'custom': {
        const orderA = a.custom_order ?? (new Date(a.created_at || 0).getTime());
        const orderB = b.custom_order ?? (new Date(b.created_at || 0).getTime());
        const diff = orderB - orderA; // Descending order (largest first)
        return diff !== 0 ? diff : fallback;
      }
      case 'created_at_desc': {
        const diff = new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
        return diff !== 0 ? diff : fallback;
      }
      case 'created_at_asc': {
        const diff = new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime();
        return diff !== 0 ? diff : fallback;
      }
      case 'met_at_desc': {
        const timeB = new Date(b.met_at || 0).getTime();
        const timeA = new Date(a.met_at || 0).getTime();
        const diff = (isNaN(timeB) ? 0 : timeB) - (isNaN(timeA) ? 0 : timeA);
        return diff !== 0 ? diff : fallback;
      }
      case 'met_at_asc': {
        const timeA = new Date(a.met_at || 0).getTime();
        const timeB = new Date(b.met_at || 0).getTime();
        const diff = (isNaN(timeA) ? 0 : timeA) - (isNaN(timeB) ? 0 : timeB);
        return diff !== 0 ? diff : fallback;
      }
      case 'closeness_desc': {
        const closenessRank: Record<string, number> = { 'none': 0, 'level_1': 1, 'level_2': 2, 'level_3': 3, 'special': 4 };
        const rankA = closenessRank[a.closeness || 'none'] || 0;
        const rankB = closenessRank[b.closeness || 'none'] || 0;
        if (rankA !== rankB) return rankB - rankA;
        const timeDiff = new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
        return timeDiff !== 0 ? timeDiff : fallback;
      }
      case 'closeness_asc': {
        const closenessRank: Record<string, number> = { 'none': 0, 'level_1': 1, 'level_2': 2, 'level_3': 3, 'special': 4 };
        const rankA = closenessRank[a.closeness || 'none'] || 0;
        const rankB = closenessRank[b.closeness || 'none'] || 0;
        if (rankA !== rankB) return rankA - rankB;
        const timeDiff = new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
        return timeDiff !== 0 ? timeDiff : fallback;
      }
      default:
        return fallback;
    }
    });
  }, [filteredPeople, searchQuery, sortBy]);

  const handleAvatarClick = (e: React.MouseEvent, personId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (uploadingPersonId) return; // ignore if already uploading
    targetPersonIdRef.current = personId;
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const personId = targetPersonIdRef.current;

    if (!file || !personId) {
      targetPersonIdRef.current = null;
      return;
    }
    
    const imageUrl = URL.createObjectURL(file);
    setCropImageSrc(imageUrl);
    setIsCropperOpen(true);
    
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleCropComplete = async (croppedFile: File) => {
    setIsCropperOpen(false);
    const personId = targetPersonIdRef.current;
    if (!personId) return;
    
    setUploadingPersonId(personId);
    
    // アップロード＆圧縮
    const publicUrl = await compressAndUploadImage(croppedFile, { imageType: 'person' });
    if (!publicUrl) {
      toast.error(t('エラー'), { description: t('画像のアップロードに失敗しました') });
      setUploadingPersonId(null);
      targetPersonIdRef.current = null;
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const { error, data: updatedPerson } = await supabase
      .from('people')
      .update({ avatar_url: publicUrl })
      .eq('id', personId)
      .select()
      .single();
      
    if (error) {
      console.error('Error updating image:', error);
      toast.error(t('エラー'), { description: t('画像の更新に失敗しました') });
    } else {
      mutate(`person-${personId}`, updatedPerson);
      mutate('people', (currentPeople: any) => {
        if (!Array.isArray(currentPeople)) return currentPeople;
        return currentPeople.map((p: any) => p.id === personId ? updatedPerson : p);
      });
    }
    
    setUploadingPersonId(null);
    targetPersonIdRef.current = null;
    
    if (cropImageSrc) {
      URL.revokeObjectURL(cropImageSrc);
      setCropImageSrc(null);
    }
  };

  const handleCropClose = () => {
    setIsCropperOpen(false);
    setUploadingPersonId(null);
    targetPersonIdRef.current = null;
    if (cropImageSrc) {
      URL.revokeObjectURL(cropImageSrc);
      setCropImageSrc(null);
    }
  };

  const clearBackFromTag = () => {
    setBackFromTag(null);
    sessionStorage.removeItem('reminia_backFromTag');
  };

  return (
    <PageContainer
      isWide={true}
      onTitleClick={!backFromTag ? () => {
        setSearchQuery('');
        setSortBy('custom');
        setFilterCountry([]);
        setFilterCloseness([]);
        setFilterTag([]);
        clearBackFromTag();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } : undefined}
      headerLeftElement={
        backFromTag ? (
          <button
            className="btn-icon flex items-center justify-center w-10 h-10 -ml-2"
            onClick={() => {
              clearBackFromTag();
              router.push(backFromTag);
            }}
            aria-label={t('戻る')}
          >
            <Icon name="arrow_back" />
          </button>
        ) : (
          <Link 
            href="/" 
            className="flex items-center gap-2.5 -ml-2 hover:opacity-80 transition-opacity"
            onClick={(e) => {
              // onTitleClick handles the reset and scroll to top on the home page
              e.preventDefault();
            }}
          >
            <img src="/icon.png" alt="Reminia Logo" className="w-8 h-8 rounded-lg shadow-sm" />
            <span className="text-xl font-bold tracking-tight">Reminia</span>
          </Link>
        )
      }
      headerRightElement={
        <div className="flex items-center gap-1">
          {/* PC版のみ表示するナビゲーション */}
          <div className="hidden md:flex items-center gap-1">
            <Link href="/" prefetch={true} className="btn-icon btn-icon-active w-10 h-10" aria-label={t('人一覧')}>
              <Icon name="groups" size={24} />
            </Link>
            <Link href="/memories" prefetch={true} className="btn-icon text-foreground opacity-60 hover:opacity-100 transition-opacity w-10 h-10" aria-label={t('アルバム')}>
              <Icon name="photo_album" size={24} />
            </Link>
          </div>

          <button 
            className="btn-icon text-foreground opacity-60 hover:opacity-100 transition-opacity"
            onClick={() => setIsManualTutorialModalOpen(true)}
            aria-label={t('ヘルプ')}
          >
            <Icon name="lightbulb" size={24} />
          </button>
          <button 
            className="btn-icon text-foreground opacity-60 hover:opacity-100 transition-opacity w-10 h-10"
            onClick={() => setIsFeedbackModalOpen(true)}
            aria-label={t('フィードバックを送信')}
          >
            <Icon name="mail" size={24} />
          </button>

          {/* PC版のみ表示する設定アイコン */}
          <div className="hidden md:flex items-center">
            <Link href="/settings" prefetch={true} className="btn-icon text-foreground opacity-60 hover:opacity-100 transition-opacity -mr-2 w-10 h-10" aria-label={t('設定')}>
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="You" className="w-6 h-6 rounded-full object-cover" />
              ) : (
                <Icon name="settings" size={24} />
              )}
            </Link>
          </div>
        </div>
      }
    >
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        accept="image/jpeg, image/png, image/webp, image/gif, image/heic"
        className="hidden" 
      />

      {/* 検索バーとフィルター */}
      <div className="relative md:sticky md:top-[84px] z-10 flex flex-col gap-3">
        <div className="flex items-center h-11 pl-4 pr-3 bg-[var(--filter-bg)] border border-black/10 dark:border-white/10 rounded-full shadow-[0_2px_8px_rgba(74,107,101,0.08)] focus-within:border-[var(--primary)] focus-within:ring-2 focus-within:ring-[var(--focus-ring-color)] transition-all duration-200">
          <Icon name="search" size={20} className="text-gray-400 mr-2 flex-shrink-0" />
          <input 
            type="text"
            placeholder={t('名前で絞り込み...')} 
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
              <span className="text-sm font-bold opacity-80">{t('詳細フィルター')} ({filteredPeople.length} / {totalPeopleCount})</span>
              {activeFilters.length > 0 && (
                <button 
                  onClick={() => {
                    setSortBy('custom');
                    setFilterCountry([]);
                    setFilterCloseness([]);
                    setFilterTag([]);
                  }}
                  className="text-xs font-bold text-primary hover:opacity-80 transition-opacity"
                >
                  {t('リセット')}
                </button>
              )}
            </div>
            
            {/* 並び替えセクション */}
            <div className="flex flex-col gap-2 pb-3 border-b border-black/5 dark:border-white/10">
              <span className="text-xs font-bold opacity-60 flex items-center gap-1">
                <Icon name="sort" size={14} /> {t('並び替え')}
              </span>
              <select 
                className="filter-select text-sm px-3 py-2 w-full !bg-white/50 dark:!bg-black/20"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="custom">{t('カスタム')}</option>
                <option value="created_at_desc">{t('追加順 (新)')}</option>
                <option value="created_at_asc">{t('追加順 (古)')}</option>
                <option value="met_at_desc">{t('出会った順 (新)')}</option>
                <option value="met_at_asc">{t('出会った順 (古)')}</option>
                <option value="closeness_desc">{t('親密度 (高)')}</option>
                <option value="closeness_asc">{t('親密度 (低)')}</option>
              </select>
            </div>

            {/* 絞り込みセクション */}
            <div className="flex flex-col gap-2 pt-1">
              <span className="text-xs font-bold opacity-60 flex items-center gap-1">
                <Icon name="filter_list" size={14} /> {t('絞り込み')}
              </span>
              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-bold opacity-60">{t('国')}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {(showAllCountries ? uniqueCountries : uniqueCountries.slice(0, 6)).map(code => {
                      const isSelected = filterCountry.includes(code);
                      return (
                        <button
                          key={code}
                          onClick={() => {
                            if (isSelected) {
                              setFilterCountry(filterCountry.filter(c => c !== code));
                            } else {
                              setFilterCountry([...filterCountry, code]);
                            }
                          }}
                          className={`px-3 py-1.5 rounded-full text-xs font-bold border flex items-center gap-1 transition-colors cursor-pointer ${
                            isSelected 
                              ? 'bg-[var(--primary)] border-[var(--primary)] text-white shadow-sm' 
                              : 'bg-transparent border-black/20 dark:border-white/20 text-foreground/60 hover:border-black/40 dark:hover:border-white/40 hover:text-foreground'
                          }`}
                        >
                          {getFlagEmoji(code)} {getCountryNameEn(code)}
                        </button>
                      );
                    })}
                    {uniqueCountries.length > 6 && (
                      <button
                        onClick={() => setShowAllCountries(!showAllCountries)}
                        className="px-3 py-1.5 rounded-full text-xs font-bold border border-transparent text-primary hover:bg-primary/10 transition-colors"
                      >
                        {showAllCountries ? t('閉じる') : t('もっと見る')}
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-bold opacity-60">{t('親密度')}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {closenessOptions.map(opt => {
                      const isSelected = filterCloseness.includes(opt);
                      return (
                        <button
                          key={opt}
                          onClick={() => {
                            if (isSelected) {
                              setFilterCloseness(filterCloseness.filter(c => c !== opt));
                            } else {
                              setFilterCloseness([...filterCloseness, opt]);
                            }
                          }}
                          className={`px-3 py-1.5 rounded-full text-xs font-bold border flex items-center gap-1 transition-colors cursor-pointer ${
                            isSelected 
                              ? 'bg-[var(--primary)] border-[var(--primary)] text-white shadow-sm' 
                              : 'bg-transparent border-black/20 dark:border-white/20 text-foreground/60 hover:border-black/40 dark:hover:border-white/40 hover:text-foreground'
                          }`}
                        >
                          {closenessLabels[opt]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-bold opacity-60">{t('タグ')}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {(showAllTags ? uniqueTags : uniqueTags.slice(0, 6)).map(tag => {
                      const isSelected = filterTag.includes(tag);
                      return (
                        <button
                          key={tag}
                          onClick={() => {
                            if (isSelected) {
                              setFilterTag(filterTag.filter(t => t !== tag));
                            } else {
                              setFilterTag([...filterTag, tag]);
                            }
                          }}
                          className={`px-3 py-1.5 rounded-full text-xs font-bold border flex items-center gap-1 transition-colors cursor-pointer ${
                            isSelected 
                              ? 'bg-[var(--primary)] border-[var(--primary)] text-white shadow-sm' 
                              : 'bg-transparent border-black/20 dark:border-white/20 text-foreground/60 hover:border-black/40 dark:hover:border-white/40 hover:text-foreground'
                          }`}
                        >
                          #{tag}
                        </button>
                      );
                    })}
                    {uniqueTags.length > 6 && (
                      <button
                        onClick={() => setShowAllTags(!showAllTags)}
                        className="px-3 py-1.5 rounded-full text-xs font-bold border border-transparent text-primary hover:bg-primary/10 transition-colors"
                      >
                        {showAllTags ? t('閉じる') : t('もっと見る')}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* 表示設定セクション */}
              <div className="pt-3 mt-1 border-t border-black/5 dark:border-white/10 flex items-center justify-between">
                <span className="text-xs font-bold opacity-80 flex items-center gap-1">
                  <Icon name="visibility_off" size={14} /> {t('親密度の非表示')}
                </span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    className="sr-only peer" 
                    checked={hideIntimacy}
                    onChange={(e) => setHideIntimacy(e.target.checked)}
                  />
                  <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-gray-600 peer-checked:bg-[#4A6B65] dark:peer-checked:bg-[#a0d4c8]"></div>
                </label>
              </div>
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

      {/* つながり一覧 */}
      {loading ? (
        <div className="text-center py-10 opacity-50">{t('読み込み中...')}</div>
      ) : sortedPeople.length === 0 ? (
        <div className="text-center py-10 opacity-50">
          {searchQuery ? t('見つかりませんでした') : t('まだ誰も登録されていません')}
        </div>
      ) : (
        <DndContext
          id={dndId}
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={sortedPeople.map(p => p.id)} strategy={rectSortingStrategy}>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {sortedPeople.map((person) => (
                <SortablePersonCard
                  key={person.id}
                  person={person}
                  displayableName={person.name || 'Unknown'}
                  navigatingPersonId={navigatingPersonId}
                  uploadingPersonId={uploadingPersonId}
                  hideIntimacy={hideIntimacy}
                  t={t}
                  onAvatarClick={handleAvatarClick}
                  onCardClick={() => {
                    sessionStorage.setItem('reminia_scrollPos', window.scrollY.toString());
                    setNavigatingPersonId(person.id);
                    router.push(`/person/${person.id}`);
                  }}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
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
              <Link href="/memory/add" prefetch={true} className="relative flex items-center justify-center group animate-in slide-in-from-bottom-8 fade-in zoom-in-90 duration-300 fill-mode-both" onClick={() => setNavigatingAction('memory')}>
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

      <ImageCropperModal
        isOpen={isCropperOpen}
        imageSrc={cropImageSrc}
        onClose={handleCropClose}
        onCropCompleteAction={handleCropComplete}
      />

      <FeedbackModal
        isOpen={isFeedbackModalOpen}
        onClose={() => setIsFeedbackModalOpen(false)}
      />
      <BetaWelcomeModal 
        isOpen={betaWelcome.isOpen}
        onClose={betaWelcome.handleClose}
        doNotShowAgain={betaWelcome.doNotShowAgain}
        onDoNotShowAgainChange={betaWelcome.setDoNotShowAgain}
      />
      <TutorialModal 
        isOpen={isTutorialModalOpen} 
        onClose={handleTutorialClose} 
        isAutoOpened={isAutoTutorialOpen}
        doNotShowAgain={tutorial.doNotShowAgain}
        onDoNotShowAgainChange={tutorial.setDoNotShowAgain}
      />
    </PageContainer>
  );
}
