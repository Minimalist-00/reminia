import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

// Service Role Key to bypass RLS for testing
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function test() {
  const { data: people, error: fetchErr } = await supabase.from('people').select('id, tags, user_id').limit(1);
  if (fetchErr) {
    console.error(fetchErr);
    return;
  }
  const person = people[0];
  console.log('Original tags:', person.tags);
  
  // RLS bypass via service role doesn't use auth.uid().
  // Oh, wait, the RPC uses `auth.uid()`, so if we call it with service role, auth.uid() is null, so it won't work!
  
  // So we must use a real user session or directly test the UPDATE query.
  console.log(person);
}
test();
