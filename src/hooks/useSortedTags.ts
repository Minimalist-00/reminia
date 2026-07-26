import { useMemo } from 'react';
import { usePeople } from '@/hooks/usePeople';
import { useProfile } from '@/hooks/useProfile';
import { sortItemsByOrderAndCount } from '@/utils/sortTags';

export function useSortedTags(): string[] {
  const { people } = usePeople();
  const { profile } = useProfile();

  const sortedTags = useMemo(() => {
    const tagCounts: Record<string, number> = {};
    const uniqueTags: string[] = [];

    people.forEach((p) => {
      if (p.tags && Array.isArray(p.tags)) {
        p.tags.forEach((tag) => {
          if (!tagCounts[tag]) {
            tagCounts[tag] = 0;
            uniqueTags.push(tag);
          }
          tagCounts[tag] += 1;
        });
      }
    });

    const tagOrder = profile?.tag_order || [];
    return sortItemsByOrderAndCount(uniqueTags, tagOrder, tagCounts);
  }, [people, profile?.tag_order]);

  return sortedTags;
}
