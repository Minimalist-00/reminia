import useSWR from 'swr';
import { supabase } from '@/utils/supabase/client';
import { Database } from '@/types/database.types';

type Person = Database['public']['Tables']['people']['Row'];

const fetcher = async () => {
  const { data, error } = await supabase
    .from('people')
    .select('*')
    .order('created_at', { ascending: false })
    .order('id', { ascending: true });

  if (error) {
    console.error('Error fetching people:', error);
    throw error;
  }
  return data as Person[];
};

export function usePeople(initialData?: Person[]) {
  const { data, error, isLoading, mutate } = useSWR<Person[]>('people', fetcher, {
    revalidateIfStale: false,
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    fallbackData: initialData,
  });

  return {
    people: data || [],
    isLoading,
    isError: error,
    mutate,
  };
}
