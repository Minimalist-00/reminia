"use client";

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { usePerson, useMemories } from '@/hooks/usePerson';
import { usePeople } from '@/hooks/usePeople';
import { useDisplaySettings } from '@/hooks/useDisplaySettings';
import { Database } from '@/types/database.types';
import { getAgeDifferenceString, getAgeDisplayString } from '@/utils/age';
import { getFlagEmoji } from '@/utils/country';
import { mutate } from 'swr';
import { supabase } from '@/utils/supabase/client';
import { toast } from 'sonner';
import { compressAndUploadImage } from '@/utils/imageUpload';
import { useLanguage } from '@/contexts/LanguageContext';
import { TutorialModal } from '@/components/TutorialModal';
import { PageContainer } from '@/components/PageContainer';
import { MemoryModal } from '@/components/MemoryModal';
import { ImageCropperModal } from '@/components/ImageCropperModal';
import { LinkifiedText } from '@/components/LinkifiedText';

type Person = Database['public']['Tables']['people']['Row'];
type Memory = Database['public']['Tables']['memories']['Row'];

function UpdateAlert({ id }: { id: string }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { t } = useLanguage();
  const hasShownToast = useRef(false);
  
  useEffect(() => {
    if (searchParams.get('updated') === 'true' && !hasShownToast.current) {
      toast.success(t('プロフィールを更新しました'));
      hasShownToast.current = true;
      router.replace(`/person/${id}`);
    }
  }, [searchParams, id, router, t]);
  
  return null;
}

function PersonDetailContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = typeof params.id === 'string' ? params.id : '';
  const fromId = searchParams.get('from');
  const memoryIdQuery = searchParams.get('memoryId');
  const backHref = fromId ? `/person/${fromId}` : '/';
  const { t, language } = useLanguage();
  
  const { person, isLoading: loadingPerson, isError: personError } = usePerson(id);
  const { memories, isLoading: loadingMemories, mutate: mutateMemories } = useMemories(id);
  const { people } = usePeople();
  const { hideIntimacy } = useDisplaySettings();
  const [selectedMemory, setSelectedMemory] = useState<Memory | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [userBirthDateStr, setUserBirthDateStr] = useState<string | null>(null);
  const lastOpenedMemoryId = useRef<string | null>(null);

  const [isRestoringModal, setIsRestoringModal] = useState(() => {
    if (typeof window !== 'undefined') {
      return !!sessionStorage.getItem('reminia_reopenMemoryId');
    }
    return false;
  });

  const [isEditingName, setIsEditingName] = useState(false);
  const [editNameValue, setEditNameValue] = useState("");
  const [isEditingMemo, setIsEditingMemo] = useState(false);
  const [editMemoValue, setEditMemoValue] = useState("");

  const [isTagsExpanded, setIsTagsExpanded] = useState(false);
  const [isMemoriesExpanded, setIsMemoriesExpanded] = useState(false);
  const [isTutorialModalOpen, setIsTutorialModalOpen] = useState(false);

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
          setTimeout(() => window.scrollTo(0, y), 300);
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
      const newUrl = params.toString() ? `/person/${id}?${params.toString()}` : `/person/${id}`;
      router.replace(newUrl, { scroll: false });
    }
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isCropperOpen, setIsCropperOpen] = useState(false);
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);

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

  useEffect(() => {
    if (personError) {
      console.error('Error fetching person:', personError);
      router.push('/');
    }
  }, [personError, router]);

  useEffect(() => {
    const fetchUserBirthDate = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { data } = await supabase
          .from('profiles')
          .select('birth_date')
          .eq('id', session.user.id)
          .maybeSingle();
        if (data?.birth_date) setUserBirthDateStr(data.birth_date);
      }
    };
    fetchUserBirthDate();
  }, []);

  const handleAvatarClick = () => {
    if (person && fileInputRef.current && !isUploadingImage) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const imageUrl = URL.createObjectURL(file);
    setCropImageSrc(imageUrl);
    setIsCropperOpen(true);
    
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleCropComplete = async (croppedFile: File) => {
    setIsCropperOpen(false);
    setIsUploadingImage(true);
    
    const publicUrl = await compressAndUploadImage(croppedFile, { imageType: 'person' });
    if (!publicUrl) {
      toast.error(t('エラー'), { description: t('画像のアップロードに失敗しました') });
      setIsUploadingImage(false);
      return;
    }

    const { error, data: updatedPerson } = await supabase
      .from('people')
      .update({ avatar_url: publicUrl })
      .eq('id', id)
      .select()
      .single();
      
    if (error) {
      console.error('Error updating image:', error);
      toast.error(t('エラー'), { description: t('画像の更新に失敗しました') });
      setIsUploadingImage(false);
      return;
    }
    
    mutate(`person-${id}`, updatedPerson);
    mutate('people', (currentPeople: any) => {
      if (!Array.isArray(currentPeople)) return currentPeople;
      return currentPeople.map((p: any) => p.id === id ? updatedPerson : p);
    });

    setIsUploadingImage(false);
    
    if (cropImageSrc) {
      URL.revokeObjectURL(cropImageSrc);
      setCropImageSrc(null);
    }
  };

  const handleCropClose = () => {
    setIsCropperOpen(false);
    if (cropImageSrc) {
      URL.revokeObjectURL(cropImageSrc);
      setCropImageSrc(null);
    }
  };

  const handleNameSave = async () => {
    setIsEditingName(false);
    if (!person || editNameValue.trim() === (person.name || '')) return;
    
    const newName = editNameValue.trim() || undefined;
    
    const { data: updatedPerson, error } = await supabase
      .from('people')
      .update({ name: newName })
      .eq('id', id)
      .select()
      .single();
      
    if (error) {
      console.error('Error updating name:', error);
      toast.error(t('エラー'), { description: t('名前の更新に失敗しました') });
      return;
    }
    
    mutate(`person-${id}`, updatedPerson);
    mutate('people', (currentPeople: any) => {
      if (!Array.isArray(currentPeople)) return currentPeople;
      return currentPeople.map((p: any) => p.id === id ? updatedPerson : p);
    });
  };

  const handleNameKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleNameSave();
    } else if (e.key === 'Escape') {
      setIsEditingName(false);
    }
  };

  const handleMemoSave = async () => {
    setIsEditingMemo(false);
    if (!person || editMemoValue.trim() === (person.memo || '')) return;
    
    const newMemo = editMemoValue.trim() || null;
    
    const { data: updatedPerson, error } = await supabase
      .from('people')
      .update({ memo: newMemo })
      .eq('id', id)
      .select()
      .single();
      
    if (error) {
      console.error('Error updating memo:', error);
      toast.error(t('エラー'), { description: t('メモの更新に失敗しました') });
      return;
    }
    
    mutate(`person-${id}`, updatedPerson);
  };

  const handleMemoKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setIsEditingMemo(false);
    }
  };

  const handleToggleFavorite = async (memory: Memory, e: React.MouseEvent) => {
    e.stopPropagation();
    const newIsFavorite = !memory.is_favorite;
    
    // Optimistic update
    mutateMemories((currentMemories: any) => {
      if (!Array.isArray(currentMemories)) return currentMemories;
      return currentMemories.map((m: any) => m.id === memory.id ? { ...m, is_favorite: newIsFavorite } : m);
    }, { revalidate: false });

    // Also update all-memories just in case
    mutate('all-memories', (currentMemories: any) => {
      if (!Array.isArray(currentMemories)) return currentMemories; // It's okay to do nothing if undefined
      return currentMemories.map((m: any) => m.id === memory.id ? { ...m, is_favorite: newIsFavorite } : m);
    }, { revalidate: false });
    
    const { error } = await supabase
      .from('memories')
      .update({ is_favorite: newIsFavorite })
      .eq('id', memory.id);
      
    if (error) {
      // Revert if error
      mutateMemories();
      mutate('all-memories');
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
          mutateMemories((currentMemories: any) => {
            if (!Array.isArray(currentMemories)) return currentMemories;
            return currentMemories.filter((m: any) => m.id !== memoryId);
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

  if (loadingPerson) {
    return (
      <PageContainer
        title={t('プロフィール')}
        backHref={backHref}
        headerRightElement={
          <div className="flex items-center gap-1 md:hidden">
          </div>
        }
      >
        <div className="flex items-center justify-center h-[calc(100vh-120px)]">
          <div className="opacity-50 text-lg">{t('読み込み中...')}</div>
        </div>
      </PageContainer>
    );
  }

  if (!person) {
    return (
      <PageContainer>
        <div className="flex items-center justify-center h-full">
          <div className="opacity-50 text-lg">{t('データが見つかりません')}</div>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer
      isWide={true}
      title={isEditingName ? t('名前を編集') : (person?.name || '')}
      onTitleClick={() => {
        setEditNameValue(person?.name || '');
        setIsEditingName(true);
      }}
      backHref={backHref}
      headerRightElement={
        <>
          {isRestoringModal && (
            <div className="fixed inset-0 z-[100] bg-background"></div>
          )}
          <div className="flex items-center gap-1 md:hidden"></div>
        </>
      }
    >
      <Suspense fallback={null}>
        <UpdateAlert id={id} />
      </Suspense>

      {/* プロフィールヘッダー */}
      <Card noHover className="mb-8 flex flex-col items-center text-center relative overflow-hidden">
        <Link href={`/person/${id}/edit`} className="absolute top-4 right-4 z-20">
          <Button variant="icon" className="hover:bg-foreground/10 transition-colors w-10 h-10 !p-0">
            <Icon name="edit" />
          </Button>
        </Link>

        {/* 背景の装飾 */}
        <div className="absolute -top-10 -right-10 w-32 h-32 bg-primary/20 rounded-full blur-2xl"></div>
        <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-primary/5 rounded-full blur-2xl"></div>
        
        <div 
          className={`w-24 h-24 mt-6 bg-primary/20 rounded-full flex items-center justify-center text-4xl mb-4 shadow-sm z-10 overflow-hidden cursor-pointer relative group ${isUploadingImage ? 'opacity-50 pointer-events-none' : ''}`}
          onClick={handleAvatarClick}
        >
          {isUploadingImage && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/20 z-20">
              <Icon name="progress_activity" size={32} className="animate-spin text-white" />
            </div>
          )}
          {person.avatar_url ? (
            <img src={person.avatar_url} alt={person.name || 'Unknown'} className="w-full h-full object-cover group-hover:opacity-50 transition-opacity" />
          ) : (
            <Icon name="mood" size={48} className="opacity-70 group-hover:opacity-40 transition-opacity" />
          )}
          <div className="absolute inset-0 bg-black/40 hidden group-hover:flex items-center justify-center rounded-full transition-opacity">
            <Icon name="edit" size={32} className="text-white opacity-90" />
          </div>
        </div>
        
        <div className="flex flex-col items-center gap-1 mb-3 z-10 w-full">
          {isEditingName ? (
            <div className="flex items-center gap-2 relative">
              <input
                autoFocus
                type="text"
                value={editNameValue}
                onChange={(e) => setEditNameValue(e.target.value)}
                onBlur={handleNameSave}
                onKeyDown={handleNameKeyDown}
                className="text-2xl font-bold text-center bg-transparent border-b border-primary/50 focus:outline-none focus:border-primary w-48 pr-8"
              />
              <button 
                onMouseDown={(e) => { e.preventDefault(); handleNameSave(); }}
                className="absolute right-0 text-primary hover:text-primary/70 transition-colors p-1 flex items-center justify-center cursor-pointer"
                title={t('保存')}
              >
                <Icon name="check_circle" size={24} />
              </button>
            </div>
          ) : (
            <h1 
              className="text-2xl font-bold flex items-center gap-2 cursor-pointer group hover:opacity-80 transition-opacity relative"
              onClick={() => {
                setEditNameValue(person.name || '');
                setIsEditingName(true);
              }}
            >
              {person.country_code && <span className="text-xl" title={person.country_code}>{getFlagEmoji(person.country_code)}</span>}
              <span>{person.name || 'Unknown'}</span>
              <span className="absolute -right-7 flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Icon name="edit" size={18} />
              </span>
            </h1>
          )}
          {(() => {
            const displayString = getAgeDisplayString(person, userBirthDateStr, t);
            
            // 1. If we have birth date / diff, show normally
            if (person.birth_year || person.birth_date || person.birth_month_day || person.age_difference !== null) {
              const memoSuffix = (person.age_memo && person.age_memo !== displayString) ? `（${person.age_memo}）` : '';
              return (
                <span className="text-sm text-foreground/70">
                  {displayString}{memoSuffix}
                </span>
              );
            }
            // 2. If we only have age at encounter
            if (person.age_at_encounter !== null) {
              const updatedDate = person.age_updated_at ? new Date(person.age_updated_at) : new Date(person.created_at || '');
              const yearMonth = language === 'en'
                ? `${updatedDate.toLocaleString('en-US', { month: 'long', year: 'numeric' })}`
                : `${updatedDate.getFullYear()}年${updatedDate.getMonth() + 1}月`;
              const encounterString = language === 'en'
                ? `${person.age_at_encounter} years old`
                : `${person.age_at_encounter}歳`;
              const memoSuffix = (person.age_memo && person.age_memo !== encounterString) ? `（${person.age_memo}）` : '';
              return (
                <span className="text-sm text-foreground/70 flex items-center gap-1">
                  {encounterString} 
                  <span className="text-xs text-foreground/50">({language === 'en' ? `As of ${yearMonth}` : `${yearMonth}時点`})</span>
                  {memoSuffix && <span>{memoSuffix}</span>}
                </span>
              );
            }
            // 3. Fallback to age_raw if nothing else was parsed yet
            if (person.age_raw) {
              const memoSuffix = (person.age_memo && person.age_memo !== person.age_raw) ? `（${person.age_memo}）` : '';
              return (
                <span className="text-sm text-foreground/70">
                  {person.age_raw}{memoSuffix}
                </span>
              );
            }
            return null;
          })()}
        </div>

        {!hideIntimacy && person.closeness && person.closeness !== 'none' && (
          <div className="flex items-center gap-0.5 text-yellow-400 mb-3 z-10">
            {person.closeness === 'special' && (
              <div className="flex items-center gap-1 bg-pink-100 text-pink-600 px-3 py-1 rounded-full text-xs font-bold border border-pink-200 shadow-sm">
                <Icon name="favorite" size={16} />
                {t('特別な存在')}
              </div>
            )}
            {person.closeness === 'level_3' && <><Icon name="star" size={24} /><Icon name="star" size={24} /><Icon name="star" size={24} /></>}
            {person.closeness === 'level_2' && <><Icon name="star" size={24} /><Icon name="star" size={24} /></>}
            {person.closeness === 'level_1' && <Icon name="star" size={24} />}
          </div>
        )}
        
        {person.tags && person.tags.length > 0 && (
          <div className="flex flex-wrap justify-center gap-2 mb-2 z-10">
            {person.tags.map(tag => (
              <button
                key={tag}
                className="tag-badge text-xs px-3 py-1 cursor-pointer hover:opacity-80 active:scale-95 transition-all"
                onClick={() => {
                  sessionStorage.setItem('reminia_filterTag', JSON.stringify([tag]));
                  sessionStorage.setItem('reminia_backFromTag', `/person/${id}`);
                  sessionStorage.removeItem('reminia_searchQuery');
                  router.push('/');
                }}
              >
                #{tag}
              </button>
            ))}
          </div>
        )}

        {(person.met_at || person.gender) && (
          <div className="flex flex-col gap-1 items-center mb-2 z-10 text-sm opacity-80">
            {person.met_at && (
              <div className="flex items-center gap-1">
                <Icon name="calendar_month" size={16} />
                <span>{person.met_at}{t('に出会った')}</span>
              </div>
            )}
            {person.gender && (
              <div className="flex items-center gap-1">
                <Icon name="person" size={16} />
                <span>{person.gender === 'male' ? t('男性') : person.gender === 'female' ? t('女性') : t('その他')}</span>
              </div>
            )}
          </div>
        )}

        {person.contact_modes && person.contact_modes.length > 0 && (
          <div className="flex flex-wrap justify-center gap-2 mb-2 z-10">
            {person.contact_modes.map(mode => (
              <span key={mode} className="text-xs bg-primary/10 text-primary font-bold px-2 py-1 rounded shadow-sm border border-primary/20">
                {mode}
              </span>
            ))}
          </div>
        )}
        
        {isEditingMemo ? (
          <div className="w-full mb-4 z-10 relative">
            <textarea
              autoFocus
              value={editMemoValue}
              onChange={(e) => setEditMemoValue(e.target.value)}
              onBlur={handleMemoSave}
              onKeyDown={handleMemoKeyDown}
              className="w-full text-sm px-4 py-3 bg-foreground/5 rounded-xl border border-primary/50 focus:outline-none focus:border-primary resize-none text-center pb-10"
              rows={3}
              placeholder={t('メモを追加...')}
            />
            <div className="absolute bottom-2 right-2 flex gap-1">
              <button
                onMouseDown={(e) => { e.preventDefault(); setIsEditingMemo(false); }}
                className="p-1.5 text-foreground/50 hover:text-foreground/80 transition-colors flex items-center justify-center cursor-pointer"
                title={t('キャンセル')}
              >
                <Icon name="cancel" size={24} />
              </button>
              <button
                onMouseDown={(e) => { e.preventDefault(); handleMemoSave(); }}
                className="p-1.5 text-primary hover:text-primary/70 transition-colors flex items-center justify-center cursor-pointer"
                title={t('保存')}
              >
                <Icon name="check_circle" size={24} />
              </button>
            </div>
          </div>
        ) : (
          <div 
            className="text-sm z-10 mt-0 mb-4 cursor-pointer relative group w-full px-4 py-3 bg-foreground/5 rounded-xl hover:bg-foreground/10 transition-colors min-h-[44px] flex items-center justify-center"
            onClick={() => {
              setEditMemoValue(person.memo || '');
              setIsEditingMemo(true);
            }}
          >
            {person.memo ? (
              <p className="opacity-90 text-center whitespace-pre-wrap leading-snug break-words w-full">
                <LinkifiedText>{person.memo}</LinkifiedText>
              </p>
            ) : (
              <p className="opacity-50 italic text-center w-full">{t('メモを追加...')}</p>
            )}
            <Icon name="edit" size={16} className="absolute right-3 top-3 opacity-0 group-hover:opacity-70 transition-opacity" />
          </div>
        )}
      </Card>

      {/* 思い出 (アルバム) */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">{t('思い出')}</h2>
          <Link href={`/person/${id}/memory/add`}>
            <Button variant="icon" className="bg-primary/20 hover:bg-primary/30 transition-colors">
              <Icon name="add" />
            </Button>
          </Link>
        </div>
        
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
          {loadingMemories ? (
            <div className="col-span-3 text-center py-10 opacity-50 text-sm">{t('思い出を読み込み中...')}</div>
          ) : (
            <>
              {(() => {
                let currentYear = '';
                return memories.map(memory => {
                  const memoryYear = memory.happened_at ? memory.happened_at.substring(0, 4) : t('不明');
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
                        className="group aspect-square bg-foreground/5 rounded-2xl overflow-hidden cursor-pointer shadow-sm hover:shadow-md transition-shadow relative"
                        onClick={() => {
                          setSelectedMemory(memory);
                          setCurrentImageIndex(0);
                        }}
                      >
                        {memory.thumbnail_url || (memory.image_urls && memory.image_urls.length > 0) ? (
                          <img src={memory.thumbnail_url || memory.image_urls![0]} alt={memory.title || t('思い出')} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-foreground/10">
                            <Icon name="photo" className="opacity-30" />
                          </div>
                        )}
                        {/* タイトル表示 */}
                        <div className="absolute bottom-0 inset-x-0 h-2/5 bg-gradient-to-t from-black/70 via-black/40 to-transparent pb-2 px-1 flex justify-center items-end pointer-events-none">
                          <span className="text-white text-[11px] font-medium text-center line-clamp-2 leading-tight drop-shadow-md">
                            {memory.title || t('タイトルなし')}
                          </span>
                        </div>
                        {memory.image_urls && memory.image_urls.length > 1 && (
                          <div className="absolute top-1.5 left-1.5 bg-black/60 text-white text-[10px] px-1 rounded-sm flex items-center gap-0.5 pointer-events-none z-10">
                            <Icon name="collections" size={10} /> {memory.image_urls.length}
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
                });
              })()}
              {/* 追加用リンク */}
              <Link href={`/person/${id}/memory/add`} className="aspect-square bg-foreground/5 rounded-2xl flex items-center justify-center cursor-pointer hover:bg-foreground/10 transition-colors border-2 border-dashed border-foreground/10">
                <Icon name="add" size={32} className="opacity-30" />
              </Link>
            </>
          )}
        </div>
      </div>

      {selectedMemory && (
        <MemoryModal
          memory={selectedMemory}
          onClose={handleCloseMemoryModal}
          people={people}
          currentPersonId={id}
          onDelete={handleDeleteMemory}
        />
      )}

      {/* 画像アップロード用の隠し要素とクロップモーダル */}
      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        accept="image/jpeg, image/png, image/webp, image/gif, image/heic"
        onChange={handleFileChange}
      />
      <ImageCropperModal
        isOpen={isCropperOpen}
        onClose={handleCropClose}
        imageSrc={cropImageSrc || ''}
        onCropCompleteAction={handleCropComplete}
      />
      <TutorialModal 
        isOpen={isTutorialModalOpen} 
        onClose={() => setIsTutorialModalOpen(false)} 
      />
    </PageContainer>
  );
}

export default function PersonDetailPage() {
  return (
    <Suspense fallback={null}>
      <PersonDetailContent />
    </Suspense>
  );
}
