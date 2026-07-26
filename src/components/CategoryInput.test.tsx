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

describe('CategoryInput component (Hybrid UX)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('【20個以下】初期状態からインラインでソート順のカテゴリトグルが表示され、クリックで複数選択できること', () => {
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

  test('【20個以下】入力途中に一致するカテゴリが絞り込まれ、選択できること', () => {
    (useSortedCategories as any).mockReturnValue(['shopping', 'sport', 'study']);

    const handleChange = vi.fn();
    render(<CategoryInput categories={[]} onChange={handleChange} />);

    const input = screen.getByPlaceholderText('例: 旅行, 記念日, デート');
    fireEvent.change(input, { target: { value: 'sp' } });

    const toggle = screen.getByTestId('toggle-sport');
    expect(toggle).toBeDefined();

    expect(screen.queryByTestId('toggle-shopping')).toBeNull();

    fireEvent.click(toggle);
    expect(handleChange).toHaveBeenCalledWith(['sport']);
  });

  test('【20個以下】既存にない新しいカテゴリを入力した際、新規作成オプションが表示され、追加できること', () => {
    (useSortedCategories as any).mockReturnValue(['shopping', 'sport', 'study']);

    const handleChange = vi.fn();
    render(<CategoryInput categories={[]} onChange={handleChange} />);

    const input = screen.getByPlaceholderText('例: 旅行, 記念日, デート');
    fireEvent.change(input, { target: { value: 'camping' } });

    const createBtn = screen.getByTestId('suggestion-camping');
    expect(createBtn).toBeDefined();

    fireEvent.click(createBtn);
    expect(handleChange).toHaveBeenCalledWith(['camping']);
  });

  test('【21個以上】20個を超える場合はコンボボックス形式となり、フォーカス/クリックでドロップダウンが開きトグル選択できること', () => {
    const manyCategories = Array.from({ length: 25 }, (_, i) => `cat-${i}`);
    (useSortedCategories as any).mockReturnValue(manyCategories);

    const handleChange = vi.fn();
    render(<CategoryInput categories={[]} onChange={handleChange} />);

    expect(screen.queryByTestId('toggle-cat-0')).toBeNull();

    const input = screen.getByTestId('category-combobox-input');
    fireEvent.click(input);

    expect(screen.getByTestId('toggle-cat-0')).toBeDefined();
    expect(screen.getByTestId('toggle-cat-24')).toBeDefined();

    fireEvent.click(screen.getByTestId('toggle-cat-0'));
    expect(handleChange).toHaveBeenCalledWith(['cat-0']);
  });

  test('検索アイコンとテキスト（プレースホルダ）が被らないよう、適切な左パディング（!pl-10）が入力欄に設定されていること', () => {
    (useSortedCategories as any).mockReturnValue([]);
    const handleChange = vi.fn();
    render(<CategoryInput categories={[]} onChange={handleChange} />);

    const input = screen.getByTestId('category-combobox-input');
    expect(input.className).toContain('!pl-10');
  });
});
