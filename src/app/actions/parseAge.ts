"use server";

import { GoogleGenAI, Type, Schema } from "@google/genai";
import { createClient } from "@/utils/supabase/server";
import { generateContentWithCacheAndLimit } from "@/utils/aiClient";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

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

export async function parseAgeInfo(
  ageInfoText: string
): Promise<{ birthDate: string | null, birthMonthDay: string | null, ageDifference: number | null }> {
  if (!ageInfoText.trim()) {
    return { birthDate: null, birthMonthDay: null, ageDifference: null };
  }

  const userBirthDateStr = await getUserBirthDateStr();
  const today = new Date();
  const currentYear = today.getFullYear();
  
  let userAge: number | null = null;
  if (userBirthDateStr) {
    const userBirthDate = new Date(userBirthDateStr.replace(/-/g, '/'));
    userAge = today.getFullYear() - userBirthDate.getFullYear();
    const m = today.getMonth() - userBirthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < userBirthDate.getDate())) {
      userAge--;
    }
  }

  // Fast local parsing for common simple formats
  let t = ageInfoText.trim()
    .replace(/[０-９]/g, (s) => String.fromCharCode(s.charCodeAt(0) - 0xFEE0))
    .toLowerCase()
    .replace(/\s+/g, '');

  const noise = /(くらい|ぐらい|ほど|だいたい|約|おそらく|たぶん)/g;
  t = t.replace(noise, '');

  // 同い年
  if (/^(同い年|タメ|ため|同じ年|同じ歳|同じ才|おない年|おないどし|同級生|同いどし|±0)$/.test(t)) {
    return { birthDate: null, birthMonthDay: null, ageDifference: 0 };
  }

  // 年上
  let m = t.match(/^(\+|＋)?(\d+)(歳|才|つ|個|コ|こ)?(年上|上|うえ)$/);
  if (!m) m = t.match(/^(\+|＋)(\d+)(歳|才)?$/);
  if (m) {
    return { birthDate: null, birthMonthDay: null, ageDifference: parseInt(m[2], 10) };
  }

  // 年下
  m = t.match(/^(\-|−)?(\d+)(歳|才|つ|個|コ|こ)?(年下|下|した)$/);
  if (!m) m = t.match(/^(\-|−)(\d+)(歳|才)?$/);
  if (m) {
    return { birthDate: null, birthMonthDay: null, ageDifference: -parseInt(m[2], 10) };
  }

  // X歳
  m = t.match(/^(\d+)(歳|才|さい)$/);
  if (!m) m = t.match(/^(\d+)$/);
  if (m) {
    const num = parseInt(m[1], 10);
    if (num > 0 && num < 150) {
      if (userAge !== null) {
        return { birthDate: null, birthMonthDay: null, ageDifference: num - userAge };
      } else {
        return { birthDate: `${currentYear - num}-01-01`, birthMonthDay: null, ageDifference: null };
      }
    }
  }

  const convertEraToYear = (era: string | undefined, yearStr: string): number => {
    let y = parseInt(yearStr === '元' ? '1' : yearStr, 10);
    if (era === '昭和' || era === 's') return 1925 + y;
    if (era === '平成' || era === 'h') return 1988 + y;
    if (era === '令和' || era === 'r') return 2018 + y;
    return y;
  };

  // YYYY年MM月DD日
  m = t.match(/^(昭和|平成|令和|s|h|r)?(\d{2,4}|元)[年/.-](\d{1,2})[月/.-](\d{1,2})日?(生|生まれ)?$/);
  if (m) {
    const y = m[1] ? convertEraToYear(m[1], m[2]) : parseInt(m[2], 10);
    if (y > 1900 && y <= currentYear) {
      return { 
        birthDate: `${y}-${m[3].padStart(2, '0')}-${m[4].padStart(2, '0')}`, 
        birthMonthDay: `${m[3].padStart(2, '0')}-${m[4].padStart(2, '0')}`, 
        ageDifference: null 
      };
    }
  }

  // YYYY年MM月
  m = t.match(/^(昭和|平成|令和|s|h|r)?(\d{2,4}|元)[年/.-](\d{1,2})月?(生|生まれ)?$/);
  if (m) {
    const y = m[1] ? convertEraToYear(m[1], m[2]) : parseInt(m[2], 10);
    if (y > 1900 && y <= currentYear) {
      return { 
        birthDate: `${y}-${m[3].padStart(2, '0')}-01`, 
        birthMonthDay: `${m[3].padStart(2, '0')}-01`, 
        ageDifference: null 
      };
    }
  }

  // YYYY年
  m = t.match(/^(昭和|平成|令和|s|h|r)?(\d{2,4}|元)年(生|生まれ)?$/);
  if (m) {
    const y = m[1] ? convertEraToYear(m[1], m[2]) : parseInt(m[2], 10);
    if (y > 1900 && y <= currentYear) {
      return { 
        birthDate: `${y}-01-01`, 
        birthMonthDay: null, 
        ageDifference: null 
      };
    }
  }

  // MM月DD日
  m = t.match(/^(\d{1,2})[月/.-](\d{1,2})日?(生|生まれ)?$/);
  if (m) {
    const month = parseInt(m[1], 10);
    const day = parseInt(m[2], 10);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return { 
        birthDate: null, 
        birthMonthDay: `${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`, 
        ageDifference: null 
      };
    }
  }

  // XX代
  m = t.match(/^(\d{2})代(前半|半ば|後半)?$/);
  if (m) {
    const decade = parseInt(m[1], 10);
    let estAge = decade + 5;
    if (m[2] === '前半') estAge = decade + 2;
    if (m[2] === '後半') estAge = decade + 8;
    
    if (userAge !== null) {
      return { birthDate: null, birthMonthDay: null, ageDifference: estAge - userAge };
    } else {
      return { birthDate: `${currentYear - estAge}-01-01`, birthMonthDay: null, ageDifference: null };
    }
  }

  // Fallback to Gemini for complex strings
  let prompt = "";
  if (userBirthDateStr && userAge !== null) {
    prompt = `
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
  } else {
    prompt = `
You are an assistant that extracts birth date and age difference from natural language string.
The user is currently adding a person they met. 
The current year is ${currentYear}. 
The user's own birth date is unknown, so you CANNOT calculate ageDifference. ALWAYS set ageDifference to null.

Given the following text describing the other person's age, extract their exact birth date, or birth month and day.
Text: "${ageInfoText}"

Rules:
- birthDate (string, YYYY-MM-DD format): Set if the exact year, month, and day are known (e.g., "2000年12月5日生まれ" -> "2000-12-05").
  - Note: If only "X歳" (X years old) is mentioned, you can set birthDate to (currentYear - X)-01-01 (estimate) or leave it null. Let's set birthDate as (currentYear - X)-01-01 if they specify "X歳".
- birthMonthDay (string, MM-DD format): Set if only the month and day are known (e.g., "12月5日" -> "12-05", "12/05" -> "12-05").
- ageDifference (number): ALWAYS set to null because the user's birth date is unknown.
- If you cannot determine a value for a field, return null for that field.

You MUST respond with a valid JSON object ONLY, in this exact format:
{
  "birthDate": "2000-12-05",
  "birthMonthDay": "12-05",
  "ageDifference": null
}
`;
  }

  try {
    const responseText = await generateContentWithCacheAndLimit({
      model: "gemini-flash-lite-latest",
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
