import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { expect, test, vi, describe, beforeEach } from 'vitest';
import { TagInput } from './TagInput';

vi.mock('@/hooks/useSortedTags', () => ({
  useSortedTags: vi.fn(),
}));

vi.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}));

import { useSortedTags } from '@/hooks/useSortedTags';

describe('TagInput component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('設定順にソートされたタグがトグルボタンとして表示されること', () => {
    (useSortedTags as any).mockReturnValue(['apple', 'banana', 'cherry']);

    const handleChange = vi.fn();
    render(<TagInput tags={['apple']} onChange={handleChange} />);

    // すべてのトグルボタンが表示されること
    expect(screen.getByTestId('toggle-apple')).toBeDefined();
    expect(screen.getByTestId('toggle-banana')).toBeDefined();
    expect(screen.getByTestId('toggle-cherry')).toBeDefined();

    // 未選択のトグルをONにすると onChange が呼ばれること
    fireEvent.click(screen.getByTestId('toggle-banana'));
    expect(handleChange).toHaveBeenCalledWith(['apple', 'banana']);

    // 選択済みのトグルをOFFにすると onChange が呼ばれること
    fireEvent.click(screen.getByTestId('toggle-apple'));
    expect(handleChange).toHaveBeenCalledWith([]);
  });

  test('入力途中に一致するサジェストが表示され、選択できること', () => {
    (useSortedTags as any).mockReturnValue(['react', 'vue', 'svelte']);

    const handleChange = vi.fn();
    render(<TagInput tags={[]} onChange={handleChange} />);

    const input = screen.getByPlaceholderText('例: 留学, ハッカソン');
    fireEvent.change(input, { target: { value: 're' } });

    // react がサジェストされること
    const suggestion = screen.getByTestId('suggestion-react');
    expect(suggestion).toBeDefined();

    fireEvent.click(suggestion);
    expect(handleChange).toHaveBeenCalledWith(['react']);
  });
});

