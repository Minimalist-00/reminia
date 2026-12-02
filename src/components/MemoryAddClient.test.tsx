import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryAddClient } from './MemoryAddClient';

const mockBack = vi.fn();
const mockRefresh = vi.fn();
const mockMutate = vi.fn();
const mockToastSuccess = vi.fn();
const mockToastError = vi.fn();
const mockInsert = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    back: mockBack,
    refresh: mockRefresh,
    push: vi.fn(),
  }),
}));

vi.mock('swr', () => ({
  default: vi.fn((_key, _fetcher, config) => ({
    data: config?.fallbackData || [],
    error: null,
    isLoading: false,
    mutate: vi.fn(),
  })),
  mutate: (...args: any[]) => mockMutate(...args),
}));

vi.mock('sonner', () => ({
  toast: {
    success: (...args: any[]) => mockToastSuccess(...args),
    error: (...args: any[]) => mockToastError(...args),
    warning: vi.fn(),
  },
}));

vi.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key, language: 'ja' }),
}));

vi.mock('@/hooks/usePeople', () => ({
  usePeople: (initialPeople: any) => ({ people: initialPeople, isLoading: false }),
}));

vi.mock('@/hooks/useSortedCategories', () => ({
  useSortedCategories: () => ['旅行', 'ごはん'],
}));

vi.mock('@/utils/supabase/client', () => ({
  supabase: {
    from: vi.fn(() => ({
      insert: (...args: any[]) => ({
        select: () => mockInsert(...args),
      }),
    })),
  },
}));

describe('MemoryAddClient', () => {
  const mockPeople = [
    {
      id: 'person-1',
      name: 'Alice',
      avatar_url: null,
      country_code: 'JP',
      created_at: '2025-01-01T00:00:00Z',
    },
    {
      id: 'person-2',
      name: 'Bob',
      avatar_url: null,
      country_code: 'US',
      created_at: '2025-01-02T00:00:00Z',
    },
  ] as any;

  let insertCounter = 0;

  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    insertCounter = 0;
    window.scrollTo = vi.fn();
    mockInsert.mockImplementation((record: any) => {
      insertCounter += 1;
      return Promise.resolve({
        data: [{ id: `mem-${insertCounter}`, ...record }],
        error: null,
      });
    });
  });

  it('項目が「When → タイトル → 誰と → その他（画像・カテゴリ・メモ） → Where（閉じたトグル）」の順で表示されること', () => {
    render(<MemoryAddClient initialPeople={mockPeople} />);

    const whenEl = screen.getByTestId('field-when');
    const titleEl = screen.getByTestId('field-title');
    const whoEl = screen.getByTestId('field-who');
    const imagesEl = screen.getByTestId('field-images');
    const categoriesEl = screen.getByTestId('field-categories');
    const descEl = screen.getByTestId('field-description');
    const whereEl = screen.getByTestId('location-accordion');

    const ordered = [whenEl, titleEl, whoEl, imagesEl, categoriesEl, descEl, whereEl];
    for (let i = 0; i < ordered.length - 1; i++) {
      const relation = ordered[i].compareDocumentPosition(ordered[i + 1]);
      expect(relation & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }

    // Whereトグルは初期状態で閉じていること
    const whereToggle = screen.getByTestId('location-accordion-toggle');
    expect(whereToggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByTestId('location-accordion-content')).toBeNull();
  });

  it('Whereを閉じたまま（未入力）で正常に保存して終了できること', async () => {
    render(<MemoryAddClient initialPeople={mockPeople} />);

    fireEvent.change(screen.getByPlaceholderText('例: 2024年夏'), {
      target: { value: '2026/05/01' },
    });
    fireEvent.change(screen.getByPlaceholderText('例: はじめてのご飯'), {
      target: { value: 'カフェで休憩' },
    });

    fireEvent.click(screen.getByTestId('save-and-finish-btn'));

    await waitFor(() => {
      expect(mockInsert).toHaveBeenCalledTimes(1);
    });

    expect(mockInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'カフェで休憩',
        happened_at: '2026/05/01',
        location: null,
      })
    );
    expect(mockToastSuccess).toHaveBeenCalledWith('思い出の作成が完了しました');
    expect(mockRefresh).toHaveBeenCalledTimes(1);
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('Whereのトグルを開いて入力した内容が正常に保存されること', async () => {
    render(<MemoryAddClient initialPeople={mockPeople} />);

    const whereToggle = screen.getByTestId('location-accordion-toggle');
    fireEvent.click(whereToggle);

    expect(whereToggle).toHaveAttribute('aria-expanded', 'true');
    const locationInput = screen.getByPlaceholderText('例: 渋谷のカフェ');
    fireEvent.change(locationInput, { target: { value: '代官山カフェ' } });
    fireEvent.change(screen.getByPlaceholderText('例: はじめてのご飯'), {
      target: { value: '週末ランチ' },
    });

    fireEvent.click(screen.getByTestId('save-and-finish-btn'));

    await waitFor(() => {
      expect(mockInsert).toHaveBeenCalledTimes(1);
    });

    expect(mockInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        title: '週末ランチ',
        location: '代官山カフェ',
      })
    );
  });

  it('連続追加で3件続けて登録した際、前の入力内容とWhereトグルがリセットされ、すべて正しく保存・スクロール・トースト通知されること', async () => {
    render(<MemoryAddClient initialPeople={mockPeople} />);

    // --- 1件目：人物・日付・タイトル・お気に入り・メモ・Whereをすべて入力して「保存して次へ」 ---
    fireEvent.change(screen.getByPlaceholderText('例: 2024年夏'), {
      target: { value: '2026/01/10' },
    });
    fireEvent.change(screen.getByPlaceholderText('例: はじめてのご飯'), {
      target: { value: '1件目の思い出' },
    });
    fireEvent.click(screen.getByTitle('お気に入りに追加'));
    fireEvent.click(screen.getByTestId('person-selector'));
    fireEvent.click(screen.getByText('Alice'));
    fireEvent.click(screen.getByText('1人を選択して決定'));
    fireEvent.change(screen.getByPlaceholderText('自由に記述...'), {
      target: { value: '1件目のメモ' },
    });
    fireEvent.click(screen.getByTestId('location-accordion-toggle'));
    fireEvent.change(screen.getByPlaceholderText('例: 渋谷のカフェ'), {
      target: { value: '新宿' },
    });

    fireEvent.click(screen.getByTestId('save-and-continue-btn'));

    await waitFor(() => {
      expect(mockInsert).toHaveBeenCalledTimes(1);
    });

    expect(mockInsert).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        person_id: 'person-1',
        title: '1件目の思い出',
        happened_at: '2026/01/10',
        location: '新宿',
        description: '1件目のメモ',
        is_favorite: true,
      })
    );
    expect(mockToastSuccess).toHaveBeenCalledWith('思い出の作成が完了しました', {
      description: '1件目の思い出',
    });
    expect(mockBack).not.toHaveBeenCalled();

    // フォームが綺麗にリセットされていること
    expect((screen.getByPlaceholderText('例: 2024年夏') as HTMLInputElement).value).toBe('');
    expect((screen.getByPlaceholderText('例: はじめてのご飯') as HTMLInputElement).value).toBe('');
    expect((screen.getByPlaceholderText('自由に記述...') as HTMLTextAreaElement).value).toBe('');
    expect(screen.getByText('自分のみ')).toBeInTheDocument();
    expect(screen.getByTestId('location-accordion-toggle')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByTestId('location-accordion-content')).toBeNull();

    // トップへスクロールされること
    await waitFor(() => {
      expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
    });

    // --- 2件目：Where未入力で「保存して次へ」 ---
    fireEvent.change(screen.getByPlaceholderText('例: はじめてのご飯'), {
      target: { value: '2件目の思い出' },
    });
    fireEvent.click(screen.getByTestId('save-and-continue-btn'));

    await waitFor(() => {
      expect(mockInsert).toHaveBeenCalledTimes(2);
    });

    expect(mockInsert).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        person_id: null,
        title: '2件目の思い出',
        happened_at: null,
        location: null,
        description: null,
        is_favorite: false,
      })
    );
    expect(mockBack).not.toHaveBeenCalled();

    // --- 3件目：「保存して終了」 ---
    fireEvent.change(screen.getByPlaceholderText('例: はじめてのご飯'), {
      target: { value: '3件目の思い出' },
    });
    fireEvent.click(screen.getByTestId('save-and-finish-btn'));

    await waitFor(() => {
      expect(mockInsert).toHaveBeenCalledTimes(3);
    });

    expect(mockInsert).toHaveBeenNthCalledWith(
      3,
      expect.objectContaining({
        person_id: null,
        title: '3件目の思い出',
        location: null,
      })
    );
    expect(mockMutate).toHaveBeenCalledWith('all-memories', expect.any(Function), { revalidate: false });
    expect(mockBack).toHaveBeenCalledTimes(1);
  });
});
