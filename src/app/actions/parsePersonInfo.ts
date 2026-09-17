"use server";

import { GoogleGenAI, Type, Schema } from "@google/genai";
import { Database } from '@/types/database.types';
import { generateContentWithCacheAndLimit } from "@/utils/aiClient";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

type ClosenessLevel = Database['public']['Enums']['closeness_level'];
type GenderType = Database['public']['Enums']['gender_type'];

export interface ParsedPersonInfo {
  name: string;
  country_code: string;
  met_at: string;
  gender: GenderType | '';
  contact_modes: string[];
  ageInfoText: string;
  memo: string;
}

export async function parsePersonInfo(
  text: string
): Promise<ParsedPersonInfo | null> {
  if (!text.trim()) {
    return null;
  }

  const prompt = `
You are an assistant that extracts person information from a natural language text.
The user is writing down notes about a person they met, likely from a voice transcription.

CRITICAL INSTRUCTION: Output all extracted information in the SAME LANGUAGE as the original text. If the input is in English, output in English. If the input is in Japanese, output in Japanese. Do not translate the text into Japanese if the input is in English.

Extract the following information from the text:
1. name: The name of the person. If not found, use an empty string.
2. country_code: A 2-letter ISO country code (e.g., "JP", "US") representing the person's nationality or where they are from. If not explicitly mentioned or clearly inferable, use an empty string "". DO NOT default to any specific country.
3. met_at: When they met. Format this cleanly and concisely so it fits in a form input. Adapt the language to the input (e.g., Japanese: "2024年", "2023年夏"; English: "2024", "Summer 2023", "10 years ago"). Avoid long conversational sentences. If not mentioned, use an empty string. (Assume today is ${new Date().toISOString().split('T')[0]} if words like "昨日", "今日", "yesterday", or "today" are used).
4. gender: The person's gender. Choose ONE from "male", "female", "other", or "unknown" if unknown.
5. contact_modes: An array of strings representing how they exchanged contacts (e.g., "LINE", "Instagram", "X", "Facebook").
6. ageInfoText: Their age, birth date, or age difference. Format this cleanly so it matches typical age inputs. Adapt the language to the input (e.g., Japanese: "22歳", "3歳年上", "同い年"; English: "22 years old", "3 years older", "Same age"). Avoid long conversational sentences. If none, use an empty string.
7. memo: Any remaining details, context, or notes that don't fit into the other specific fields. MUST be in the same language as the original text. MUST preserve any intentional line breaks from the original text. You MUST represent these line breaks as the literal string "\\n" (a backslash followed by the letter n) in the JSON output.

Text: "${text}"

You MUST respond with a valid JSON object.
`;

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      name: { type: Type.STRING },
      country_code: { type: Type.STRING },
      met_at: { type: Type.STRING },
      gender: { 
        type: Type.STRING, 
        enum: ["unknown", "male", "female", "other"] 
      },
      contact_modes: { type: Type.ARRAY, items: { type: Type.STRING } },
      ageInfoText: { type: Type.STRING },
      memo: { type: Type.STRING },
    },
    required: ["name", "country_code", "met_at", "gender", "contact_modes", "ageInfoText", "memo"],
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
      return null;
    }

    const rawJson = JSON.parse(responseText) as Record<string, any>;
    
    // "unknown" を空文字に戻す
    if (rawJson.gender === "unknown") {
      rawJson.gender = "";
    }
    
    // AIがリテラルの \n として返してきた場合、実際の改行に変換する
    if (typeof rawJson.memo === 'string') {
      rawJson.memo = rawJson.memo.replace(/\\n/g, '\n');
    }
    
    return rawJson as ParsedPersonInfo;
  } catch (error) {
    console.error("Failed to parse person info with Gemini:", error);
    return null;
  }
}
