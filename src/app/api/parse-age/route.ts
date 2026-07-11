import { NextResponse } from 'next/server';
import { GoogleGenAI, Type, Schema } from "@google/genai";
import { createClient } from "@/utils/supabase/server";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function getUserBirthDateStr(supabase: any): Promise<string | null> {
  try {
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
    // Fallback
  }
  return null;
}

export async function POST(req: Request) {
  try {
    const { personId, ageRawText } = await req.json();
    if (!personId || !ageRawText) {
      return NextResponse.json({ error: 'Missing personId or ageRawText' }, { status: 400 });
    }

    const supabase = await createClient();
    
    // We can immediately respond to the client to avoid blocking the UI.
    // However, in serverless environments like Vercel, background tasks might be killed 
    // if the response is returned. Vercel's Edge/Serverless functions usually terminate 
    // when the response is sent. 
    // For standard Next.js (Node.js runtime), this might work, but to be safe, 
    // we process it quickly and then respond. Gemini Flash takes ~1 second.
    // Since the client uses fire-and-forget (no await), returning after 1s is fine.

    const userBirthDateStr = await getUserBirthDateStr(supabase);
    const today = new Date();
    const currentYear = today.getFullYear();
    
    let userAge: number | null = null;
    if (userBirthDateStr) {
      const userBirthDate = new Date(userBirthDateStr);
      userAge = today.getFullYear() - userBirthDate.getFullYear();
      const m = today.getMonth() - userBirthDate.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < userBirthDate.getDate())) {
        userAge--;
      }
    }

    const prompt = `
You are an assistant that extracts birth date, age, age difference, and memo from a natural language string.
The user is currently adding a person they met. 
The current year is ${currentYear}. 
${userBirthDateStr ? `The user was born in ${userBirthDateStr} and is currently exactly ${userAge} years old.` : `The user's own birth date is unknown, so you CANNOT calculate ageDifference.`}

CRITICAL INSTRUCTION: Output all extracted information (especially ageMemo) in the SAME LANGUAGE as the original text. If the input is in English, output in English. If the input is in Japanese, output in Japanese. Do not translate the text into Japanese if the input is in English.

Given the following text describing the other person's age or age difference, extract their exact birth date, birth month and day, age difference compared to the user, the age at the time (ageAtEncounter), and any remaining context as ageMemo.
Text: "${ageRawText}"

Rules:
- birthDate (string, YYYY-MM-DD): ONLY set this if the exact year, month, and day are explicitly known. Do NOT estimate or guess the date (e.g., do not use "-01-01" if only the age is known).
- birthMonthDay (string, MM-DD): Month and day if known.
- ageDifference (number): Positive means they are older than the user. Negative means younger. 0 means same age. If user's age is unknown, set to null.
- ageAtEncounter (number): The exact age mentioned in the text (e.g. "25歳" -> 25).
- ageMemo (string): Any remaining context or nuance (e.g. "たしか同い年の紹介", "アラサーくらい", "見た目は若い"). If everything was parsed perfectly into numbers and there is no extra nuance, you can leave it empty.

Respond with a valid JSON object only.
`;

    const schema: Schema = {
      type: Type.OBJECT,
      properties: {
        birthDate: { type: Type.STRING, nullable: true },
        birthMonthDay: { type: Type.STRING, nullable: true },
        ageDifference: { type: Type.INTEGER, nullable: true },
        ageAtEncounter: { type: Type.INTEGER, nullable: true },
        ageMemo: { type: Type.STRING, nullable: true },
      },
    };

    const response = await ai.models.generateContent({
      model: "gemini-flash-lite-latest",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    });

    const responseText = response.text;
    if (responseText) {
      const json = JSON.parse(responseText);
      
      const updateData = {
        birth_date: json.birthDate || null,
        birth_month_day: json.birthMonthDay || null,
        age_difference: json.ageDifference !== undefined ? json.ageDifference : null,
        age_at_encounter: json.ageAtEncounter !== undefined ? json.ageAtEncounter : null,
        age_memo: json.ageMemo || null,
        age_updated_at: new Date().toISOString()
      };

      const { error } = await supabase
        .from('people')
        .update(updateData)
        .eq('id', personId);

      if (error) {
        console.error("Supabase update error:", error);
        return NextResponse.json({ error: 'Failed to update database' }, { status: 500 });
      }
      
      return NextResponse.json({ success: true, parsed: updateData });
    }

    return NextResponse.json({ error: 'Failed to parse' }, { status: 500 });
  } catch (error) {
    console.error("API error:", error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
