import { renderHook } from '@testing-library/react';
import { expect, test, vi, describe, beforeEach } from 'vitest';
import { useSortedCategories } from './useSortedCategories';

vi.mock('@/hooks/useAllMemories', () => ({
  useAllMemories: vi.fn(),
}));

vi.mock('@/hooks/useProfile', () => ({
  useProfile: vi.fn(),
}));

import { useAllMemories } from '@/hooks/useAllMemories';
import { useProfile } from '@/hooks/useProfile';

describe('useSortedCategories hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('設定画面で指定された順番と頻度に基づいてカテゴリ一覧を返すこと', () => {
    (useAllMemories as any).mockReturnValue({
      memories: [
        { id: '1', categories: ['travel', 'food', 'work'] },
        { id: '2', categories: ['food', 'work'] },
        { id: '3', categories: ['food', 'home'] },
      ],
    });
    (useProfile as any).mockReturnValue({
      profile: {
        category_order: ['work', 'travel'],
      },
    });

    const { result } = renderHook(() => useSortedCategories());

    // category_orderにある work, travel が順に並び、残りの food(回数3), home(回数1) が回数順に並ぶこと
    expect(result.current).toEqual(['work', 'travel', 'food', 'home']);
  });
});
