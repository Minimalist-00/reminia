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

describe('TagInput component (Combobox UX)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('入力欄をクリックすると、設定順にソートされたタグの一覧がドロップダウン表示されること', () => {
    (useSortedTags as any).mockReturnValue(['apple', 'banana', 'cherry']);

    const handleChange = vi.fn();
    render(<TagInput tags={['apple']} onChange={handleChange} />);

    // 入力欄をクリック
    const input = screen.getByPlaceholderText('例: 留学, ハッカソン');
    fireEvent.click(input);

    // ドロップダウンが開き、すべてのトグルボタンが表示されること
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

  test('入力途中に一致するタグが絞り込まれ、選択できること', () => {
    (useSortedTags as any).mockReturnValue(['react', 'vue', 'svelte']);

    const handleChange = vi.fn();
    render(<TagInput tags={[]} onChange={handleChange} />);

    const input = screen.getByPlaceholderText('例: 留学, ハッカソン');
    fireEvent.change(input, { target: { value: 're' } });

    // react がフィルタ表示されること
    const toggle = screen.getByTestId('toggle-react');
    expect(toggle).toBeDefined();

    // vue などは非表示になっていること
    expect(screen.queryByTestId('toggle-vue')).toBeNull();

    fireEvent.click(toggle);
    expect(handleChange).toHaveBeenCalledWith(['react']);
  });

  test('既存にない新しいタグを入力した際、新規作成オプションが表示され、追加できること', () => {
    (useSortedTags as any).mockReturnValue(['react', 'vue', 'svelte']);

    const handleChange = vi.fn();
    render(<TagInput tags={[]} onChange={handleChange} />);

    const input = screen.getByPlaceholderText('例: 留学, ハッカソン');
    fireEvent.change(input, { target: { value: 'golang' } });

    // 新規作成ボタンが表示されること
    const createBtn = screen.getByTestId('suggestion-golang');
    expect(createBtn).toBeDefined();

    fireEvent.click(createBtn);
    expect(handleChange).toHaveBeenCalledWith(['golang']);
  });

  test('検索アイコンとテキスト（プレースホルダ）が被らないよう、適切な左パディング（!pl-10）が入力欄に設定されていること', () => {
    (useSortedTags as any).mockReturnValue([]);
    const handleChange = vi.fn();
    render(<TagInput tags={[]} onChange={handleChange} />);

    const input = screen.getByTestId('tag-combobox-input');
    expect(input.className).toContain('!pl-10');
  });
});
