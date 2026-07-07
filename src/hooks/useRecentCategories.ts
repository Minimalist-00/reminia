import { useState, useEffect } from 'react';
import { supabase } from '@/utils/supabase/client';

export function useRecentCategories(limit: number = 5) {
  const [recentCategories, setRecentCategories] = useState<string[]>([]);

  useEffect(() => {
    const fetchRecentCategories = async () => {
      // 直近の50件からユニークなカテゴリを抽出して最新のものから順に取得
      const { data, error } = await supabase
        .from('memories')
        .select('categories')
        .order('created_at', { ascending: false })
        .limit(50);
        
      if (error) {
        console.warn('Failed to fetch recent categories:', error.message || error);
        return;
      }
      if (!data) return;
      
      const uniqueRecentCategories: string[] = [];
      for (const memory of data) {
        if (memory.categories && Array.isArray(memory.categories)) {
          for (const category of memory.categories) {
            if (!uniqueRecentCategories.includes(category)) {
              uniqueRecentCategories.push(category);
              if (uniqueRecentCategories.length >= limit) {
                break;
              }
            }
          }
        }
        if (uniqueRecentCategories.length >= limit) break;
      }
      
      setRecentCategories(uniqueRecentCategories);
    };
    
    fetchRecentCategories();
  }, [limit]);

  return recentCategories;
}
