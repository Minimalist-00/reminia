import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

async function test() {
  const { data: people } = await supabase.from('people').select('id, name, created_at, custom_order').order('custom_order', { ascending: false }).limit(5);
  console.log("Current Top 5:", people);
  
  if (!people || people.length < 3) return;
  
  // let's simulate moving index 2 to index 0 (top)
  const targetId = people[2].id;
  const targetName = people[2].name;
  const firstPersonOrder = Number(people[0].custom_order);
  const newCustomOrder = firstPersonOrder + 1000;
  
  console.log(`Moving ${targetName} to top. newCustomOrder = ${newCustomOrder}`);
  
  const { error } = await supabase.from('people').update({ custom_order: newCustomOrder }).eq('id', targetId);
  
  if (error) {
    console.error("Update Error:", error);
  } else {
    console.log("Update Success");
    const { data: newPeople } = await supabase.from('people').select('id, name, created_at, custom_order').order('custom_order', { ascending: false }).limit(5);
    console.log("New Top 5:", newPeople);
  }
}

test();
