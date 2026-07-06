"use server";

import { GoogleGenAI, Type, Schema } from "@google/genai";
import { Database } from '@/types/database.types';
import { createClient } from "@/utils/supabase/server";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

type ClosenessLevel = Database['public']['Enums']['closeness_level'];
type GenderType = Database['public']['Enums']['gender_type'];

export interface BulkParsedPerson {
  name: string;
  country_code: string;
  closeness: ClosenessLevel;
  gender: GenderType | '';
  birth_year: number | null;
  memo: string;
}

async function getUserBirthDateStr(): Promise<string | null> {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase
        .from("profiles")
        .select("birth_date")
        .eq("id", user.id)
        .maybeSingle();
      if (data?.birth_date) return data.birth_date;
    }
  } catch {
    // フォールバック
  }
  return null;
}

export async function parsePeopleBulk(
  text: string
): Promise<BulkParsedPerson[]> {
  if (!text.trim()) {
    return [];
  }

  const userBirthDateStr = await getUserBirthDateStr();
  const currentYear = new Date().getFullYear();

  let userBirthYearPrompt = "";
  let birthYearCalculationRules = "";

  if (userBirthDateStr) {
    const userBirthDate = new Date(userBirthDateStr);
    const userBirthYear = userBirthDate.getFullYear();
    userBirthYearPrompt = `The user was born in ${userBirthYear}.`;
    birthYearCalculationRules = `
   - If text says "Xつ上", "X個上", "X歳年上", birth_year = user_birth_year - X.
   - If text says "Xつ下", "X個下", "X歳年下", birth_year = user_birth_year + X.
`;
  } else {
    userBirthYearPrompt = `The user's birth year is unknown.`;
    birthYearCalculationRules = `
   - Since the user's birth year is unknown, you CANNOT calculate the birth year from relative terms (e.g. "Xつ上", "Xつ下", "年上", "年下"). In those cases, set birth_year to null.
`;
  }

  const prompt = `
You are an assistant that extracts multiple people's information from a natural language text list.
The user is writing down a list of people they met, using various shorthands, symbols, and descriptions.
The current year is ${currentYear}. 
${userBirthYearPrompt}

For each person identified in the text, extract:
1. name: The name of the person.
2. country_code: A 2-letter ISO country code (e.g., "JP", "TW", "PH", "SA", "KR", "VN", "OM"). Try to infer from flag emojis (🇯🇵->JP, 🇹🇼->TW, 🇵🇭->PH, 🇸🇦->SA, 🇴🇲->OM, 🇰🇷->KR, 🇻🇳->VN) or name/context. Default to "JP" if unclear.
3. closeness: The closeness level. Map it as:
   - ☆ or ★ or 1 star -> "level_1"
   - ☆☆ or ★★ or 2 stars -> "level_2"
   - ☆☆☆ or ★★★ or 3 stars -> "level_3"
   - "特別な存在" or similar -> "special"
   - No stars or "星なし" -> "none"
4. gender: The person's gender. Choose from "male", "female", "other", or "unknown". Try to infer from names, context, or explicit mentions like "男性", "女性", "男", "女", "guy", "girl".
5. birth_year: Calculate their birth year as an integer if age or age difference info is present.
   - If text says "X歳" (X years old), birth_year = current year - X.
${birthYearCalculationRules}   - If no age info, output null.
6. memo: Remaining description or notes (exclude the star symbols, age/age-difference info, gender words, and flag emojis). Clean it up (e.g., remove leading/trailing slashes, commas, and adjust spacing). MUST preserve any intentional line breaks from the original text. You MUST represent these line breaks as the literal string "\\n" (a backslash followed by the letter n) in the JSON output.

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
        birth_year: { type: Type.INTEGER, nullable: true },
        memo: { type: Type.STRING },
      },
      required: ["name", "country_code", "closeness", "gender", "birth_year", "memo"],
    }
  };

  try {
    const response = await ai.models.generateContent({
      model: "gemini-flash-lite-latest",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    });

    const responseText = response.text;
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
