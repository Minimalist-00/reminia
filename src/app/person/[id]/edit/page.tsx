import { Suspense } from 'react';
import { createClient } from '@/utils/supabase/server';
import { PersonEditClient } from '@/components/PersonEditClient';

export default async function EditPersonPage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { id } = await params;
  
  // ユーザーの誕生日を取得
  const { data: { session } } = await supabase.auth.getSession();
  let userBirthDateStr = null;
  if (session) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('birth_date')
      .eq('id', session.user.id)
      .maybeSingle();
    if (profile?.birth_date) {
      userBirthDateStr = profile.birth_date;
    }
  }

  // 編集対象の人物情報を取得
  const { data: person, error } = await supabase
    .from('people')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    console.error('Error fetching person in server component:', error);
  }

  const initialPerson = person || null;

  return (
    <Suspense fallback={null}>
      <PersonEditClient 
        initialPerson={initialPerson} 
        initialUserBirthDateStr={userBirthDateStr} 
      />
    </Suspense>
  );
}
