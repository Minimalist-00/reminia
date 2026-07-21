import { Suspense } from 'react';
import { createClient } from '@/utils/supabase/server';
import { MemoryAddClient } from '@/components/MemoryAddClient';

export default async function GlobalAddMemoryPage() {
  const supabase = await createClient();
  
  const { data: people, error } = await supabase
    .from('people')
    .select('*')
    .order('created_at', { ascending: false })
    .order('id', { ascending: true });

  if (error) {
    console.error('Error fetching people in memory add page:', error);
  }

  const initialPeople = people || [];

  return (
    <Suspense fallback={null}>
      <MemoryAddClient initialPeople={initialPeople} />
    </Suspense>
  );
}
