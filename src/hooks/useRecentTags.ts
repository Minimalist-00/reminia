import { useState, useEffect } from 'react';
import { supabase } from '@/utils/supabase/client';

export function useRecentTags(limit: number = 5) {
  const [recentTags, setRecentTags] = useState<string[]>([]);

  useEffect(() => {
    const fetchRecentTags = async () => {
      // 直近の50件からユニークなタグを抽出して最新のものから順に取得
      const { data, error } = await supabase
        .from('people')
        .select('tags')
        .order('created_at', { ascending: false })
        .limit(50);
        
      if (error || !data) {
        console.error('Failed to fetch recent tags', error);
        return;
      }
      
      const uniqueRecentTags: string[] = [];
      for (const person of data) {
        if (person.tags && Array.isArray(person.tags)) {
          for (const tag of person.tags) {
            if (!uniqueRecentTags.includes(tag)) {
              uniqueRecentTags.push(tag);
              if (uniqueRecentTags.length >= limit) {
                break;
              }
            }
          }
        }
        if (uniqueRecentTags.length >= limit) break;
      }
      
      setRecentTags(uniqueRecentTags);
    };
    
    fetchRecentTags();
  }, [limit]);

  return recentTags;
}
