import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { useLanguage } from '@/contexts/LanguageContext';
import { Database } from '@/types/database.types';
import { domToPng } from 'modern-screenshot';
import React, { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

type Memory = Database['public']['Tables']['memories']['Row'];

interface ExportMomentModalProps {
  memory: Memory;
  onClose: () => void;
  currentImageIndex: number;
}

const BG_OPTIONS = [
  'blur', // Image blur
  '#f8bbd0', // Pink
  '#bbdefb', // Blue
  '#c8e6c9', // Green
  '#fff9c4', // Yellow
  '#e1bee7', // Purple
  '#212121', // Dark
];

export const ExportMomentModal: React.FC<ExportMomentModalProps> = ({ memory, onClose, currentImageIndex }) => {
  const { t } = useLanguage();
  const [bgOption, setBgOption] = useState(BG_OPTIONS[0]);
  const [blurValue, setBlurValue] = useState(60);
  const [tempBlurValue, setTempBlurValue] = useState(60);
  const [isEditingBlur, setIsEditingBlur] = useState(false);
  const [cardOpacity, setCardOpacity] = useState(100);
  const [tempCardOpacity, setTempCardOpacity] = useState(100);
  const [isEditingOpacity, setIsEditingOpacity] = useState(false);
  const [caption, setCaption] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);
  const [previewScale, setPreviewScale] = useState(1);

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      if (entries[0]) {
        setPreviewScale(entries[0].contentRect.width / 360);
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const originalBodyOverflow = document.body.style.overflow;
    const originalHtmlOverflow = document.documentElement.style.overflow;

    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = originalBodyOverflow;
      document.documentElement.style.overflow = originalHtmlOverflow;
    };
  }, []);

  const handleExport = async () => {
    if (!exportRef.current) return;
    try {
      setIsExporting(true);
      // Wait a short moment to ensure any state updates or fonts are ready
      // Extend wait time slightly to allow images to fully render on mobile
      await new Promise(resolve => setTimeout(resolve, 300));

      const BASE_WIDTH = 360;
      const BASE_HEIGHT = 640;
      const SCALE = 3; // 360 * 3 = 1080, 640 * 3 = 1920
      const node = exportRef.current;

      const dataUrl = await domToPng(node, {
        scale: SCALE,
        width: BASE_WIDTH,
        height: BASE_HEIGHT,
        style: {
          width: `${BASE_WIDTH}px`,
          height: `${BASE_HEIGHT}px`,
          maxWidth: `${BASE_WIDTH}px`,
          maxHeight: `${BASE_HEIGHT}px`,
          minWidth: `${BASE_WIDTH}px`,
          minHeight: `${BASE_HEIGHT}px`,
          overflow: 'hidden',
          transform: 'none',
          borderRadius: '0px',
          boxShadow: 'none'
        },
        backgroundColor: bgOption !== 'blur' ? bgOption : 'transparent',
      });

      const blob = await (await fetch(dataUrl)).blob();
      
      const safeTitle = (memory.title || t('思い出'))
        .replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{1F004}-\u{1F0CF}\u{2700}-\u{27BF}\u{2600}-\u{26FF}]/gu, '')
        .replace(/[\\/:*?"<>|]/g, '')
        .trim();
      const fileName = `${safeTitle || 'moment'}.png`;
      const file = new File([blob], fileName, { type: 'image/png' });

      const isMobile = /Mobi|Android|iPhone|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

      if (isMobile && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: memory.title || t('思い出'),
          });
          // Do not show toast when share menu opens
        } catch (shareError) {
          // AbortError is thrown when user cancels the share sheet
          if ((shareError as Error).name !== 'AbortError') {
             console.error('Share failed', shareError);
             toast.error(t('共有メニューを開けませんでした'));
          }
        }
      } else {
        // Fallback for desktop browsers to download directly
        const link = document.createElement('a');
        link.download = fileName;
        link.href = dataUrl;
        link.click();
        toast.success(t('画像を保存しました'));
      }
      onClose(); // Close after export
    } catch (error) {
      console.error('Export failed', error);
      toast.error(t('画像のエクスポートに失敗しました'));
    } finally {
      setIsExporting(false);
    }
  };

  const imageUrl = memory.image_urls && memory.image_urls.length > 0
    ? memory.image_urls[currentImageIndex]
    : null;

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col overflow-hidden overscroll-none"
      style={{ backgroundColor: 'var(--background)' }}
      onClick={e => e.stopPropagation()}
    >
      <div className="w-full h-full flex flex-col items-center justify-center p-4 sm:p-6 mx-auto max-w-lg">

        {/* 16:9 Aspect Ratio Container for Preview */}
        <div 
          ref={containerRef}
          className="relative w-full mx-auto flex-shrink-0"
          style={{ 
            maxWidth: 'min(448px, calc((100dvh - 260px) * 9 / 16))', 
            aspectRatio: '9/16' 
          }}
        >
          <div
            ref={exportRef}
            className="absolute top-0 left-0 flex flex-col items-center justify-center transition-colors duration-300 overflow-hidden shadow-2xl"
            style={{ 
              width: '360px',
              height: '640px',
              transform: `scale(${previewScale})`,
              transformOrigin: 'top left',
              backgroundColor: bgOption !== 'blur' ? bgOption : 'transparent',
              borderRadius: `${16 / previewScale}px`,
              textRendering: 'geometricPrecision'
            }}
          >
            {bgOption === 'blur' && imageUrl && (
              <>
                <div 
                  className="absolute inset-0 w-full h-full"
                  style={{ 
                    filter: (isEditingBlur ? tempBlurValue : blurValue) > 0 ? `blur(${isEditingBlur ? tempBlurValue : blurValue}px)` : 'none',
                    transform: 'scale(1.1) translateZ(0)',
                    willChange: 'filter, transform'
                  }}
                >
                  <img
                    src={imageUrl}
                    alt=""
                    className="w-full h-full object-cover"
                    crossOrigin="anonymous"
                  />
                </div>
              </>
            )}

            {/* Top 5% Empty */}
            <div className="h-[5%] w-full flex-shrink-0 relative z-10"></div>

            {/* Main Content (90%) */}
            <div className="h-[90%] w-full px-3.5 flex flex-col justify-center relative z-10">
              <Card 
                className="w-full flex flex-col p-0 !backdrop-blur-none overflow-hidden rounded-2xl !bg-[rgba(255,255,255,var(--card-opacity))] dark:!bg-[rgba(30,30,30,var(--card-opacity))]" 
                noHover={true}
                style={{ 
                  boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
                  '--card-opacity': (isEditingOpacity ? tempCardOpacity : cardOpacity) / 100
                } as React.CSSProperties}
              >

                {imageUrl ? (
                  <div className="p-2.5 pb-0">
                    <div className="relative w-full aspect-[4/3] bg-[rgba(74,107,101,0.05)] dark:bg-[rgba(229,231,235,0.05)] rounded-2xl overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imageUrl}
                        alt={memory.title || ''}
                        className="absolute inset-0 w-full h-full object-cover"
                        crossOrigin="anonymous"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="p-2.5 pb-0">
                    <div className="relative w-full aspect-[4/3] flex items-center justify-center bg-[rgba(74,107,101,0.05)] dark:bg-[rgba(229,231,235,0.05)] rounded-2xl">
                      <Icon name="photo" size={48} className="opacity-20" />
                    </div>
                  </div>
                )}

                <div className={`px-4 pt-5 text-center flex flex-col items-center gap-2.5 ${caption ? 'pb-7' : 'pb-5'}`}>
                  <h3 className="text-base font-bold leading-snug mb-0.5">{memory.title || t('タイトルなし')}</h3>
                  
                  {memory.happened_at && (
                    <div className="inline-flex items-center justify-center gap-1.5 text-xs opacity-90 w-full">
                      <svg xmlns="http://www.w3.org/2000/svg" height="14px" viewBox="0 -960 960 960" width="14px" fill="currentColor"><path d="M200-80q-33 0-56.5-23.5T120-160v-560q0-33 23.5-56.5T200-800h40v-80h80v80h320v-80h80v80h40q33 0 56.5 23.5T760-720v560q0 33-23.5 56.5T680-80H200Zm0-80h480v-400H200v400Zm0-480h480v-80H200v80Zm0 0v-80 80Zm240 240q-17 0-28.5-11.5T400-440q0-17 11.5-28.5T440-480q17 0 28.5 11.5T480-440q0 17-11.5 28.5T440-400Zm-160 0q-17 0-28.5-11.5T240-440q0-17 11.5-28.5T280-480q17 0 28.5 11.5T320-440q0 17-11.5 28.5T280-400Zm320 0q-17 0-28.5-11.5T560-440q0-17 11.5-28.5T600-480q17 0 28.5 11.5T640-440q0 17-11.5 28.5T600-400ZM440-240q-17 0-28.5-11.5T400-280q0-17 11.5-28.5T440-320q17 0 28.5 11.5T480-280q0 17-11.5 28.5T440-240Zm-160 0q-17 0-28.5-11.5T240-280q0-17 11.5-28.5T280-320q17 0 28.5 11.5T320-280q0 17-11.5 28.5T280-240Zm320 0q-17 0-28.5-11.5T560-280q0-17 11.5-28.5T600-320q17 0 28.5 11.5T640-280q0 17-11.5 28.5T600-240Z" /></svg>
                      <span>{memory.happened_at}</span>
                    </div>
                  )}
                  {memory.location && (
                    <div className="flex justify-center w-full mb-1">
                      <div className="inline-flex items-start gap-1.5 text-xs opacity-90 text-center max-w-[95%]">
                        <svg className="flex-shrink-0 mt-[2px]" xmlns="http://www.w3.org/2000/svg" height="14px" viewBox="0 -960 960 960" width="14px" fill="currentColor"><path d="M480-480q33 0 56.5-23.5T560-560q0-33-23.5-56.5T480-640q-33 0-56.5 23.5T400-560q0 33 23.5 56.5T480-480Zm0 294q122-112 181-203.5T720-552q0-109-69.5-178.5T480-800q-101 0-170.5 69.5T240-552q0 71 59 162.5T480-186Zm0 106Q319-217 239.5-334.5T160-552q0-150 96.5-239T480-880q127 0 223.5 89T800-552q0 100-79.5 217.5T480-80Zm0-472Z" /></svg>
                        <span className="leading-tight">{memory.location}</span>
                      </div>
                    </div>
                  )}
                  {memory.categories && memory.categories.length > 0 && (
                    <div className="flex flex-wrap justify-center gap-1.5">
                      {memory.categories.map((category, idx) => {
                        const emojiRegex = /([\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F1E6}-\u{1F1FF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{1F004}-\u{1F0CF}]+)/gu;
                        const parts = category.split(emojiRegex);
                        return (
                          <span key={idx} className="tag-badge whitespace-nowrap text-xs px-2 py-0.5 opacity-100 border border-[rgba(74,107,101,0.1)] dark:border-[rgba(229,231,235,0.1)] rounded-full">
                            {parts.map((part, i) => 
                              part.match(emojiRegex) ? (
                                <span key={i} className="inline-block mx-[0.1em]">{part}</span>
                              ) : (
                                part
                              )
                            )}
                          </span>
                        );
                      })}
                    </div>
                  )}
                  {caption && (
                    <div className="text-sm text-[rgba(74,107,101,0.9)] dark:text-[rgba(229,231,235,0.9)] break-words font-medium line-clamp-2 px-1">
                      {caption}
                    </div>
                  )}
                </div>
              </Card>
            </div>

            {/* Bottom 5% Empty */}
            <div className="h-[5%] w-full flex-shrink-0 relative z-10"></div>
          </div>
        </div>

        {/* Controls */}
        <div className="mt-6 w-full max-w-[448px] flex flex-col items-center gap-3 flex-shrink-0 pb-2 sm:pb-4">
          <input
            type="text"
            placeholder={t('キャプションを入力 (任意)')}
            className="w-full px-4 py-3 rounded-xl bg-white/60 dark:bg-black/40 backdrop-blur-md border border-[rgba(0,0,0,0.05)] dark:border-white/10 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm text-center transition-all"
            value={caption}
            onChange={e => setCaption(e.target.value)}
            maxLength={60}
          />

          <div className="flex bg-white/60 dark:bg-black/40 p-2 rounded-full backdrop-blur-md border border-[rgba(0,0,0,0.05)] dark:border-white/10 shadow-sm w-full h-[56px] items-center justify-center transition-all">
            {isEditingBlur ? (
              <div className="flex items-center gap-4 w-full px-2">
                <button 
                  onClick={() => setIsEditingBlur(false)}
                  className="w-8 h-8 flex items-center justify-center text-foreground/70 hover:text-foreground hover:bg-foreground/10 rounded-full transition-colors flex-shrink-0 cursor-pointer"
                  aria-label="Cancel blur edit"
                >
                  <Icon name="close" size={20} />
                </button>
                <div className="flex-1 flex items-center">
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={tempBlurValue}
                    onChange={(e) => setTempBlurValue(Number(e.target.value))}
                    className="w-full cursor-pointer accent-[var(--foreground)] m-0 align-middle"
                    aria-label="Adjust blur intensity"
                  />
                </div>
                <button 
                  onClick={() => {
                    setBlurValue(tempBlurValue);
                    setIsEditingBlur(false);
                  }}
                  className="w-8 h-8 flex items-center justify-center text-primary hover:opacity-80 hover:bg-primary/10 rounded-full transition-colors flex-shrink-0 cursor-pointer"
                  aria-label="Save blur edit"
                >
                  <Icon name="check" size={20} />
                </button>
              </div>
            ) : isEditingOpacity ? (
              <div className="flex items-center gap-4 w-full px-2">
                <button 
                  onClick={() => setIsEditingOpacity(false)}
                  className="w-8 h-8 flex items-center justify-center text-foreground/70 hover:text-foreground hover:bg-foreground/10 rounded-full transition-colors flex-shrink-0 cursor-pointer"
                  aria-label="Cancel opacity edit"
                >
                  <Icon name="close" size={20} />
                </button>
                <div className="flex-1 flex items-center">
                  <input
                    type="range"
                    min="40"
                    max="100"
                    value={tempCardOpacity}
                    onChange={(e) => setTempCardOpacity(Number(e.target.value))}
                    className="w-full cursor-pointer accent-[var(--foreground)] m-0 align-middle"
                    aria-label="Adjust card opacity"
                  />
                </div>
                <button 
                  onClick={() => {
                    setCardOpacity(tempCardOpacity);
                    setIsEditingOpacity(false);
                  }}
                  className="w-8 h-8 flex items-center justify-center text-primary hover:opacity-80 hover:bg-primary/10 rounded-full transition-colors flex-shrink-0 cursor-pointer"
                  aria-label="Save opacity edit"
                >
                  <Icon name="check" size={20} />
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between w-full px-1">
                {BG_OPTIONS.map(option => {
                  const isSelected = bgOption === option;
                  if (option === 'blur') {
                    return (
                      <button
                        key={option}
                        className={`w-8 h-8 rounded-full border-2 transition-transform overflow-hidden relative flex-shrink-0 cursor-pointer ${isSelected ? 'border-foreground/50 scale-110' : 'border-transparent hover:scale-105'}`}
                        onClick={() => {
                          if (isSelected) {
                            setTempBlurValue(blurValue);
                            setIsEditingBlur(true);
                          } else {
                            setBgOption(option);
                          }
                        }}
                        aria-label="Set blurred image background"
                      >
                        {imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={imageUrl} alt="" className="w-full h-full object-cover blur-[2px] opacity-100 rounded-full" />
                        ) : (
                          <div className="w-full h-full bg-gray-400 flex items-center justify-center">
                            <Icon name="blur_on" size={16} className="text-white" />
                          </div>
                        )}
                        {isSelected && (
                          <div className="absolute inset-0 bg-black/30 flex items-center justify-center rounded-full pointer-events-none">
                            <Icon name="tune" size={16} className="text-white drop-shadow-md" />
                          </div>
                        )}
                      </button>
                    );
                  }
                  return (
                    <button
                      key={option}
                      className={`w-8 h-8 rounded-full border-2 transition-transform flex-shrink-0 cursor-pointer ${isSelected ? 'border-foreground/50 scale-110' : 'border-transparent hover:scale-105'}`}
                      style={{ backgroundColor: option }}
                      onClick={() => setBgOption(option)}
                      aria-label={`Set background color to ${option}`}
                    />
                  );
                })}
                <div className="w-[1px] h-6 bg-[rgba(0,0,0,0.1)] dark:bg-[rgba(255,255,255,0.1)] mx-1" />
                <button
                  className="w-8 h-8 rounded-full border-2 border-transparent hover:scale-105 transition-transform flex-shrink-0 flex items-center justify-center cursor-pointer text-foreground/70 hover:bg-foreground/10"
                  onClick={() => {
                    setTempCardOpacity(cardOpacity);
                    setIsEditingOpacity(true);
                  }}
                  aria-label="Adjust card opacity"
                >
                  <Icon name="opacity" size={20} />
                </button>
              </div>
            )}
          </div>

          <div className="flex gap-3 w-full">
            <button className="flex-1 py-3 px-4 rounded-full font-bold bg-white/50 dark:bg-white/5 border border-[rgba(0,0,0,0.1)] dark:border-white/10 shadow-sm hover:bg-foreground/10 transition-colors whitespace-nowrap cursor-pointer" onClick={onClose} disabled={isExporting}>
              {t('キャンセル')}
            </button>
            <Button variant="primary" className="flex-1 flex gap-2 items-center justify-center py-3 whitespace-nowrap" onClick={handleExport} disabled={isExporting}>
              <Icon name="download" size={20} />
              <span>{isExporting ? t('保存中...') : t('画像を保存')}</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
