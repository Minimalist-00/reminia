import React, { useState, useRef, useEffect } from 'react';
import { Icon } from '@/components/Icon';
import { Button } from '@/components/Button';
import { Textarea } from '@/components/Textarea';
import { SortableImageList } from '@/components/SortableImageList';
import { useLanguage } from '@/contexts/LanguageContext';
import { ImageDropzone } from '@/components/ImageDropzone';
import { supabase } from '@/utils/supabase/client';
import { toast } from 'sonner';
import { compressAndUploadImage } from '@/utils/imageUpload';

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function FeedbackModal({ isOpen, onClose }: FeedbackModalProps) {
  const { t } = useLanguage();
  const [type, setType] = useState<'evaluation' | 'request'>('evaluation');
  const [rating, setRating] = useState<number>(5);
  const [content, setContent] = useState('');
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setType('evaluation');
      setRating(5);
      setContent('');
      setImageUrls([]);

      // Prevent background scrolling
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const processFiles = async (files: File[]) => {
    if (files.length === 0) return;
    
    const availableSlots = 10 - imageUrls.length;
    const filesToUpload = files.slice(0, availableSlots);
    
    if (files.length > availableSlots) {
      toast.warning(t('制限'), { description: t('画像は最大10枚までです。') + `${filesToUpload.length}` + t('枚のみアップロードします。') });
    }
    
    setIsUploadingImage(true);
    
    const uploadPromises = filesToUpload.map(file => compressAndUploadImage(file, { imageType: 'feedback', bucketName: 'feedback_images' }));
    const results = await Promise.all(uploadPromises);
    
    const newUrls: string[] = [];
    let hasError = false;
    
    results.forEach(url => {
      if (url) {
        newUrls.push(url);
      } else {
        hasError = true;
      }
    });
    
    if (hasError) {
      toast.error(t('エラー'), { description: t('一部の画像のアップロードに失敗しました') });
    }
    
    if (newUrls.length > 0) {
      setImageUrls(prev => [...prev, ...newUrls]);
    }
    
    setIsUploadingImage(false);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    await processFiles(files);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    if (!content.trim()) {
      toast.warning(t('エラー'), { description: t('内容を入力してください') });
      return;
    }

    setIsSubmitting(true);

    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      toast.error(t('エラー'), { description: t('ログインが必要です') });
      setIsSubmitting(false);
      return;
    }

    const { error } = await supabase
      .from('feedback')
      .insert({
        user_id: userData.user.id,
        type,
        rating: type === 'evaluation' ? rating : null,
        content: content.trim(),
        image_urls: imageUrls.length > 0 ? imageUrls : null,
      });

    setIsSubmitting(false);

    if (error) {
      console.error('Error saving feedback:', error);
      toast.error(t('エラー'), { description: t('フィードバックの送信に失敗しました') });
    } else {
      toast.success(t('成功'), { description: t('フィードバックを送信しました。ご協力ありがとうございます！') });
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/50 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white dark:bg-[#121212] w-full max-w-lg max-h-[90dvh] rounded-3xl shadow-xl flex flex-col border border-black/5 dark:border-white/10 animate-in zoom-in-95">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-black/5 dark:border-white/10 shrink-0">
          <div className="flex items-center gap-2">
            <Icon name="mail" className="text-primary" />
            <h2 className="text-lg font-bold">{t('フィードバック')}</h2>
          </div>
          <button onClick={onClose} className="btn-icon">
            <Icon name="close" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-6">
          
          <div className="text-sm text-foreground/80 leading-relaxed bg-primary/10 p-4 rounded-2xl flex items-start gap-3">
            <Icon name="campaign" className="text-primary shrink-0 mt-0.5" size={24} />
            <div>
              {t('いくつも書いていいし、1つずつ送信してもいいよ。また、改善してほしい仕組みやバグ、これ素晴らしいね！って褒めたいことや、こんな機能を追加してくれたらいいな！ってことも。')}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <label className="text-sm font-bold">{t('種類')}</label>
            <div className="flex bg-black/5 dark:bg-white/5 p-1 rounded-2xl">
              <button
                className={`flex-1 py-2 text-sm font-bold rounded-xl transition-colors ${type === 'evaluation' ? 'bg-white dark:bg-[#2A2A2A] shadow-sm' : 'text-foreground/60 hover:bg-black/5 dark:hover:bg-white/5'}`}
                onClick={() => setType('evaluation')}
              >
                {t('アプリ全体としての評価')}
              </button>
              <button
                className={`flex-1 py-2 text-sm font-bold rounded-xl transition-colors ${type === 'request' ? 'bg-white dark:bg-[#2A2A2A] shadow-sm' : 'text-foreground/60 hover:bg-black/5 dark:hover:bg-white/5'}`}
                onClick={() => setType('request')}
              >
                {t('要望')}
              </button>
            </div>
          </div>

          {type === 'evaluation' && (
            <div className="flex flex-col gap-2 items-center py-2 animate-in fade-in zoom-in slide-in-from-top-2 duration-300">
              <label className="text-sm font-bold">{t('評価')}</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => setRating(star)}
                    className="p-1 transition-transform hover:scale-110 active:scale-95 focus:outline-none"
                  >
                    <Icon
                      name="star"
                      size={36}
                      className={star <= rating ? 'text-yellow-400' : 'text-foreground/20'}
                      style={star <= rating ? { fontVariationSettings: "'FILL' 1" } : undefined}
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <label className="text-sm font-bold">{t('内容')}</label>
            <Textarea
              className="min-h-[120px]"
              placeholder={t('自由に記述...')}
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex justify-between items-end mb-1">
              <label className="text-sm font-bold">{t('画像 (最大10枚)')}</label>
              <span className="text-xs text-foreground/60 font-medium">{imageUrls.length} / 10 {t('枚')}</span>
            </div>
            
            {imageUrls.length > 0 && (
              <SortableImageList images={imageUrls} onChange={setImageUrls} />
            )}

            {imageUrls.length < 10 && (
              <ImageDropzone onDrop={processFiles} className="flex justify-center mt-2">
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileChange} 
                  accept="image/jpeg, image/png, image/webp, image/gif, image/heic"
                  multiple
                  className="hidden" 
                />
                <Button 
                  type="button" 
                  onClick={() => fileInputRef.current?.click()} 
                  variant="icon" 
                  className="bg-primary/20 text-primary hover:bg-primary/30 shadow-sm px-6 h-[42px] rounded-full w-full"
                  disabled={isUploadingImage}
                >
                  {isUploadingImage ? <Icon name="sync" className="animate-spin" /> : <><Icon name="upload" className="mr-2" />{t('画像を添付')}</>}
                </Button>
              </ImageDropzone>
            )}
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-black/5 dark:border-white/10 shrink-0">
          <Button onClick={handleSubmit} className="w-full py-4 text-base" disabled={isSubmitting || !content.trim()}>
            {isSubmitting ? <><Icon name="sync" className="animate-spin mr-2" />{t('送信中...')}</> : <><Icon name="send" className="mr-2" />{t('送信する')}</>}
          </Button>
        </div>

      </div>
    </div>
  );
}
