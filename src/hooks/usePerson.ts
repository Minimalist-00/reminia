import useSWR from 'swr';
import { supabase } from '@/utils/supabase/client';
import { Database } from '@/types/database.types';

type Person = Database['public']['Tables']['people']['Row'];
type Memory = Database['public']['Tables']['memories']['Row'];

const personFetcher = async (id: string) => {
  const { data, error } = await supabase
    .from('people')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    console.error('Error fetching person:', error);
    return null;
  }
  return data as Person;
};

const memoriesFetcher = async (personId: string) => {
  const { data, error } = await supabase
    .from('memories')
    .select('*')
    .or(`person_id.eq.${personId},shared_with_ids.cs.{${personId}}`)
    .order('happened_at', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching person memories:', error);
    return [];
  }
  return data as Memory[];
};

export function usePerson(id: string, initialData?: Person | null) {
  const { data, error, isLoading, mutate } = useSWR<Person | null>(
    id ? `person-${id}` : null,
    () => personFetcher(id),
    {
      revalidateIfStale: false,
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
      fallbackData: initialData,
    }
  );

  return {
    person: data || null,
    isLoading,
    isError: error,
    mutate,
  };
}

export function useMemories(personId: string) {
  const { data, error, isLoading, mutate } = useSWR<Memory[]>(
    personId ? `memories-${personId}` : null,
    () => memoriesFetcher(personId),
    {
      revalidateIfStale: false,
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
    }
  );

  return {
    memories: data || [],
    isLoading,
    isError: error,
    mutate,
  };
}
