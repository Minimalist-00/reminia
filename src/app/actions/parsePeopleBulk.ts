"use server";

import { GoogleGenAI, Type, Schema } from "@google/genai";
import { Database } from '@/types/database.types';
import { generateContentWithCacheAndLimit } from "@/utils/aiClient";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

type ClosenessLevel = Database['public']['Enums']['closeness_level'];
type GenderType = Database['public']['Enums']['gender_type'];

export interface BulkParsedPerson {
  name: string;
  country_code: string;
  closeness: ClosenessLevel;
  gender: GenderType | '';
  met_at: string;
  contact_modes: string[];
  ageInfoText: string;
  memo: string;
}

export async function parsePeopleBulk(
  text: string
): Promise<BulkParsedPerson[]> {
  if (!text.trim()) {
    return [];
  }

  const prompt = `
You are an assistant that extracts multiple people's information from a natural language text list.
The user is writing down a list of people they met, using various shorthands, symbols, and descriptions.

CRITICAL INSTRUCTION: You MUST return the array of people in the EXACT same order as they appear in the provided text, from top to bottom.

CRITICAL INSTRUCTION: Output all extracted information in the SAME LANGUAGE as the original text. If the input is in English, output in English. If the input is in Japanese, output in Japanese. Do not translate the text into Japanese if the input is in English.

For each person identified in the text, extract:
1. name: The name of the person.
2. country_code: A 2-letter ISO country code (e.g., "JP", "TW", "PH", "SA", "KR", "VN", "OM"). Try to infer from flag emojis (🇯🇵->JP, 🇹🇼->TW, 🇵🇭->PH, 🇸🇦->SA, 🇴🇲->OM, 🇰🇷->KR, 🇻🇳->VN) or explicit mentions in the text. If not explicitly mentioned or clearly inferable, use an empty string "". DO NOT default to any specific country.
3. closeness: The closeness level. Map it as:
   - ☆ or ★ or 1 star -> "level_1"
   - ☆☆ or ★★ or 2 stars -> "level_2"
   - ☆☆☆ or ★★★ or 3 stars -> "level_3"
   - "特別な存在" or "special" or similar -> "special"
   - No stars or "星なし" or "no star" -> "none"
4. gender: The person's gender. Choose from "male", "female", "other", or "unknown". Try to infer from names, context, or explicit mentions like "男性", "女性", "男", "女", "guy", "girl".
5. met_at: When they met. Format this cleanly and concisely so it fits in a form input. Adapt the language to the input (e.g., Japanese: "2024年", "2023年夏"; English: "2024", "Summer 2023", "10 years ago"). Avoid long conversational sentences. If not mentioned, use an empty string. (Assume today is ${new Date().toISOString().split('T')[0]} if words like "昨日", "今日", "yesterday", or "today" are used).
6. contact_modes: An array of strings representing how they exchanged contacts (e.g., "LINE", "Instagram", "X", "Facebook").
7. ageInfoText: Their age, birth date, or age difference. Format this cleanly so it matches typical age inputs. Adapt the language to the input (e.g., Japanese: "22歳", "3歳年上", "同い年"; English: "22 years old", "3 years older", "Same age"). Avoid long conversational sentences. If none, use an empty string.
8. memo: Remaining description or notes (exclude the star symbols, age/age-difference info, gender words, and flag emojis). Clean it up (e.g., remove leading/trailing slashes, commas, and adjust spacing). MUST be in the same language as the original text. MUST preserve any intentional line breaks from the original text. You MUST represent these line breaks as the literal string "\\n" (a backslash followed by the letter n) in the JSON output.

Text:
"${text}"

You MUST respond with a valid JSON array of objects.
`;

  const schema: Schema = {
    type: Type.ARRAY,
    items: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING },
        country_code: { type: Type.STRING },
        closeness: { 
          type: Type.STRING,
          enum: ["none", "level_1", "level_2", "level_3", "special"]
        },
        gender: { 
          type: Type.STRING, 
          enum: ["unknown", "male", "female", "other"] 
        },
        met_at: { type: Type.STRING },
        contact_modes: { type: Type.ARRAY, items: { type: Type.STRING } },
        ageInfoText: { type: Type.STRING },
        memo: { type: Type.STRING },
      },
      required: ["name", "country_code", "closeness", "gender", "met_at", "contact_modes", "ageInfoText", "memo"],
    }
  };

  try {
    const responseText = await generateContentWithCacheAndLimit({
      model: "gemini-flash-lite-latest",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    });

    if (!responseText) {
      return [];
    }

    const parsed = JSON.parse(responseText) as any[];
    return parsed.map(item => {
      if (item.gender === "unknown") {
        item.gender = "";
      }
      if (typeof item.memo === 'string') {
        item.memo = item.memo.replace(/\\n/g, '\n');
      }
      return item as BulkParsedPerson;
    });
  } catch (error) {
    console.error("Failed to parse people bulk with Gemini:", error);
    return [];
  }
}
