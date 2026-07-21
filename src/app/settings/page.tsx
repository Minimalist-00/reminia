import { Suspense } from 'react';
import { createClient } from '@/utils/supabase/server';
import { SettingsClient } from '@/components/SettingsClient';
import { redirect } from 'next/navigation';

export default async function SettingsPage() {
  const supabase = await createClient();

  // ユーザー情報を取得
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    redirect('/login');
  }

  // プロフィールを取得
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (profileError) {
    console.error('Error fetching profile in settings page:', profileError);
  }

  // 人物一覧を取得
  const { data: people, error: peopleError } = await supabase
    .from('people')
    .select('*')
    .order('created_at', { ascending: false })
    .order('id', { ascending: true });

  if (peopleError) {
    console.error('Error fetching people in settings page:', peopleError);
  }

  // 思い出一覧を取得
  const { data: memories, error: memoriesError } = await supabase
    .from('memories')
    .select('*')
    .order('happened_at', { ascending: false })
    .order('created_at', { ascending: false })
    .order('id', { ascending: true });

  if (memoriesError) {
    console.error('Error fetching memories in settings page:', memoriesError);
  }

  const initialProfile = profile || null;
  const initialPeople = people || [];
  const initialMemories = memories || [];

  return (
    <Suspense fallback={null}>
      <SettingsClient 
        initialUser={user}
        initialProfile={initialProfile}
        initialPeople={initialPeople}
        initialMemories={initialMemories}
      />
    </Suspense>
  );
}
