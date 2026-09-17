import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { useLanguage } from '@/contexts/LanguageContext';
import { LinkifiedText } from '@/components/LinkifiedText';
import { Database } from '@/types/database.types';
import Link from 'next/link';
import React, { useEffect, useState } from 'react';
import { ExportMomentModal } from './ExportMomentModal';

type Memory = Database['public']['Tables']['memories']['Row'];
type Person = Database['public']['Tables']['people']['Row'];

interface MemoryModalProps {
  memory: Memory;
  onClose: () => void;
  people: Person[];
  currentPersonId?: string;
  onDelete?: (memoryId: string) => void;
}

export const MemoryModal: React.FC<MemoryModalProps> = ({ memory, onClose, people, currentPersonId, onDelete }) => {
  const { t } = useLanguage();
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [loadedImages, setLoadedImages] = useState<Record<string, boolean>>({});
  const [showExportModal, setShowExportModal] = useState(false);
  const [isObjectFitContain, setIsObjectFitContain] = useState(false);
  const [isFullscreenView, setIsFullscreenView] = useState(false);

  useEffect(() => {
    // Prevent scrolling on the body and html when modal is open
    const originalBodyOverflow = document.body.style.overflow;
    const originalHtmlOverflow = document.documentElement.style.overflow;

    // スクロール位置の復元を妨げないように、スクロールロックを少し遅延させる
    const timerId = setTimeout(() => {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    }, 150);

    return () => {
      clearTimeout(timerId);
      document.body.style.overflow = originalBodyOverflow;
      document.documentElement.style.overflow = originalHtmlOverflow;
    };
  }, []);

  const handleNextImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (memory?.image_urls) {
      setCurrentImageIndex((prev) => (prev + 1) % memory.image_urls!.length);
    }
  };

  const handlePrevImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (memory?.image_urls) {
      setCurrentImageIndex((prev) => (prev - 1 + memory.image_urls!.length) % memory.image_urls!.length);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-background/80 backdrop-blur-sm" onClick={onClose}>
      <Card className={`w-full max-w-sm max-h-[90dvh] flex flex-col p-0 shadow-xl !bg-white dark:!bg-[#1e1e1e] transition-opacity duration-300 ${isFullscreenView ? 'opacity-0 pointer-events-none' : 'opacity-100'}`} noHover={true} onClick={e => e.stopPropagation()}>
        <div className="overflow-y-auto flex-1 min-h-0">
          <div className="p-3 pb-0">
            {memory.image_urls && memory.image_urls.length > 0 ? (
              <div 
                className="relative w-full h-64 group overflow-hidden rounded-[16px] bg-foreground/5 cursor-pointer"
                onClick={() => setIsFullscreenView(true)}
              >
                {memory.image_urls.map((url, idx) => (
                  <React.Fragment key={url}>
                    {!loadedImages[url] && idx === currentImageIndex && (
                      <div className="absolute inset-0 flex items-center justify-center z-0">
                        <div className="w-8 h-8 border-4 border-solid rounded-full animate-spin" style={{ borderColor: 'var(--focus-ring-color)', borderTopColor: 'var(--primary)' }}></div>
                      </div>
                    )}
                    <img
                      src={url}
                      alt={`${memory.title || ''} - ${idx + 1}`}
                      className={`absolute inset-0 m-auto rounded-[16px] transition-all duration-300 ${isObjectFitContain ? 'w-auto h-auto max-w-full max-h-full object-contain' : 'w-full h-full object-cover'} ${idx === currentImageIndex ? 'opacity-100 z-10' : 'opacity-0 z-0'
                        }`}
                      loading="lazy"
                      decoding="async"
                      onLoad={() => setLoadedImages(prev => ({ ...prev, [url]: true }))}
                      onError={() => setLoadedImages(prev => ({ ...prev, [url]: true }))} // エラー時もスピナーを消す
                    />
                  </React.Fragment>
                ))}
                {memory.image_urls.length > 1 && (
                  <>
                    <div className="absolute left-0 top-0 w-[30%] h-full z-10 cursor-pointer" onClick={handlePrevImage} />
                    <div className="absolute right-0 top-0 w-[30%] h-full z-10 cursor-pointer" onClick={handleNextImage} />

                    <button
                      onClick={handlePrevImage}
                      className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full w-8 h-8 flex items-center justify-center p-0 transition-all shadow-sm z-20 pointer-events-none md:pointer-events-auto"
                    >
                      <Icon name="chevron_left" />
                    </button>
                    <button
                      onClick={handleNextImage}
                      className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full w-8 h-8 flex items-center justify-center p-0 transition-all shadow-sm z-20 pointer-events-none md:pointer-events-auto"
                    >
                      <Icon name="chevron_right" />
                    </button>

                    <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5 z-20 pointer-events-none">
                      {memory.image_urls.map((_, idx) => (
                        <div
                          key={idx}
                          className={`w-2 h-2 rounded-full transition-colors shadow-sm ${idx === currentImageIndex ? 'bg-white' : 'bg-white/50'}`}
                        />
                      ))}
                    </div>
                  </>
                )}

                {/* 拡大/全体表示の切り替えボタン */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsObjectFitContain(!isObjectFitContain);
                  }}
                  className="absolute bottom-2 right-2 bg-black/50 hover:bg-black/70 text-white rounded-full w-7 h-7 flex items-center justify-center transition-all shadow-sm z-30"
                  title={isObjectFitContain ? t('枠に合わせて拡大') : t('全体を表示')}
                >
                  <Icon name={isObjectFitContain ? "crop_free" : "aspect_ratio"} size={16} />
                </button>
              </div>
            ) : (
              <div className="w-full h-64 flex items-center justify-center bg-foreground/5 rounded-[16px]">
                <Icon name="photo" size={48} className="opacity-20" />
              </div>
            )}
          </div>

          <div className="px-6 pt-6 pb-5">
            <div className="flex items-start justify-between gap-2 mb-2">
              <h3 className="text-xl font-bold">{memory.title || t('タイトルなし')}</h3>
              {memory.is_favorite && (
                <div className="flex-shrink-0 flex items-center justify-center w-9 h-9 rounded-full bg-black/5 dark:bg-white/10 text-yellow-500">
                  <Icon name="star" filled size={24} />
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm opacity-70 mb-4">
              {memory.happened_at && (
                <div className="flex items-center gap-1">
                  <Icon name="calendar_today" size={16} />
                  <span>{memory.happened_at}</span>
                </div>
              )}
              {memory.location && (
                <div className="flex items-center gap-1">
                  <Icon name="location_on" size={16} />
                  <span>{memory.location}</span>
                </div>
              )}
            </div>
            {memory.categories && memory.categories.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-4">
                {memory.categories.map((category, idx) => (
                  <span key={idx} className="tag-badge text-xs px-2 py-0.5 opacity-80">
                    {category}
                  </span>
                ))}
              </div>
            )}
            {memory.description && (
              <p className="text-sm whitespace-pre-wrap break-words">
                <LinkifiedText>{memory.description}</LinkifiedText>
              </p>
            )}

            {currentPersonId ? (
              memory.shared_with_ids && memory.shared_with_ids.filter(pid => pid !== currentPersonId).length > 0 && (
                <div className="mt-4">
                  <span className="text-xs font-bold opacity-60 mb-2 block">{t('ほかに思い出を共にしたひと')}</span>
                  <div className="flex flex-wrap gap-2">
                    {memory.shared_with_ids
                      .filter(pid => pid !== currentPersonId)
                      .map(participantId => {
                        const participant = people.find(p => p.id === participantId);
                        if (!participant) return null;
                        return (
                          <Link
                            key={participantId}
                            href={`/person/${participantId}?from=${currentPersonId}`}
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
              )
            ) : (
              <div className="mt-4">
                <span className="text-xs font-bold opacity-60 mb-2 block">{t('この思い出を共にしたひと')}</span>
                <div className="flex flex-wrap gap-2">
                  {(() => {
                    const mainPerson = people.find(p => p.id === memory.person_id);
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
                  {memory.shared_with_ids && memory.shared_with_ids
                    .filter(pid => pid !== memory.person_id)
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
        </div>

        <div className="mx-6 pb-4 pt-3 flex justify-between items-center border-t border-foreground/5 flex-shrink-0">
          <div className="flex gap-2">
            <Link href={`/person/${memory.person_id}/memory/${memory.id}/edit`}>
              <Button
                variant="icon"
                className="text-foreground hover:bg-foreground/10 transition-colors"
                title={t('思い出を編集')}
              >
                <Icon name="edit" />
              </Button>
            </Link>
            {onDelete && (
              <Button
                variant="icon"
                className="text-red-500 hover:bg-red-500/10 transition-colors"
                onClick={() => onDelete(memory.id)}
                title={t('思い出を削除')}
              >
                <Icon name="delete" />
              </Button>
            )}
            <Button
              variant="icon"
              className="text-foreground hover:bg-foreground/10 transition-colors"
              onClick={() => setShowExportModal(true)}
              title={t('共有')}
            >
              <Icon name="share" />
            </Button>
          </div>
          <Button variant="primary" onClick={onClose}>{t('閉じる')}</Button>
        </div>
      </Card>
      {showExportModal && (
        <ExportMomentModal
          memory={memory}
          currentImageIndex={currentImageIndex}
          onClose={() => setShowExportModal(false)}
        />
      )}

      {isFullscreenView && memory.image_urls && memory.image_urls.length > 0 && (
        <div 
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-8 bg-black/60 backdrop-blur-md" 
          onClick={(e) => {
             e.stopPropagation();
             setIsFullscreenView(false);
          }}
        >
          <div 
            className="relative w-full h-full flex flex-col items-center justify-center"
            onClick={e => e.stopPropagation()}
          >
            {memory.image_urls.map((url, idx) => (
              <img
                key={url}
                src={url}
                alt={`${memory.title || ''} - ${idx + 1}`}
                className={`absolute inset-0 m-auto rounded-[16px] transition-all duration-300 w-auto h-auto max-w-full max-h-full object-contain ${idx === currentImageIndex ? 'opacity-100 z-10' : 'opacity-0 z-0'}`}
              />
            ))}

            {memory.image_urls.length > 1 && (
              <>
                <div className="absolute left-0 top-0 w-[30%] h-full z-10 cursor-pointer" onClick={handlePrevImage} />
                <div className="absolute right-0 top-0 w-[30%] h-full z-10 cursor-pointer" onClick={handleNextImage} />

                <button
                  onClick={handlePrevImage}
                  className="absolute left-2 sm:left-6 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full w-10 h-10 flex items-center justify-center p-0 transition-all shadow-sm z-20 pointer-events-none md:pointer-events-auto"
                >
                  <Icon name="chevron_left" size={24} />
                </button>
                <button
                  onClick={handleNextImage}
                  className="absolute right-2 sm:right-6 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full w-10 h-10 flex items-center justify-center p-0 transition-all shadow-sm z-20 pointer-events-none md:pointer-events-auto"
                >
                  <Icon name="chevron_right" size={24} />
                </button>

                <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2 z-20 pointer-events-none">
                  {memory.image_urls.map((_, idx) => (
                    <div
                      key={idx}
                      className={`w-2 h-2 rounded-full transition-all shadow-sm ${idx === currentImageIndex ? 'bg-white scale-110' : 'bg-white/50'}`}
                    />
                  ))}
                </div>
              </>
            )}

            <button
              onClick={() => setIsFullscreenView(false)}
              className="absolute top-2 right-2 sm:top-4 sm:right-4 bg-black/50 hover:bg-black/70 text-white rounded-full w-10 h-10 flex items-center justify-center transition-all p-2 z-30"
            >
              <Icon name="close" size={20} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
