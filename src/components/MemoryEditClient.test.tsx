import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryEditClient } from './MemoryEditClient';

const mockParams = { id: 'person-1', memoryId: 'mem-1' };
const mockRouter = {
  back: vi.fn(),
  refresh: vi.fn(),
  push: vi.fn(),
};

vi.mock('next/navigation', () => ({
  useParams: () => mockParams,
  useRouter: () => mockRouter,
}));

vi.mock('swr', () => ({
  default: vi.fn((_key, _fetcher, config) => ({
    data: config?.fallbackData || [],
    error: null,
    isLoading: false,
    mutate: vi.fn(),
  })),
  mutate: vi.fn(),
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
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
  useSortedCategories: () => ['旅行'],
}));

vi.mock('@/utils/supabase/client', () => ({
  supabase: { from: vi.fn() },
}));

describe('MemoryEditClient', () => {
  const mockPeople = [
    {
      id: 'person-1',
      name: 'Alice',
      avatar_url: null,
      country_code: 'JP',
      created_at: '2025-01-01T00:00:00Z',
    },
  ] as any;

  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
  });

  it('すでにWhereに値が入っている思い出を開くときは自動でWhereトグルが開いていること', () => {
    const memoryWithLocation = {
      id: 'mem-1',
      person_id: 'person-1',
      title: '渋谷ランチ',
      happened_at: '2026/02/14',
      location: '渋谷のカフェ',
      description: '楽しかった',
      image_urls: [],
      thumbnail_url: null,
      categories: [],
      shared_with_ids: null,
      is_favorite: false,
    } as any;

    render(<MemoryEditClient initialMemory={memoryWithLocation} initialPeople={mockPeople} />);

    // 項目順の確認
    const ordered = [
      screen.getByTestId('field-when'),
      screen.getByTestId('field-title'),
      screen.getByTestId('field-who'),
      screen.getByTestId('field-images'),
      screen.getByTestId('field-categories'),
      screen.getByTestId('field-description'),
      screen.getByTestId('location-accordion'),
    ];
    for (let i = 0; i < ordered.length - 1; i++) {
      expect(ordered[i].compareDocumentPosition(ordered[i + 1]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }

    // Whereが自動で開いていて値が確認できること
    expect(screen.getByTestId('location-accordion-toggle')).toHaveAttribute('aria-expanded', 'true');
    expect((screen.getByPlaceholderText('例: 渋谷のカフェ') as HTMLInputElement).value).toBe('渋谷のカフェ');
  });

  it('Whereが空の思い出を開くときはWhereトグルが初期状態で閉じていること', () => {
    const memoryWithoutLocation = {
      id: 'mem-1',
      person_id: 'person-1',
      title: 'おうち映画',
      happened_at: '2026/02/15',
      location: null,
      description: 'のんびりした',
      image_urls: [],
      thumbnail_url: null,
      categories: [],
      shared_with_ids: null,
      is_favorite: false,
    } as any;

    render(<MemoryEditClient initialMemory={memoryWithoutLocation} initialPeople={mockPeople} />);

    expect(screen.getByTestId('location-accordion-toggle')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByTestId('location-accordion-content')).toBeNull();
  });
});
