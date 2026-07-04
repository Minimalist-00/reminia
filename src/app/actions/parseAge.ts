"use server";

import { GoogleGenAI, Type, Schema } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function parseAgeInfo(
  ageInfoText: string
): Promise<{ birthDate: string | null, birthMonthDay: string | null, ageDifference: number | null }> {
  if (!ageInfoText.trim()) {
    return { birthDate: null, birthMonthDay: null, ageDifference: null };
  }

  const userBirthDateStr = process.env.NEXT_PUBLIC_USER_BIRTH_DATE || "2002-12-02";
  const userBirthDate = new Date(userBirthDateStr);
  const today = new Date();
  
  let userAge = today.getFullYear() - userBirthDate.getFullYear();
  const m = today.getMonth() - userBirthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < userBirthDate.getDate())) {
    userAge--;
  }

  const currentYear = today.getFullYear();
  const userBirthYear = userBirthDate.getFullYear();

  const prompt = `
You are an assistant that extracts birth date and age difference from natural language string.
The user is currently adding a person they met. 
The current year is ${currentYear}. 
The user was born in ${userBirthDateStr} and is currently exactly ${userAge} years old.

Given the following text describing the other person's age or age difference, extract their exact birth date, birth month and day, and age difference compared to the user.
Text: "${ageInfoText}"

Rules:
- birthDate (string, YYYY-MM-DD format): Set if the exact year, month, and day are known (e.g., "2000年12月5日生まれ" -> "2000-12-05").
- birthMonthDay (string, MM-DD format): Set if only the month and day are known (e.g., "12月5日" -> "12-05", "12/05" -> "12-05").
- ageDifference (number): The age difference. Positive means they are older than the user. Negative means younger. 
  - If text says they are "X歳" (X years old), ageDifference = X - ${userAge}.
  - If text says they are "X歳年上" (X years older), ageDifference = X.
  - If text says they are "X歳年下" (X years younger), ageDifference = -X.
  - If text says they are "同い年" (same age), ageDifference = 0.
- If you cannot determine a value for a field, return null for that field.

You MUST respond with a valid JSON object ONLY, in this exact format:
{
  "birthDate": "2000-12-05",
  "birthMonthDay": "12-05",
  "ageDifference": 2
}
`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            birthDate: { type: Type.STRING, nullable: true },
            birthMonthDay: { type: Type.STRING, nullable: true },
            ageDifference: { type: Type.INTEGER, nullable: true },
          },
        },
      },
    });

    const responseText = response.text;
    if (!responseText) {
      return { birthDate: null, birthMonthDay: null, ageDifference: null };
    }

    const json = JSON.parse(responseText);
    return {
      birthDate: typeof json.birthDate === "string" ? json.birthDate : null,
      birthMonthDay: typeof json.birthMonthDay === "string" ? json.birthMonthDay : null,
      ageDifference: typeof json.ageDifference === "number" ? json.ageDifference : null,
    };
  } catch (error) {
    console.error("Failed to parse age info with Gemini:", error);
    return { birthDate: null, birthMonthDay: null, ageDifference: null };
  }
}
