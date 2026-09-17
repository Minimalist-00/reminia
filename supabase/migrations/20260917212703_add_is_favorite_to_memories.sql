-- Add is_favorite column to memories table
ALTER TABLE memories
ADD COLUMN is_favorite BOOLEAN NOT NULL DEFAULT false;

-- Add an index for faster filtering by favorites
CREATE INDEX IF NOT EXISTS idx_memories_is_favorite ON memories(is_favorite);
