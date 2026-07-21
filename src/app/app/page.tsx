import { createClient } from '@/utils/supabase/server';
import { HomeClient } from '@/components/HomeClient';

export default async function AppPage() {
  const supabase = await createClient();
  
  const { data, error } = await supabase
    .from('people')
    .select('*')
    .order('created_at', { ascending: false })
    .order('id', { ascending: true });

  if (error) {
    console.error('Error fetching people in server component:', error);
  }

  const initialPeople = data || [];

  return <HomeClient initialPeople={initialPeople} />;
}
