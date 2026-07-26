import { renderHook } from '@testing-library/react';
import { expect, test, vi, describe, beforeEach } from 'vitest';
import { useSortedTags } from './useSortedTags';

vi.mock('@/hooks/usePeople', () => ({
  usePeople: vi.fn(),
}));

vi.mock('@/hooks/useProfile', () => ({
  useProfile: vi.fn(),
}));

import { usePeople } from '@/hooks/usePeople';
import { useProfile } from '@/hooks/useProfile';

describe('useSortedTags hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('設定画面で指定された順番と頻度に基づいてタグ一覧を返すこと', () => {
    (usePeople as any).mockReturnValue({
      people: [
        { id: '1', tags: ['apple', 'banana', 'cherry'] },
        { id: '2', tags: ['apple', 'banana'] },
        { id: '3', tags: ['banana', 'date'] },
      ],
    });
    (useProfile as any).mockReturnValue({
      profile: {
        tag_order: ['cherry', 'apple'],
      },
    });

    const { result } = renderHook(() => useSortedTags());

    // tag_orderにある cherry, apple が順に並び、残りの banana(回数3), date(回数1) が回数順に並ぶこと
    expect(result.current).toEqual(['cherry', 'apple', 'banana', 'date']);
  });
});
