import { Suspense } from 'react';
import { createClient } from '@/utils/supabase/server';
import { MemoryEditClient } from '@/components/MemoryEditClient';

export default async function EditMemoryPage({ params }: { params: Promise<{ id: string, memoryId: string }> }) {
  const supabase = await createClient();
  const { memoryId } = await params;
  
  // 編集対象の思い出データを取得
  const { data: memory, error: memoryError } = await supabase
    .from('memories')
    .select('*')
    .eq('id', memoryId)
    .single();

  if (memoryError) {
    console.error('Error fetching memory in server component:', memoryError);
  }

  // 人物一覧を取得
  const { data: people, error: peopleError } = await supabase
    .from('people')
    .select('*')
    .order('created_at', { ascending: false })
    .order('id', { ascending: true });

  if (peopleError) {
    console.error('Error fetching people in server component:', peopleError);
  }

  const initialMemory = memory || null;
  const initialPeople = people || [];

  return (
    <Suspense fallback={null}>
      <MemoryEditClient 
        initialMemory={initialMemory} 
        initialPeople={initialPeople} 
      />
    </Suspense>
  );
}
