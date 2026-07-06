import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase credentials in .env.local');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false },
  global: { headers: { Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}` } }
});

async function main() {
  console.log('Fetching all memories...');
  const { data: memories, error } = await supabase.from('memories').select('*');
  
  if (error) {
    console.error('Failed to fetch memories:', error);
    process.exit(1);
  }

  if (!memories || memories.length === 0) {
    console.log('No memories found.');
    return;
  }

  // Group memories by title + happened_at
  const groups: Record<string, any[]> = {};
  for (const memory of memories) {
    if (!memory.title) continue; // Skip memories without a title
    const key = `${memory.title}___${memory.happened_at || ''}`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(memory);
  }

  let mergedCount = 0;
  let deletedCount = 0;

  for (const [key, group] of Object.entries(groups)) {
    if (group.length > 1) {
      console.log(`Found duplicate for key: ${key} (count: ${group.length})`);
      
      // Select the first memory as the primary one
      const primaryMemory = group[0];
      const otherMemories = group.slice(1);
      
      // Collect all person_ids and existing shared_with_ids
      const allParticipantIds = new Set<string>();
      
      group.forEach(m => {
        allParticipantIds.add(m.person_id);
        if (m.shared_with_ids && Array.isArray(m.shared_with_ids)) {
          m.shared_with_ids.forEach((id: string) => allParticipantIds.add(id));
        }
      });
      
      const newSharedWithIds = Array.from(allParticipantIds);
      
      console.log(`Merging ${group.length} records into ID: ${primaryMemory.id}`);
      console.log(`New shared_with_ids:`, newSharedWithIds);
      
      // Update primary memory
      const { error: updateError } = await supabase
        .from('memories')
        .update({ shared_with_ids: newSharedWithIds })
        .eq('id', primaryMemory.id);
        
      if (updateError) {
        console.error(`Failed to update primary memory ${primaryMemory.id}:`, updateError);
        continue;
      }
      
      // Delete other memories
      const idsToDelete = otherMemories.map(m => m.id);
      const { error: deleteError } = await supabase
        .from('memories')
        .delete()
        .in('id', idsToDelete);
        
      if (deleteError) {
        console.error(`Failed to delete duplicate memories:`, deleteError);
      } else {
        mergedCount++;
        deletedCount += idsToDelete.length;
        console.log(`Successfully merged and deleted ${idsToDelete.length} duplicates.`);
      }
    }
  }

  console.log(`\nMigration complete. Merged ${mergedCount} groups, deleted ${deletedCount} duplicate records.`);
}

main();
