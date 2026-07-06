import { createClient } from '@supabase/supabase-js';
import { GoogleGenAI } from '@google/genai';
import * as dotenv from 'dotenv';
import path from 'path';
// .env.local を読み込み
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const USER_BIRTH_YEAR = 2002;
const CURRENT_YEAR = new Date().getFullYear();
async function parseAgeInfo(ageInfoText) {
    if (!ageInfoText.trim())
        return { birthYear: null, cleanedMemo: ageInfoText };
    const prompt = `
The user is currently migrating a database. 
The current year is ${CURRENT_YEAR}. 
The user was born in ${USER_BIRTH_YEAR}.

Given the following text from a "memo" field, extract the birth year if age/age-difference information is present, and return a cleaned version of the memo with that specific age/age-difference information removed.

Text: "${ageInfoText}"

Rules for birth year:
- If the text says they are "X歳" (X years old), birthYear = current year - X.
- If the text says they are "Xつ上" or "X個上", birthYear = user_birth_year - X.
- If the text says they are "Xつ下" or "X個下", birthYear = user_birth_year + X.
- If no clear age info, return null for birthYear.

Rules for cleanedMemo:
- Remove the exact phrase or clause that mentions the age/age-difference. 
- Try to keep the rest of the memo intact. Fix punctuation if necessary (e.g., removing trailing slashes or commas if left hanging).
- If the entire memo is just age info, return an empty string.

You MUST respond with a valid JSON object ONLY:
{"birthYear": 1999, "cleanedMemo": "Remaining memo text..."} or {"birthYear": null, "cleanedMemo": "Original text"}
`;
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: { responseMimeType: "application/json" },
        });
        if (!response.text)
            return { birthYear: null, cleanedMemo: ageInfoText };
        const json = JSON.parse(response.text);
        return {
            birthYear: typeof json.birthYear === "number" ? json.birthYear : null,
            cleanedMemo: typeof json.cleanedMemo === "string" ? json.cleanedMemo : ageInfoText
        };
    }
    catch (error) {
        console.error("Gemini parse error:", error);
        return { birthYear: null, cleanedMemo: ageInfoText };
    }
}
async function run() {
    console.log("Fetching people...");
    const { data: people, error } = await supabase.from('people').select('*');
    if (error) {
        console.error("Error fetching people:", error);
        return;
    }
    const ageKeywords = ['下', '上', '差', '歳'];
    for (const person of people || []) {
        if (person.memo && ageKeywords.some(kw => { var _a; return (_a = person.memo) === null || _a === void 0 ? void 0 : _a.includes(kw); })) {
            console.log(`\nProcessing: ${person.name} (${person.memo.replace(/\n/g, ' ')})`);
            const { birthYear, cleanedMemo } = await parseAgeInfo(person.memo);
            if (birthYear !== null || cleanedMemo !== person.memo) {
                const updateData = { memo: cleanedMemo || null };
                if (birthYear !== null) {
                    updateData.birth_year = birthYear;
                }
                console.log(`  -> New birth_year: ${birthYear}, New memo: ${cleanedMemo}`);
                const { error: updateError } = await supabase
                    .from('people')
                    .update(updateData)
                    .eq('id', person.id);
                if (updateError) {
                    console.error(`  -> Failed to update ${person.name}:`, updateError);
                }
                else {
                    console.log(`  -> Updated ${person.name} successfully.`);
                }
            }
            else {
                console.log(`  -> No changes needed for ${person.name}.`);
            }
        }
    }
    console.log("\nMigration completed.");
}
run();
