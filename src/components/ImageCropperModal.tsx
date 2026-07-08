import React, { useState, useCallback, useEffect } from 'react';
import Cropper from 'react-easy-crop';
import { Button } from './Button';
import { Card } from './Card';
import getCroppedImg from '@/utils/cropImage';
import { useLanguage } from '@/contexts/LanguageContext';

interface ImageCropperModalProps {
  isOpen: boolean;
  imageSrc: string | null;
  onClose: () => void;
  onCropCompleteAction: (croppedFile: File) => void;
}

export const ImageCropperModal: React.FC<ImageCropperModalProps> = ({
  isOpen,
  imageSrc,
  onClose,
  onCropCompleteAction,
}) => {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const { t } = useLanguage();

  useEffect(() => {
    if (isOpen && imageSrc) {
      const saved = sessionStorage.getItem(`crop_config_${imageSrc}`);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (parsed.crop) setCrop(parsed.crop);
          if (parsed.zoom !== undefined) setZoom(parsed.zoom);
        } catch (e) {
          setCrop({ x: 0, y: 0 });
          setZoom(1);
        }
      } else {
        setCrop({ x: 0, y: 0 });
        setZoom(1);
      }
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen, imageSrc]);

  const onCropComplete = useCallback((croppedArea: any, croppedAreaPixels: any) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleSave = async () => {
    if (!imageSrc || !croppedAreaPixels) return;
    
    setIsProcessing(true);
    try {
      const croppedImage = await getCroppedImg(imageSrc, croppedAreaPixels);
      if (croppedImage) {
        sessionStorage.setItem(`crop_config_${imageSrc}`, JSON.stringify({ crop, zoom }));
        onCropCompleteAction(croppedImage);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsProcessing(false);
      onClose();
    }
  };

  if (!isOpen || !imageSrc) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200 touch-none">
      <div className="w-full max-w-md animate-in slide-in-from-bottom-4 duration-300">
        <div className="bg-white dark:bg-gray-800 rounded-[20px] p-5 shadow-xl text-gray-900 dark:text-gray-100">
          <div className="flex flex-col gap-4">
            <h2 className="text-xl font-bold">{t('画像の調整')}</h2>
            
            <div className="relative w-full h-64 sm:h-80 bg-gray-900 rounded-lg overflow-hidden touch-none">
              <Cropper
                image={imageSrc}
                crop={crop}
                zoom={zoom}
                maxZoom={5}
                aspect={1}
                onCropChange={setCrop}
                onCropComplete={onCropComplete}
                onZoomChange={setZoom}
                style={{ mediaStyle: { transformOrigin: 'center' } }}
              />
            </div>

            <div className="flex flex-col gap-2 mt-2">
              <label className="text-sm font-bold text-gray-700 dark:text-gray-300">{t('ズーム')}</label>
              <input
                type="range"
                value={zoom}
                min={1}
                max={5}
                step={0.1}
                aria-labelledby="Zoom"
                onChange={(e) => {
                  setZoom(Number(e.target.value));
                }}
                className="w-full"
                style={{ accentColor: 'var(--primary)' }}
              />
            </div>

            <div className="flex gap-3 mt-4">
              <Button 
                type="button" 
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-200 shadow-none border-none" 
                onClick={onClose}
              >
                {t('キャンセル')}
              </Button>
              <Button 
                type="button" 
                className="flex-1 shadow-none" 
                onClick={handleSave}
                disabled={isProcessing}
              >
                {isProcessing ? t('処理中...') : t('決定')}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
