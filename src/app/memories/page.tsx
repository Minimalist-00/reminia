import { Suspense } from 'react';
import { createClient } from '@/utils/supabase/server';
import { MemoriesClient } from '@/components/MemoriesClient';

export default async function MemoriesPage() {
  const supabase = await createClient();
  
  const { data, error } = await supabase
    .from('memories')
    .select('*')
    .order('happened_at', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching memories in server component:', error);
  }

  const initialMemories = data || [];

  return (
    <Suspense fallback={null}>
      <MemoriesClient initialMemories={initialMemories} />
    </Suspense>
  );
}
