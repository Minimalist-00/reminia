"use server";

import { GoogleGenAI, Type, Schema } from "@google/genai";
import { Database } from '@/types/database.types';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

type ClosenessLevel = Database['public']['Enums']['closeness_level'];
type GenderType = Database['public']['Enums']['gender_type'];

export interface ParsedPersonInfo {
  name: string;
  tags: string[];
  closeness: ClosenessLevel | 'none';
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

Extract the following information from the text:
1. name: The name of the person. If not found, use an empty string.
2. tags: An array of strings representing tags or contexts of how they met (e.g., "ハッカソン", "留学", "カフェ"). Keep tags concise.
3. closeness: The user's desired closeness level with the person. Choose ONE from:
   - "none": if they have no intention of contacting them.
   - "level_1": if they are just connected / acquaintances.
   - "level_2": if they would like to meet them if there is a chance.
   - "level_3": if they strongly want to meet them again.
   - "special": if they are someone very special.
   (Default to "none" if unclear).
4. country_code: A 2-letter ISO country code (e.g., "JP", "US") representing the person's nationality or where they are from. Default to "JP" if Japanese or unclear.
5. met_at: The date they met in YYYY-MM-DD format. Use an empty string if not mentioned. (Assume today is ${new Date().toISOString().split('T')[0]} if words like "昨日" or "今日" are used).
6. gender: The person's gender. Choose ONE from "male", "female", "other", or "" (empty string) if unknown.
7. contact_modes: An array of strings representing how they exchanged contacts (e.g., "LINE", "Instagram", "X", "Facebook").
8. ageInfoText: Any text describing their age, birth year, or age difference (e.g., "22歳", "同い年", "2個上"). If none, use an empty string.
9. memo: Any remaining details, context, or notes that don't fit into the other specific fields.

Text: "${text}"

You MUST respond with a valid JSON object.
`;

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      name: { type: Type.STRING },
      tags: { type: Type.ARRAY, items: { type: Type.STRING } },
      closeness: { 
        type: Type.STRING, 
        enum: ["none", "level_1", "level_2", "level_3", "special"] 
      },
      country_code: { type: Type.STRING },
      met_at: { type: Type.STRING },
      gender: { 
        type: Type.STRING, 
        enum: ["", "male", "female", "other"] 
      },
      contact_modes: { type: Type.ARRAY, items: { type: Type.STRING } },
      ageInfoText: { type: Type.STRING },
      memo: { type: Type.STRING },
    },
    required: ["name", "tags", "closeness", "country_code", "met_at", "gender", "contact_modes", "ageInfoText", "memo"],
  };

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    });

    const responseText = response.text;
    if (!responseText) {
      return null;
    }

    const json = JSON.parse(responseText) as ParsedPersonInfo;
    return json;
  } catch (error) {
    console.error("Failed to parse person info with Gemini:", error);
    return null;
  }
}
