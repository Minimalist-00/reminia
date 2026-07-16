-- AI API response cache
CREATE TABLE ai_api_cache (
  prompt_hash TEXT PRIMARY KEY,
  response_text TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on ai_api_cache
ALTER TABLE ai_api_cache ENABLE ROW LEVEL SECURITY;

-- Allow read access for authenticated users (since hashes are practically unguessable)
CREATE POLICY "Enable read access for all authenticated users"
  ON ai_api_cache FOR SELECT TO authenticated USING (true);

-- Allow insert access for authenticated users
CREATE POLICY "Enable insert for authenticated users"
  ON ai_api_cache FOR INSERT TO authenticated WITH CHECK (true);

-- AI Usage logs for rate limiting
CREATE TABLE ai_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on ai_usage_logs
ALTER TABLE ai_usage_logs ENABLE ROW LEVEL SECURITY;

-- Allow read for users based on user_id
CREATE POLICY "Enable read access for users based on user_id"
  ON ai_usage_logs FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- Allow insert for users based on user_id
CREATE POLICY "Enable insert for users based on user_id"
  ON ai_usage_logs FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
