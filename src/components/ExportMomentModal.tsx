import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { useLanguage } from '@/contexts/LanguageContext';
import { Database } from '@/types/database.types';
import { domToPng } from 'modern-screenshot';
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { toast } from 'sonner';
import { SliderEditor } from './SliderEditor';

function useImagePanZoom(previewScale: number, isEnabled: boolean, minZoom: number = 1, fitMode: 'cover' | 'contain' = 'cover') {
  const imgRef = useRef<HTMLImageElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  
  const [imagePos, setImagePos] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(minZoom);
  const [baseSize, setBaseSize] = useState<{w: number, h: number} | null>(null);
  const [bounds, setBounds] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  // Synchronous state tracking for gestures
  const posRef = useRef({ x: 0, y: 0 });
  const zoomRef = useRef(minZoom);
  const boundsRef = useRef({ x: 0, y: 0 });
  const baseSizeRef = useRef<{w: number, h: number} | null>(null);

  const updatePos = (newPos: { x: number, y: number }) => {
    posRef.current = newPos;
    setImagePos(newPos);
  };
  const updateZoom = (newZoom: number) => {
    zoomRef.current = newZoom;
    setZoom(newZoom);
  };
  const updateBounds = (newBounds: { x: number, y: number }) => {
    boundsRef.current = newBounds;
    setBounds(newBounds);
  };

  const activePointers = useRef<Map<number, { x: number, y: number }>>(new Map());
  const initialPinchDist = useRef<number | null>(null);
  const initialPinchZoom = useRef<number | null>(null);
  const gestureStartPos = useRef({ x: 0, y: 0 });
  const gestureStartMidpoint = useRef<{ x: number, y: number } | null>(null);

  const getBounds = (z: number) => {
    const size = baseSizeRef.current;
    const clientW = wrapperRef.current?.clientWidth || 0;
    const clientH = wrapperRef.current?.clientHeight || 0;
    if (!size || !clientW || !clientH) return { x: 0, y: 0 };
    const bx = (size.w * z - clientW) / 2;
    const by = (size.h * z - clientH) / 2;
    return { x: Math.max(0, bx), y: Math.max(0, by) };
  };

  const handleImageLoad = () => {
    if (!imgRef.current || !wrapperRef.current) return;
    const { naturalWidth, naturalHeight } = imgRef.current;
    const { clientWidth, clientHeight } = wrapperRef.current;
    if (!naturalWidth || !naturalHeight || !clientWidth || !clientHeight) return;
    
    const containerAspect = clientWidth / clientHeight;
    const imgAspect = naturalWidth / naturalHeight;
    
    let R_w, R_h;
    if (fitMode === 'contain') {
      if (imgAspect > containerAspect) {
        const scale = clientWidth / naturalWidth;
        R_w = clientWidth;
        R_h = naturalHeight * scale;
      } else {
        const scale = clientHeight / naturalHeight;
        R_w = naturalWidth * scale;
        R_h = clientHeight;
      }
    } else {
      if (imgAspect > containerAspect) {
        const scale = clientHeight / naturalHeight;
        R_w = naturalWidth * scale;
        R_h = clientHeight;
      } else {
        const scale = clientWidth / naturalWidth;
        R_w = clientWidth;
        R_h = naturalHeight * scale;
      }
    }
    
    const newSize = { w: R_w, h: R_h };
    baseSizeRef.current = newSize;
    setBaseSize(newSize);
    
    const newBounds = getBounds(zoomRef.current);
    updateBounds(newBounds);
    
    updatePos({
      x: Math.max(-newBounds.x, Math.min(newBounds.x, posRef.current.x)),
      y: Math.max(-newBounds.y, Math.min(newBounds.y, posRef.current.y))
    });
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!isEnabled) return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    activePointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setIsDragging(true);
    
    if (activePointers.current.size === 1) {
      gestureStartPos.current = posRef.current;
      gestureStartMidpoint.current = { x: e.clientX, y: e.clientY };
    } else if (activePointers.current.size === 2) {
      const pts = Array.from(activePointers.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      initialPinchDist.current = dist;
      initialPinchZoom.current = zoomRef.current;
      
      gestureStartMidpoint.current = {
        x: (pts[0].x + pts[1].x) / 2,
        y: (pts[0].y + pts[1].y) / 2
      };
      gestureStartPos.current = posRef.current;
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isEnabled || !isDragging) return;
    if (!activePointers.current.has(e.pointerId)) return;
    
    activePointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    
    if (activePointers.current.size === 1) {
      const pt = activePointers.current.get(e.pointerId)!;
      if (!gestureStartMidpoint.current) return;
      
      const dx = pt.x - gestureStartMidpoint.current.x;
      const dy = pt.y - gestureStartMidpoint.current.y;
      
      const scaledDx = dx / previewScale;
      const scaledDy = dy / previewScale;
      
      const b = boundsRef.current;
      let newX = gestureStartPos.current.x + scaledDx;
      let newY = gestureStartPos.current.y + scaledDy;
      
      newX = Math.max(-b.x, Math.min(b.x, newX));
      newY = Math.max(-b.y, Math.min(b.y, newY));
      
      updatePos({ x: newX, y: newY });
      
    } else if (activePointers.current.size === 2) {
      const pts = Array.from(activePointers.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      
      if (initialPinchDist.current && initialPinchZoom.current && gestureStartMidpoint.current) {
        const scaleDelta = dist / initialPinchDist.current;
        let newZoom = initialPinchZoom.current * scaleDelta;
        newZoom = Math.max(minZoom, Math.min(minZoom + 4, newZoom));
        updateZoom(newZoom);
        
        const b = getBounds(newZoom);
        updateBounds(b);
        
        const dx = midX - gestureStartMidpoint.current.x;
        const dy = midY - gestureStartMidpoint.current.y;
        
        const scaledDx = dx / previewScale;
        const scaledDy = dy / previewScale;
        
        let newX = gestureStartPos.current.x + scaledDx;
        let newY = gestureStartPos.current.y + scaledDy;
        
        newX = Math.max(-b.x, Math.min(b.x, newX));
        newY = Math.max(-b.y, Math.min(b.y, newY));
        
        updatePos({ x: newX, y: newY });
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isEnabled) return;
    
    activePointers.current.delete(e.pointerId);
    (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    
    if (activePointers.current.size === 1) {
      const remainingPt = Array.from(activePointers.current.values())[0];
      gestureStartMidpoint.current = { x: remainingPt.x, y: remainingPt.y };
      gestureStartPos.current = posRef.current;
      initialPinchDist.current = null;
      initialPinchZoom.current = null;
    } else if (activePointers.current.size === 0) {
      gestureStartMidpoint.current = null;
      initialPinchDist.current = null;
      initialPinchZoom.current = null;
      setIsDragging(false);
    }
  };

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const handleWheelNative = (e: WheelEvent) => {
      if (!isEnabled) return;
      e.preventDefault();
      const zoomDelta = (e.deltaY > 0 ? -0.1 : 0.1) * (e.ctrlKey ? 1 : 0.5); 
      const newZoom = Math.max(minZoom, Math.min(minZoom + 4, zoomRef.current + zoomDelta));
      updateZoom(newZoom);
      
      const newBounds = getBounds(newZoom);
      updateBounds(newBounds);
      
      const currPos = posRef.current;
      updatePos({
        x: Math.max(-newBounds.x, Math.min(newBounds.x, currPos.x)),
        y: Math.max(-newBounds.y, Math.min(newBounds.y, currPos.y))
      });
    };

    el.addEventListener('wheel', handleWheelNative, { passive: false });
    return () => {
      el.removeEventListener('wheel', handleWheelNative);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEnabled, minZoom]);

  const reset = useCallback(() => {
    updatePos({ x: 0, y: 0 });
    updateZoom(minZoom);
    if (baseSizeRef.current) {
      updateBounds(getBounds(minZoom));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [minZoom]);

  return {
    imgRef,
    wrapperRef,
    imagePos,
    zoom,
    baseSize,
    bounds,
    isDragging,
    handlers: {
      onLoad: handleImageLoad,
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerUp,
      onPointerCancel: handlePointerUp,
    },
    reset
  };
}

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
  '#000000', // Black
  'custom', // Custom Image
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
  const [exportedImage, setExportedImage] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);
  const [previewScale, setPreviewScale] = useState(1);

  // Custom Image State
  const [customBgUrl, setCustomBgUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCustomImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setCustomBgUrl(url);
      setBgOption('custom');
      setTempBlurValue(blurValue);
      setIsEditingBlur(true);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = ''; // Reset for re-uploading the same file
    }
  };

  const fgPanZoom = useImagePanZoom(previewScale, true, 1, 'cover');
  const bgPanZoom = useImagePanZoom(previewScale, true, 1, 'cover');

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

      const currentBlur = isEditingBlur ? tempBlurValue : blurValue;
      const bgWrapper = bgPanZoom.wrapperRef.current;
      
      // Temporarily scale up the blur on the real DOM before capturing
      if (bgWrapper && currentBlur > 0) {
        bgWrapper.style.filter = `blur(${currentBlur * SCALE}px)`;
      }

      let dataUrl: string;
      try {
        dataUrl = await domToPng(node, {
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
      } finally {
        // Restore original blur immediately after capture is done (or fails)
        if (bgWrapper && currentBlur > 0) {
          bgWrapper.style.filter = `blur(${currentBlur}px)`;
        }
      }

      const blob = await (await fetch(dataUrl)).blob();
      
      const safeTitle = (memory.title || t('思い出'))
        .replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{1F004}-\u{1F0CF}\u{2700}-\u{27BF}\u{2600}-\u{26FF}]/gu, '')
        .replace(/[\\/:*?"<>|]/g, '')
        .trim();
      const fileName = `${safeTitle || 'moment'}.png`;
      const file = new File([blob], fileName, { type: 'image/png' });

      const isMobile = /Mobi|Android|iPhone|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      const isInAppBrowser = /Instagram|Line|Twitter|FBAV|FBAN|MicroMessenger|Threads/i.test(navigator.userAgent);

      toast.success(t('画像の出力に成功しました'));

      if (isInAppBrowser) {
        setExportedImage(dataUrl);
      } else if (isMobile && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: memory.title || t('思い出'),
          });
        } catch (shareError) {
          // AbortError is thrown when user cancels the share sheet
          if ((shareError as Error).name !== 'AbortError') {
             console.error('Share failed', shareError);
             setExportedImage(dataUrl); // Fallback to long-press to save
          }
        }
      } else {
        // Fallback for desktop browsers to download directly
        const link = document.createElement('a');
        link.download = fileName;
        link.href = dataUrl;
        link.click();
      }
      // onClose(); Removed to prevent automatic closing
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

  useEffect(() => {
    fgPanZoom.reset();
  }, [imageUrl, fgPanZoom.reset]);

  const bgImageSource = bgOption === 'blur' ? imageUrl : customBgUrl;
  useEffect(() => {
    bgPanZoom.reset();
  }, [bgImageSource, bgPanZoom.reset]);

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
            className={`absolute top-0 left-0 flex flex-col items-center justify-center transition-colors duration-300 overflow-hidden ${isExporting ? '' : 'shadow-2xl'}`}
            style={{ 
              width: '360px',
              height: '640px',
              transform: `scale(${previewScale})`,
              transformOrigin: 'top left',
              backgroundColor: (bgOption !== 'blur' && bgOption !== 'custom') ? bgOption : 'transparent',
              borderRadius: `${16 / previewScale}px`,
              textRendering: 'geometricPrecision'
            }}
          >
            {(bgOption === 'blur' || bgOption === 'custom') && bgImageSource && (
              <>
                <div 
                  ref={bgPanZoom.wrapperRef}
                  data-export-id="bg-wrapper"
                  className="absolute inset-0 w-full h-full flex items-center justify-center overflow-hidden"
                  style={{ 
                    filter: (isEditingBlur ? tempBlurValue : blurValue) > 0 ? `blur(${isEditingBlur ? tempBlurValue : blurValue}px)` : 'none',
                    willChange: 'filter, transform'
                  }}
                >
                  <img
                    ref={bgPanZoom.imgRef}
                    src={bgImageSource}
                    alt=""
                    className={`max-w-none ${bgPanZoom.bounds.x > 0 || bgPanZoom.bounds.y > 0 || bgPanZoom.zoom > 1.1 ? 'cursor-grab active:cursor-grabbing' : ''}`}
                    style={{
                      width: bgPanZoom.baseSize ? `${bgPanZoom.baseSize.w}px` : '100%',
                      height: bgPanZoom.baseSize ? `${bgPanZoom.baseSize.h}px` : '100%',
                      objectFit: bgPanZoom.baseSize ? 'fill' : 'cover',
                      transform: `translate(${bgPanZoom.imagePos.x}px, ${bgPanZoom.imagePos.y}px) scale(${bgPanZoom.zoom})`,
                      touchAction: 'none'
                    }}
                    draggable={false}
                    crossOrigin="anonymous"
                    {...bgPanZoom.handlers}
                  />
                </div>
              </>
            )}

            {/* Top 5% Empty */}
            <div className="h-[5%] w-full flex-shrink-0 relative z-10 pointer-events-none"></div>

            {/* Main Content (90%) */}
            <div className="h-[90%] w-full px-5 flex flex-col justify-center relative z-10 pointer-events-none">
              <Card 
                className="w-full flex flex-col p-0 !backdrop-blur-none overflow-hidden rounded-2xl !bg-[rgba(255,255,255,var(--card-opacity))] dark:!bg-[rgba(30,30,30,var(--card-opacity))] pointer-events-auto" 
                noHover={true}
                style={{ 
                  boxShadow: 'none',
                  '--card-opacity': (isEditingOpacity ? tempCardOpacity : cardOpacity) / 100
                } as React.CSSProperties}
              >

                {imageUrl ? (
                  <div className="p-2.5 pb-0">
                    <div 
                      ref={fgPanZoom.wrapperRef}
                      className="relative w-full aspect-[4/3] bg-[rgba(74,107,101,0.05)] dark:bg-[rgba(229,231,235,0.05)] rounded-2xl overflow-hidden flex items-center justify-center"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        ref={fgPanZoom.imgRef}
                        src={imageUrl}
                        alt={memory.title || ''}
                        className={`max-w-none ${fgPanZoom.bounds.x > 0 || fgPanZoom.bounds.y > 0 || fgPanZoom.zoom > 1 ? 'cursor-grab active:cursor-grabbing' : ''}`}
                        style={{
                          width: fgPanZoom.baseSize ? `${fgPanZoom.baseSize.w}px` : '100%',
                          height: fgPanZoom.baseSize ? `${fgPanZoom.baseSize.h}px` : '100%',
                          objectFit: fgPanZoom.baseSize ? 'fill' : 'cover',
                          transform: `translate(${fgPanZoom.imagePos.x}px, ${fgPanZoom.imagePos.y}px) scale(${fgPanZoom.zoom})`,
                          touchAction: 'none'
                        }}
                        draggable={false}
                        crossOrigin="anonymous"
                        {...fgPanZoom.handlers}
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
            <div className="h-[5%] w-full flex-shrink-0 relative z-10 pointer-events-none"></div>
          </div>
        </div>

        {/* Controls */}
        <div className="mt-6 w-full max-w-[448px] flex flex-col items-center gap-3 flex-shrink-0 pb-2 sm:pb-4">
          {(fgPanZoom.bounds.x > 0 || fgPanZoom.bounds.y > 0 || bgPanZoom.bounds.x > 0 || bgPanZoom.bounds.y > 0 || fgPanZoom.zoom > 1 || bgPanZoom.zoom > 1.1) && (
            <div className="text-xs text-foreground/60 flex items-center justify-center gap-1.5 mb-[-4px] animate-fade-in px-4 text-center">
              <span>{t('スワイプやスクロールで位置・サイズを調整できます')}</span>
            </div>
          )}
          <input
            type="text"
            placeholder={t('キャプションを入力 (任意)')}
            className="w-full px-4 py-3 rounded-xl bg-white/60 dark:bg-black/40 backdrop-blur-md border border-[rgba(0,0,0,0.05)] dark:border-white/10 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm text-center transition-all"
            value={caption}
            onChange={e => setCaption(e.target.value)}
            maxLength={60}
          />

          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            accept="image/*"
            onChange={handleCustomImageUpload}
          />
          <div className="flex bg-white/60 dark:bg-black/40 p-2 rounded-full backdrop-blur-md border border-[rgba(0,0,0,0.05)] dark:border-white/10 shadow-sm w-full h-[56px] items-center justify-center transition-all">
            {isEditingBlur ? (
              <SliderEditor
                value={tempBlurValue}
                onChange={setTempBlurValue}
                onSave={() => {
                  setBlurValue(tempBlurValue);
                  setIsEditingBlur(false);
                }}
                onCancel={() => {
                  setTempBlurValue(blurValue);
                  setIsEditingBlur(false);
                }}
                leftAction={
                  bgOption === 'custom' && (
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="w-8 h-8 flex items-center justify-center text-foreground/70 hover:text-foreground hover:bg-foreground/10 rounded-full transition-colors flex-shrink-0 cursor-pointer"
                      aria-label="Change image"
                    >
                      <Icon name="image" size={20} />
                    </button>
                  )
                }
              />
            ) : isEditingOpacity ? (
              <SliderEditor
                value={tempCardOpacity}
                min={40}
                max={100}
                onChange={setTempCardOpacity}
                onSave={() => {
                  setCardOpacity(tempCardOpacity);
                  setIsEditingOpacity(false);
                }}
                onCancel={() => {
                  setTempCardOpacity(cardOpacity);
                  setIsEditingOpacity(false);
                }}
              />
            ) : (
              <div className="flex items-center justify-between w-full px-1">
                {BG_OPTIONS.map(option => {
                  const isSelected = bgOption === option;
                  if (option === 'blur' || option === 'custom') {
                    const isCustom = option === 'custom';
                    const targetImage = isCustom ? customBgUrl : imageUrl;
                    return (
                      <button
                        key={option}
                        className={`w-8 h-8 rounded-full border-2 transition-transform overflow-hidden relative flex-shrink-0 cursor-pointer ${isSelected ? 'border-foreground/50 scale-110' : 'border-transparent hover:scale-105'}`}
                        onClick={() => {
                          if (isSelected) {
                            setTempBlurValue(blurValue);
                            setIsEditingBlur(true);
                          } else {
                            if (isCustom && !customBgUrl) {
                              fileInputRef.current?.click();
                            } else {
                              setBgOption(option);
                            }
                          }
                        }}
                        aria-label={isCustom ? t("カスタム画像背景") : t("画像ブラー背景")}
                      >
                        {targetImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={targetImage} alt="" className="w-full h-full object-cover blur-[2px] opacity-100 rounded-full" />
                        ) : isCustom ? (
                          <div className="w-full h-full bg-gray-400 dark:bg-gray-600 flex items-center justify-center">
                            <Icon name="add_photo_alternate" size={16} className="text-white" />
                          </div>
                        ) : (
                          <div className="w-full h-full bg-gray-400 flex items-center justify-center">
                            <Icon name="blur_on" size={16} className="text-white" />
                          </div>
                        )}
                        {isSelected && targetImage && (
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
                      aria-label={`${t("背景色")} ${option}`}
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

      {exportedImage && (
        <div 
          className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-black/90 p-4 animate-fade-in overscroll-none"
          onClick={() => setExportedImage(null)}
        >
          <div className="text-white text-sm font-bold mb-6 flex items-center gap-2 bg-black/50 px-4 py-2 rounded-full backdrop-blur-md">
            <Icon name="touch_app" size={20} />
            {t('画像を長押しして保存してください')}
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img 
            src={exportedImage} 
            alt="Exported" 
            className="max-h-[65vh] max-w-full rounded-lg shadow-[0_0_40px_rgba(0,0,0,0.5)]" 
            onClick={e => e.stopPropagation()}
            style={{ WebkitTouchCallout: 'default' }}
          />
          <button 
            className="mt-8 px-8 py-3 bg-white/20 hover:bg-white/30 text-white rounded-full font-bold backdrop-blur-md transition-colors shadow-lg cursor-pointer"
            onClick={() => setExportedImage(null)}
          >
            {t('閉じる')}
          </button>
        </div>
      )}
    </div>
  );
};
