import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { expect, test, vi, describe, beforeEach } from 'vitest';
import { CategoryInput } from './CategoryInput';

vi.mock('@/hooks/useSortedCategories', () => ({
  useSortedCategories: vi.fn(),
}));

vi.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}));

import { useSortedCategories } from '@/hooks/useSortedCategories';

describe('CategoryInput component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('設定順にソートされたカテゴリがトグルボタンとして表示されること', () => {
    (useSortedCategories as any).mockReturnValue(['travel', 'food', 'work']);

    const handleChange = vi.fn();
    render(<CategoryInput categories={['travel']} onChange={handleChange} />);

    expect(screen.getByTestId('toggle-travel')).toBeDefined();
    expect(screen.getByTestId('toggle-food')).toBeDefined();
    expect(screen.getByTestId('toggle-work')).toBeDefined();

    fireEvent.click(screen.getByTestId('toggle-food'));
    expect(handleChange).toHaveBeenCalledWith(['travel', 'food']);

    fireEvent.click(screen.getByTestId('toggle-travel'));
    expect(handleChange).toHaveBeenCalledWith([]);
  });

  test('入力途中に一致するサジェストが表示され、選択できること', () => {
    (useSortedCategories as any).mockReturnValue(['shopping', 'sport', 'study']);

    const handleChange = vi.fn();
    render(<CategoryInput categories={[]} onChange={handleChange} />);

    const input = screen.getByPlaceholderText('例: 旅行, 記念日, デート');
    fireEvent.change(input, { target: { value: 'sp' } });

    const suggestion = screen.getByTestId('suggestion-sport');
    expect(suggestion).toBeDefined();

    fireEvent.click(suggestion);
    expect(handleChange).toHaveBeenCalledWith(['sport']);
  });
});
