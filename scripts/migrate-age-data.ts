import { createClient } from '@supabase/supabase-js';
import { GoogleGenAI } from '@google/genai';
import * as dotenv from 'dotenv';
import path from 'path';

// .env.local を読み込み
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
// サービスロールキーがない場合はANONキーでも、今回はRLSで全許可しているので問題なし
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
const USER_BIRTH_YEAR = Number(process.env.NEXT_PUBLIC_USER_BIRTH_YEAR) || 2003;
const CURRENT_YEAR = new Date().getFullYear();

async function parseAgeInfo(ageInfoText: string): Promise<{ birthYear: number | null }> {
  if (!ageInfoText.trim()) return { birthYear: null };

  const prompt = `
The user is currently migrating a database. 
The current year is ${CURRENT_YEAR}. 
The user was born in ${USER_BIRTH_YEAR}.

Given the following text from a "memo" field, extract the birth year if age information is present.
Text: "${ageInfoText}"

Rules:
- If the text says they are "X歳" (X years old), birth_year = current year - X.
- If the text says they are "X歳年上", birth_year = user_birth_year - X.
- If the text says they are "X歳年下", birth_year = user_birth_year + X.
- Ignore nickname or other unrelated text.
- If you cannot determine the birth year, return null.

You MUST respond with a valid JSON object ONLY:
{"birthYear": 1999} or {"birthYear": null}
`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: { responseMimeType: "application/json" },
    });
    
    if (!response.text) return { birthYear: null };
    const json = JSON.parse(response.text);
    return { birthYear: typeof json.birthYear === "number" ? json.birthYear : null };
  } catch (error) {
    console.error("Gemini parse error:", error);
    return { birthYear: null };
  }
}

async function run() {
  console.log("Fetching people...");
  const { data: people, error } = await supabase.from('people').select('*');
  if (error) {
    console.error("Error fetching people:", error);
    return;
  }

  for (const person of people || []) {
    if (person.memo && person.memo.includes('年齢差')) {
      console.log(`\nProcessing: ${person.name} (${person.memo.replace(/\n/g, ' ')})`);
      
      const { birthYear } = await parseAgeInfo(person.memo);
      
      // メモから年齢差に関する行を削除
      const lines = person.memo.split('\n');
      const newMemoLines = lines.filter((line: string) => !line.includes('年齢差') && !line.includes('歳'));
      const newMemo = newMemoLines.join('\n').trim() || null;
      
      const updateData: any = { memo: newMemo };
      // 既にbirth_yearがある場合は上書きしないが、無い場合は補完する
      // ただし今回は一律再計算して上書きしてもよい（正確性のため）
      if (birthYear !== null) {
        updateData.birth_year = birthYear;
      }
      
      console.log(`  -> New birth_year: ${birthYear}, New memo: ${newMemo}`);
      
      const { error: updateError } = await supabase
        .from('people')
        .update(updateData)
        .eq('id', person.id);
        
      if (updateError) {
        console.error(`  -> Failed to update ${person.name}:`, updateError);
      } else {
        console.log(`  -> Updated ${person.name} successfully.`);
      }
    }
  }
  
  console.log("\nMigration completed.");
}

run();
