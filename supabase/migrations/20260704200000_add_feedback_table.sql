-- Create feedback table
CREATE TABLE IF NOT EXISTS public.feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('evaluation', 'request')),
  rating integer CHECK (rating BETWEEN 1 AND 5),
  content text NOT NULL,
  image_urls text[] DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

-- Create Policies
CREATE POLICY "Users can insert their own feedback"
  ON public.feedback FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own feedback"
  ON public.feedback FOR SELECT
  USING (auth.uid() = user_id);

-- Create Storage Bucket for feedback images
INSERT INTO storage.buckets (id, name, public) 
VALUES ('feedback_images', 'feedback_images', false)
ON CONFLICT (id) DO NOTHING;

-- Storage Policies
-- Allow authenticated users to upload files
CREATE POLICY "Users can upload feedback images"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'feedback_images' AND
    auth.role() = 'authenticated'
  );

-- Allow authenticated users to select files
CREATE POLICY "Users can view feedback images"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'feedback_images' AND
    auth.role() = 'authenticated'
  );
