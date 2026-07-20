import useSWR from 'swr';
import { supabase } from '@/utils/supabase/client';
import { Database } from '@/types/database.types';

type Profile = Database['public']['Tables']['profiles']['Row'];

const fetcher = async () => {
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (error) return null;
  return data;
};

export function useProfile() {
  const { data, error, isLoading, mutate } = useSWR<Profile | null>('current-profile', fetcher, {
    revalidateOnFocus: false,
    revalidateIfStale: false,
  });

  return {
    profile: data,
    isLoading,
    isError: error,
    mutate,
  };
}
