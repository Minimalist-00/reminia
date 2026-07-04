"use server";

import { GoogleGenAI, Type, Schema } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function parseAgeInfo(
  ageInfoText: string
): Promise<{ birthYear: number | null }> {
  if (!ageInfoText.trim()) {
    return { birthYear: null };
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
You are an assistant that extracts the exact birth year from a natural language string.
The user is currently adding a person they met. 
The current year is ${currentYear}. 
The user was born in ${userBirthYear} and is currently exactly ${userAge} years old.

Given the following text describing the other person's age or age difference, calculate their birth year.
Text: "${ageInfoText}"

Rules:
- If the text says they are "X歳" (X years old), birth_year = current year - X.
- If the text says they are "X歳年上" (X years older than user), birth_year = user_birth_year - X.
- If the text says they are "X歳年下" (X years younger than user), birth_year = user_birth_year + X.
- If the text explicitly states a year like "1999年生まれ", birth_year = 1999.
- If you cannot determine the birth year, return null.

You MUST respond with a valid JSON object ONLY, in this exact format:
{
  "birthYear": 1999
}
If you cannot determine the birth year, return:
{
  "birthYear": null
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
            birthYear: { type: Type.INTEGER, nullable: true },
          },
        },
      },
    });

    const responseText = response.text;
    if (!responseText) {
      return { birthYear: null };
    }

    const json = JSON.parse(responseText);
    return { birthYear: typeof json.birthYear === "number" ? json.birthYear : null };
  } catch (error) {
    console.error("Failed to parse age info with Gemini:", error);
    return { birthYear: null };
  }
}
