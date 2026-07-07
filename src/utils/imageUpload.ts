import imageCompression from 'browser-image-compression';
import { supabase } from './supabase/client';

/**
 * 画像ファイルを圧縮し、Supabase Storage にアップロードして公開URLを返します。
 * @param file アップロードする画像ファイル
 * @returns 公開URL文字列。失敗した場合は null。
 */
export const compressAndUploadImage = async (file: File, bucketName: string = 'avatars'): Promise<string | null> => {
  try {
    // 圧縮オプション: 最大1.5MB、最大幅・高さ1200px
    const options = {
      maxSizeMB: 1.5,
      maxWidthOrHeight: 1200,
      useWebWorker: true,
    };
    
    const compressedFile = await imageCompression(file, options);
    
    // 圧縮後のファイルのMIMEタイプから適切な拡張子を推測
    // (例: 'image/jpeg' -> 'jpeg', 'image/png' -> 'png')
    const mimeType = compressedFile.type || 'image/jpeg';
    let mimeExt = mimeType.split('/')[1] || 'jpg';
    
    // 'jpeg'などの標準的な名前に正規化
    if (mimeExt === 'jpeg') mimeExt = 'jpg';
    
    // 元のファイル名から拡張子を取得
    const originalExt = file.name && file.name.includes('.') ? file.name.split('.').pop() : '';
    
    // MIMEタイプ由来の拡張子を優先（スマホでHEIC等がJPEGに変換された場合などに対応するため）
    const fileExt = (mimeExt && mimeExt !== 'octet-stream') ? mimeExt : (originalExt || 'jpg');
    
    const fileName = `${Math.random().toString(36).substring(2, 15)}_${Date.now()}.${fileExt}`;

    // feedback_images バケットはポリシー上 {user_id}/{filename} 形式が必要
    let filePath = fileName;
    if (bucketName === 'feedback_images') {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        console.error('imageUpload: user not authenticated');
        return null;
      }
      filePath = `${userData.user.id}/${fileName}`;
    }
    
    // Supabase Storage にアップロード
    // contentType を明示的に指定することで、スマホからのアップロード時にもブラウザで正しく画像として認識されるようにする
    const { error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(filePath, compressedFile, {
        cacheControl: '3600',
        upsert: false,
        contentType: mimeType
      });
      
    if (uploadError) {
      console.error(`Error uploading image to Supabase bucket ${bucketName}:`, uploadError);
      throw uploadError;
    }
    
    // 公開URLを取得
    const { data } = supabase.storage.from(bucketName).getPublicUrl(filePath);
    return data.publicUrl;
    
  } catch (error) {
    console.error('Failed to compress and upload image:', error);
    return null;
  }
};
