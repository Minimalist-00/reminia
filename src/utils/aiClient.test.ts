import { describe, it, expect, vi, beforeEach } from 'vitest';
import { generateContentWithCacheAndLimit } from './aiClient';

// --- Mock Dependencies ---
const mockSelect = vi.fn();
const mockEq = vi.fn();
const mockMaybeSingle = vi.fn();
const mockGte = vi.fn();
const mockUpsert = vi.fn();
const mockInsert = vi.fn();

const mockSupabase = {
  auth: {
    getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'test-user-123' } } }),
  },
  from: vi.fn(() => ({
    select: mockSelect,
    insert: mockInsert,
    upsert: mockUpsert,
  })),
};

vi.mock('@/utils/supabase/server', () => ({
  createClient: vi.fn(async () => mockSupabase),
}));

const { mockGenerateContent } = vi.hoisted(() => ({
  mockGenerateContent: vi.fn()
}));

vi.mock('@google/genai', () => ({
  GoogleGenAI: class {
    models = {
      generateContent: mockGenerateContent,
    };
  },
  Type: { OBJECT: 'OBJECT', STRING: 'STRING', INTEGER: 'INTEGER', ARRAY: 'ARRAY' },
  Schema: {},
}));

describe('generateContentWithCacheAndLimit', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    // Default setup for chain methods
    mockSelect.mockReturnValue({
      eq: mockEq,
    });
    mockEq.mockReturnValue({
      maybeSingle: mockMaybeSingle,
      gte: mockGte,
    });
    
    // Default cache miss
    mockMaybeSingle.mockResolvedValue({ data: null, error: null });
    // Default rate limit check (count = 0)
    mockGte.mockResolvedValue({ count: 0, error: null });
    // Default Gemini success
    mockGenerateContent.mockResolvedValue({ text: '{"mocked": true}' });
  });

  it('should return cached response if available (cache hit)', async () => {
    mockMaybeSingle.mockResolvedValueOnce({
      data: { response_text: '{"cached": "data"}' },
      error: null,
    });

    const params = { model: 'test-model', contents: 'Hello' };
    const result = await generateContentWithCacheAndLimit(params);

    expect(result).toBe('{"cached": "data"}');
    // Ensure AI was not called
    expect(mockGenerateContent).not.toHaveBeenCalled();
    // Ensure rate limit count was not called (it's checked after cache)
    expect(mockGte).not.toHaveBeenCalled();
  });

  it('should return null if rate limit is exceeded', async () => {
    // Cache miss
    mockMaybeSingle.mockResolvedValueOnce({ data: null, error: null });
    // Rate limit hit
    mockGte.mockResolvedValueOnce({ count: 50, error: null });

    const params = { model: 'test-model', contents: 'Hello' };
    const result = await generateContentWithCacheAndLimit(params);

    expect(result).toBeNull();
    // Ensure AI was not called
    expect(mockGenerateContent).not.toHaveBeenCalled();
  });

  it('should call AI, cache the result, and log usage on cache miss', async () => {
    // Cache miss
    mockMaybeSingle.mockResolvedValueOnce({ data: null, error: null });
    // Rate limit pass (count < 50)
    mockGte.mockResolvedValueOnce({ count: 10, error: null });
    // AI responds
    mockGenerateContent.mockResolvedValueOnce({ text: '{"new": "data"}' });

    const params = { model: 'test-model', contents: 'Hello' };
    const result = await generateContentWithCacheAndLimit(params);

    expect(result).toBe('{"new": "data"}');
    expect(mockGenerateContent).toHaveBeenCalledWith(params);
    
    // Ensure cache was saved
    expect(mockUpsert).toHaveBeenCalled();
    // Ensure usage was logged
    expect(mockInsert).toHaveBeenCalledWith({ user_id: 'test-user-123' });
  });
});
