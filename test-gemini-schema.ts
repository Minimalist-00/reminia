import { GoogleGenAI, Type, Schema } from "@google/genai";
import * as dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function testModelSchema(modelName: string) {
  const start = Date.now();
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

  const prompt = `
You are an assistant that extracts person information from a natural language text.
The user is writing down notes about a person they met, likely from a voice transcription.

Extract the following information from the text:
1. name: The name of the person. If not found, use an empty string.
2. country_code: A 2-letter ISO country code (e.g., "JP", "US") representing the person's nationality or where they are from. Default to "JP" if Japanese or unclear.
3. met_at: When they met. Format this cleanly and concisely so it fits in a form input (e.g., "2024年", "2023年夏", "20歳の時", "10年前", "2024-05-10"). Avoid long conversational sentences. If not mentioned, use an empty string. (Assume today is 2026-07-06 if words like "昨日" or "今日" are used).
4. gender: The person's gender. Choose ONE from "male", "female", "other", or "unknown" if unknown.
5. contact_modes: An array of strings representing how they exchanged contacts (e.g., "LINE", "Instagram", "X", "Facebook").
6. ageInfoText: Their age, birth date, or age difference. Format this cleanly so it matches typical age inputs (e.g., "22歳", "3歳年上", "3歳年下", "同い年", "2000年12月5日生まれ", "12月5日生"). Avoid long conversational sentences. If none, use an empty string.
7. memo: Any remaining details, context, or notes that don't fit into the other specific fields. MUST preserve any intentional line breaks (\n) from the original text.

Text: "昨日、ハッカソンで山田太郎さんと出会った。連絡先はLINEで交換した。年は22歳でアメリカ出身。またぜひ会いたい！"

You MUST respond with a valid JSON object.
`;

  try {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    });
    console.log(`${modelName}: ${Date.now() - start}ms`);
    console.log(response.text);
  } catch (error: any) {
    console.log(`${modelName} ERROR: ${error.message}`);
  }
}

async function main() {
  await testModelSchema("gemini-2.5-flash");
  await testModelSchema("gemini-3.1-flash-lite");
  await testModelSchema("gemini-flash-lite-latest");
}

main();
