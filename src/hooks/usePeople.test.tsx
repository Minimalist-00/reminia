import { renderHook, waitFor } from '@testing-library/react';
import { expect, test, vi, describe, beforeEach } from 'vitest';
import { usePeople } from './usePeople';
import { supabase } from '@/utils/supabase/client';
import { SWRConfig } from 'swr';
import React from 'react';

// モック化
vi.mock('@/utils/supabase/client', () => {
  return {
    supabase: {
      from: vi.fn(),
    },
  };
});

describe('usePeople hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <SWRConfig value={{ provider: () => new Map() }}>
      {children}
    </SWRConfig>
  );

  test('初期ロード後にデータが取得されること', async () => {
    const mockData = [
      { id: '1', name: 'John Doe', created_at: '2023-01-01' },
      { id: '2', name: 'Jane Doe', created_at: '2023-01-02' },
    ];

    const mockSelect = vi.fn().mockReturnThis();
    const mockOrder = vi.fn().mockResolvedValue({ data: mockData, error: null });
    
    (supabase.from as any).mockReturnValue({
      select: mockSelect,
      order: mockOrder,
    });

    const { result } = renderHook(() => usePeople(), { wrapper });

    // 初期状態の確認
    expect(result.current.isLoading).toBe(true);

    // データ取得完了を待つ
    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.people).toEqual(mockData);
    expect(result.current.isError).toBeUndefined();
    expect(supabase.from).toHaveBeenCalledWith('people');
  });

  test('エラー発生時にエラー状態になること', async () => {
    const mockError = new Error('Database Error');
    const mockSelect = vi.fn().mockReturnThis();
    const mockOrder = vi.fn().mockResolvedValue({ data: null, error: mockError });
    
    (supabase.from as any).mockReturnValue({
      select: mockSelect,
      order: mockOrder,
    });

    const { result } = renderHook(() => usePeople(), { wrapper });

    await waitFor(() => {
      expect(result.current.isError).toEqual(mockError);
    });

    expect(result.current.isLoading).toBe(false);
  });
});
