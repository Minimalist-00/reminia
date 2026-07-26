import { useMemo } from 'react';
import { useAllMemories } from '@/hooks/useAllMemories';
import { useProfile } from '@/hooks/useProfile';
import { sortItemsByOrderAndCount } from '@/utils/sortTags';

export function useSortedCategories(): string[] {
  const { memories } = useAllMemories();
  const { profile } = useProfile();

  const sortedCategories = useMemo(() => {
    const categoryCounts: Record<string, number> = {};
    const uniqueCategories: string[] = [];

    memories.forEach((m) => {
      if (m.categories && Array.isArray(m.categories)) {
        m.categories.forEach((cat) => {
          if (!categoryCounts[cat]) {
            categoryCounts[cat] = 0;
            uniqueCategories.push(cat);
          }
          categoryCounts[cat] += 1;
        });
      }
    });

    const categoryOrder = profile?.category_order || [];
    return sortItemsByOrderAndCount(uniqueCategories, categoryOrder, categoryCounts);
  }, [memories, profile?.category_order]);

  return sortedCategories;
}
