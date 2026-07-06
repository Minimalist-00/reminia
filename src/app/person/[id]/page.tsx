"use client";

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { usePerson, useMemories } from '@/hooks/usePerson';
import { usePeople } from '@/hooks/usePeople';
import { Database } from '@/types/database.types';
import { getAgeDifferenceString, getAgeDisplayString } from '@/utils/age';
import { getFlagEmoji } from '@/utils/country';
import { mutate } from 'swr';
import { supabase } from '@/utils/supabase/client';
import { toast } from 'sonner';
import { ImageCropperModal } from '@/components/ImageCropperModal';
import { compressAndUploadImage } from '@/utils/imageUpload';
import { useLanguage } from '@/contexts/LanguageContext';
import { PageContainer } from '@/components/PageContainer';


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

export default function PersonDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = typeof params.id === 'string' ? params.id : '';
  const { t, language } = useLanguage();
  
  const { person, isLoading: loadingPerson, isError: personError } = usePerson(id);
  const { memories, isLoading: loadingMemories, mutate: mutateMemories } = useMemories(id);
  const { people } = usePeople();
  const [selectedMemory, setSelectedMemory] = useState<Memory | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [userBirthDateStr, setUserBirthDateStr] = useState<string | null>(null);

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
    
    const publicUrl = await compressAndUploadImage(croppedFile);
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

  const handleNameClick = async () => {
    if (!person) return;
    const newName = window.prompt(t('名前を変更:'), person.name || '');
    if (newName === null) return;
    
    const { data: updatedPerson, error } = await supabase
      .from('people')
      .update({ name: newName.trim() || undefined })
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

  const handleMemoClick = async () => {
    if (!person) return;
    const newMemo = window.prompt(t('メモを変更:'), person.memo || '');
    if (newMemo === null) return;
    
    const { data: updatedPerson, error } = await supabase
      .from('people')
      .update({ memo: newMemo.trim() || null })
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
        backHref="/"
        headerRightElement={
          <Link href={`/person/${id}/edit`}>
            <Button variant="icon" className="hover:bg-foreground/10 transition-colors w-10 h-10 !p-0 disabled:opacity-50" disabled>
              <Icon name="edit" />
            </Button>
          </Link>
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
      title={t('プロフィール')}
      backHref="/"
      headerRightElement={
        <Link href={`/person/${id}/edit`}>
          <Button variant="icon" className="hover:bg-foreground/10 transition-colors w-10 h-10 !p-0">
            <Icon name="edit" />
          </Button>
        </Link>
      }
    >
      <Suspense fallback={null}>
        <UpdateAlert id={id} />
      </Suspense>

      {/* プロフィールヘッダー */}
      <Card noHover className="mb-8 flex flex-col items-center text-center relative overflow-hidden">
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
          <h1 
            className="text-2xl font-bold flex items-center gap-2 cursor-pointer group hover:opacity-80 transition-opacity relative"
            onClick={handleNameClick}
          >
            {person.country_code && <span className="text-xl" title={person.country_code}>{getFlagEmoji(person.country_code)}</span>}
            <span>{person.name || 'Unknown'}</span>
            <span className="absolute -right-7 flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
              <Icon name="edit" size={18} />
            </span>
          </h1>
          {(() => {
            const displayString = getAgeDisplayString(person, userBirthDateStr);
            const memoSuffix = person.age_memo ? `（${person.age_memo}）` : '';
            
            // 1. If we have birth date / diff, show normally
            if (person.birth_year || person.birth_date || person.birth_month_day || person.age_difference !== null) {
              return (
                <span className="text-sm text-foreground/70">
                  {displayString}{memoSuffix}
                </span>
              );
            }
            // 2. If we only have age at encounter
            if (person.age_at_encounter !== null) {
              const updatedDate = person.age_updated_at ? new Date(person.age_updated_at) : new Date(person.created_at || '');
              const yearMonth = `${updatedDate.getFullYear()}年${updatedDate.getMonth() + 1}月`;
              return (
                <span className="text-sm text-foreground/70 flex items-center gap-1">
                  {person.age_at_encounter}歳 
                  <span className="text-xs text-foreground/50">({language === 'en' ? `As of ${yearMonth}` : `${yearMonth}時点`})</span>
                  {person.age_memo && <span>{memoSuffix}</span>}
                </span>
              );
            }
            // 3. Fallback to age_raw if nothing else was parsed yet
            if (person.age_raw) {
              return (
                <span className="text-sm text-foreground/70">
                  {person.age_raw}{memoSuffix}
                </span>
              );
            }
            return null;
          })()}
        </div>

        {person.closeness && person.closeness !== 'none' && (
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
                  sessionStorage.setItem('timeless_filterTag', JSON.stringify([tag]));
                  sessionStorage.setItem('timeless_backFromTag', `/person/${id}`);
                  sessionStorage.removeItem('timeless_searchQuery');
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
        
        <div 
          className="text-sm z-10 mt-0 mb-4 cursor-pointer relative group w-full px-4 py-3 bg-foreground/5 rounded-xl hover:bg-foreground/10 transition-colors"
          onClick={handleMemoClick}
        >
          {person.memo ? (
            <p className="opacity-90 text-center whitespace-pre-wrap leading-snug break-words">{person.memo}</p>
          ) : (
            <p className="opacity-50 italic text-center">{t('メモを追加...')}</p>
          )}
          <Icon name="edit" size={16} className="absolute right-3 top-3 opacity-0 group-hover:opacity-70 transition-opacity" />
        </div>
      </Card>

      {/* 思い出 (アルバム) */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">{t('特別な思い出')}</h2>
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
              {/* 追加用リンク */}
              <Link href={`/person/${id}/memory/add`} className="aspect-square bg-foreground/5 rounded-2xl flex items-center justify-center cursor-pointer hover:bg-foreground/10 transition-colors border-2 border-dashed border-foreground/10">
                <Icon name="add" size={32} className="opacity-30" />
              </Link>
            </>
          )}
        </div>
      </div>

      {/* 思い出詳細ポップアップ */}
      {selectedMemory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-background/80 backdrop-blur-sm" onClick={() => setSelectedMemory(null)}>
          <Card className="w-full max-w-sm overflow-hidden p-0" noHover={true} onClick={e => e.stopPropagation()}>
            {selectedMemory.image_urls && selectedMemory.image_urls.length > 0 ? (
              <div className="relative w-full h-64 group">
                <img src={selectedMemory.image_urls[currentImageIndex]} alt={selectedMemory.title || ''} className="w-full h-full object-cover transition-opacity duration-300" />
                
                {selectedMemory.image_urls.length > 1 && (
                  <>
                    {/* 左右のタップ領域 */}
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
              
              {selectedMemory.shared_with_ids && selectedMemory.shared_with_ids.filter(pid => pid !== id).length > 0 && (
                <div className="mt-4 pt-4 border-t border-foreground/5">
                  <span className="text-xs font-bold opacity-60 mb-2 block">{t('ほかに思い出を共にしたひと')}</span>
                  <div className="flex flex-wrap gap-2">
                    {selectedMemory.shared_with_ids
                      .filter(pid => pid !== id)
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
              )}
            </div>
            <div className="p-4 border-t border-foreground/5 flex justify-between items-center">
              <div className="flex gap-2">
                <Link href={`/person/${id}/memory/${selectedMemory.id}/edit`}>
                  <Button 
                    variant="icon" 
                    className="text-foreground hover:bg-foreground/10 transition-colors"
                    title={t('思い出を編集')}
                  >
                    <Icon name="edit" />
                  </Button>
                </Link>
                <Button 
                  variant="icon" 
                  className="text-red-500 hover:bg-red-500/10 transition-colors"
                  onClick={() => handleDeleteMemory(selectedMemory.id)}
                  title={t('思い出を削除')}
                >
                  <Icon name="delete" />
                </Button>
              </div>
              <Button variant="primary" onClick={() => setSelectedMemory(null)}>{t('閉じる')}</Button>
            </div>
          </Card>
        </div>
      )}

      {/* 画像アップロード用の隠し要素とクロップモーダル */}
      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        accept="image/*"
        onChange={handleFileChange}
      />
      <ImageCropperModal
        isOpen={isCropperOpen}
        onClose={handleCropClose}
        imageSrc={cropImageSrc || ''}
        onCropCompleteAction={handleCropComplete}
      />
    </PageContainer>
  );
}
