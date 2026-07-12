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

const BlurredBackgroundCanvas = ({ imageUrl, className }: { imageUrl: string; className?: string }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current || !imageUrl) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      canvas.width = 1080;
      canvas.height = 1920;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.filter = 'blur(60px)'; 
      const scale = Math.max(canvas.width / img.width, canvas.height / img.height);
      const x = (canvas.width / 2) - (img.width / 2) * scale;
      const y = (canvas.height / 2) - (img.height / 2) * scale;
      ctx.drawImage(img, x, y, img.width * scale, img.height * scale);
    };
    img.src = imageUrl;
  }, [imageUrl]);

  return <canvas ref={canvasRef} className={className} />;
};

export const ExportMomentModal: React.FC<ExportMomentModalProps> = ({ memory, onClose, currentImageIndex }) => {
  const { t } = useLanguage();
  const [bgOption, setBgOption] = useState(BG_OPTIONS[0]);
  const [caption, setCaption] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);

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

      const scale = 3; // High quality for Instagram
      const dataUrl = await domToPng(exportRef.current, {
        scale,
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
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6"
      style={{ backgroundColor: 'var(--background)' }}
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <div className="w-full max-w-md max-h-[100dvh] flex flex-col items-center justify-center overflow-y-auto overflow-x-hidden" onClick={e => e.stopPropagation()}>

        {/* 16:9 Aspect Ratio Container for Preview */}
        <div 
          className="relative w-full mx-auto aspect-[9/16] rounded-xl overflow-hidden shadow-2xl flex-shrink-0"
          style={{ maxWidth: 'min(380px, calc((100dvh - 260px) * 9 / 16))' }}
        >
          <div
            ref={exportRef}
            className="absolute inset-0 w-full h-full flex flex-col items-center justify-center transition-colors duration-300"
            style={{ backgroundColor: bgOption !== 'blur' ? bgOption : 'transparent' }}
          >
            {bgOption === 'blur' && imageUrl && (
              <>
                <BlurredBackgroundCanvas
                  imageUrl={imageUrl}
                  className="absolute inset-0 w-full h-full object-cover scale-110"
                />
                {/* ほんの少し暗く/明るくして白カードを引き立たせる */}
                <div className="absolute inset-0 w-full h-full bg-[rgba(255,255,255,0.1)] dark:bg-[rgba(0,0,0,0.2)]"></div>
              </>
            )}

            {/* Top 5% Empty */}
            <div className="h-[5%] w-full flex-shrink-0 relative z-10"></div>

            {/* Main Content (90%) */}
            <div className="h-[90%] w-full px-3.5 flex flex-col justify-center relative z-10">
              <Card 
                className="w-full flex flex-col p-0 bg-white dark:bg-[#1e1e1e] overflow-hidden rounded-2xl" 
                noHover={true}
                style={{ boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)' }}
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
                      {memory.categories.map((category, idx) => (
                        <span key={idx} className="tag-badge whitespace-nowrap text-xs px-2 py-0.5 opacity-100 border border-[rgba(74,107,101,0.1)] dark:border-[rgba(229,231,235,0.1)] rounded-full">
                          {category}
                        </span>
                      ))}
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
        <div className="mt-5 w-full max-w-[340px] flex flex-col items-center gap-4 flex-shrink-0">
          <input
            type="text"
            placeholder={t('キャプションを入力 (任意)')}
            className="w-full px-4 py-2 rounded-xl bg-foreground/5 border border-foreground/10 focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm text-center"
            value={caption}
            onChange={e => setCaption(e.target.value)}
            maxLength={60}
          />

          <div className="flex gap-3 bg-foreground/5 p-2 rounded-full backdrop-blur-md border border-foreground/10">
            {BG_OPTIONS.map(option => {
              const isSelected = bgOption === option;
              if (option === 'blur') {
                return (
                  <button
                    key={option}
                    className={`w-8 h-8 rounded-full border-2 transition-transform overflow-hidden relative ${isSelected ? 'border-foreground/50 scale-110' : 'border-transparent hover:scale-105'}`}
                    onClick={() => setBgOption(option)}
                    aria-label="Set blurred image background"
                  >
                    {imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={imageUrl} alt="" className="w-full h-full object-cover blur-[1px] opacity-100" />
                    ) : (
                      <div className="w-full h-full bg-gray-400 flex items-center justify-center">
                        <Icon name="blur_on" size={16} className="text-white" />
                      </div>
                    )}
                  </button>
                );
              }
              return (
                <button
                  key={option}
                  className={`w-8 h-8 rounded-full border-2 transition-transform ${isSelected ? 'border-foreground/50 scale-110' : 'border-transparent hover:scale-105'}`}
                  style={{ backgroundColor: option }}
                  onClick={() => setBgOption(option)}
                  aria-label={`Set background color to ${option}`}
                />
              );
            })}
          </div>

          <div className="flex gap-3 w-full">
            <button className="flex-1 py-3 px-4 rounded-full font-bold bg-foreground/10 hover:bg-foreground/20 transition-colors" onClick={onClose} disabled={isExporting}>
              {t('キャンセル')}
            </button>
            <Button variant="primary" className="flex-1 flex gap-2 items-center justify-center py-3" onClick={handleExport} disabled={isExporting}>
              <Icon name="download" size={20} />
              {isExporting ? t('保存中...') : t('画像を保存')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
