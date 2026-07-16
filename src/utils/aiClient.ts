import { GoogleGenAI, GenerateContentParameters } from "@google/genai";
import { createClient } from "@/utils/supabase/server";
import crypto from "crypto";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const MAX_DAILY_REQUESTS = 50;

/**
 * AIによる生成を、キャッシュおよびレートリミットを挟んで実行します。
 */
export async function generateContentWithCacheAndLimit(params: GenerateContentParameters): Promise<string | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("User not authenticated");
  }

  // 1. Generate Prompt Hash
  // params全体をハッシュ化することで、プロンプト文やスキーマの変更にも対応
  const hash = crypto.createHash("sha256");
  hash.update(JSON.stringify(params));
  const promptHash = hash.digest("hex");

  // 2. Check Cache
  const { data: cacheData, error: cacheError } = await supabase
    .from("ai_api_cache")
    .select("response_text")
    .eq("prompt_hash", promptHash)
    .maybeSingle();

  if (cacheData && cacheData.response_text) {
    console.log(`[AI Cache Hit] ${promptHash}`);
    return cacheData.response_text;
  }

  // 3. Check Rate Limit
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count, error: countError } = await supabase
    .from("ai_usage_logs")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id)
    .gte("created_at", oneDayAgo);

  if (count !== null && count >= MAX_DAILY_REQUESTS) {
    console.warn(`[AI Rate Limit Exceeded] user: ${user.id}, count: ${count}`);
    return null; // 制限超過時はnullを返し、フォールバックさせる
  }

  // 4. Call AI
  const response = await ai.models.generateContent(params);
  const responseText = response.text;

  if (responseText) {
    // 5. Store Cache
    // 競合エラー（一意制約違反）を無視してキャッシュを挿入
    await supabase.from("ai_api_cache").upsert({
      prompt_hash: promptHash,
      response_text: responseText,
    }, { onConflict: 'prompt_hash' });

    // 6. Record Usage
    await supabase.from("ai_usage_logs").insert({
      user_id: user.id,
    });
  }

  return responseText ?? null;
}
