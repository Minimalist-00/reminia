import useSWR from 'swr';
import { supabase } from '@/utils/supabase/client';
import { Database } from '@/types/database.types';

type Memory = Database['public']['Tables']['memories']['Row'];

const allMemoriesFetcher = async () => {
  const { data, error } = await supabase
    .from('memories')
    .select('*')
    .order('happened_at', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching all memories:', error);
    return [];
  }
  return data as Memory[];
};

export function useAllMemories(initialData?: Memory[]) {
  const { data, error, isLoading, mutate } = useSWR<Memory[]>(
    'all-memories',
    allMemoriesFetcher,
    {
      revalidateIfStale: false,
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
      fallbackData: initialData,
    }
  );

  return {
    memories: data || [],
    isLoading,
    isError: error,
    mutate,
  };
}
