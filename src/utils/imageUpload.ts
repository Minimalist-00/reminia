import imageCompression from 'browser-image-compression';
import { supabase } from './supabase/client';

/**
 * 画像ファイルを圧縮し、Supabase Storage にアップロードして公開URLを返します。
 * @param file アップロードする画像ファイル
 * @returns 公開URL文字列。失敗した場合は null。
 */
export const compressAndUploadImage = async (file: File): Promise<string | null> => {
  try {
    // 圧縮オプション: 最大1.5MB、最大幅・高さ1200px
    const options = {
      maxSizeMB: 1.5,
      maxWidthOrHeight: 1200,
      useWebWorker: true,
    };
    
    const compressedFile = await imageCompression(file, options);
    
    // ユニークなファイル名を生成
    const fileExt = file.name.split('.').pop() || 'jpg';
    const fileName = `${Math.random().toString(36).substring(2, 15)}_${Date.now()}.${fileExt}`;
    const filePath = `${fileName}`;
    
    // Supabase Storage (avatarsバケット) にアップロード
    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(filePath, compressedFile, {
        cacheControl: '3600',
        upsert: false
      });
      
    if (uploadError) {
      console.error('Error uploading image to Supabase:', uploadError);
      throw uploadError;
    }
    
    // 公開URLを取得
    const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
    return data.publicUrl;
    
  } catch (error) {
    console.error('Failed to compress and upload image:', error);
    return null;
  }
};
