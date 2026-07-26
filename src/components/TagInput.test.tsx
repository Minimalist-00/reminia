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

describe('TagInput component (Hybrid UX)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('【20個以下】初期状態からインラインでソート順のタグトグルが表示され、クリックで複数選択できること', () => {
    (useSortedTags as any).mockReturnValue(['apple', 'banana', 'cherry']);

    const handleChange = vi.fn();
    render(<TagInput tags={['apple']} onChange={handleChange} />);

    // ドロップダウンを開かなくても最初からインライン表示されていること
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

  test('【20個以下】入力途中に一致するタグが絞り込まれ、選択できること', () => {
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

  test('【20個以下】既存にない新しいタグを入力した際、新規作成オプションが表示され、追加できること', () => {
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

  test('【21個以上】20個を超える場合はコンボボックス形式となり、フォーカス/クリックでドロップダウンが開きトグル選択できること', () => {
    // 25個のタグを用意
    const manyTags = Array.from({ length: 25 }, (_, i) => `tag-${i}`);
    (useSortedTags as any).mockReturnValue(manyTags);

    const handleChange = vi.fn();
    render(<TagInput tags={[]} onChange={handleChange} />);

    // 初期状態ではドロップダウンは閉じており、タグトグルボタンは見えないこと
    expect(screen.queryByTestId('toggle-tag-0')).toBeNull();

    // 入力欄にフォーカスまたはクリックするとドロップダウンが開くこと
    const input = screen.getByTestId('tag-combobox-input');
    fireEvent.click(input);

    expect(screen.getByTestId('toggle-tag-0')).toBeDefined();
    expect(screen.getByTestId('toggle-tag-24')).toBeDefined();

    fireEvent.click(screen.getByTestId('toggle-tag-0'));
    expect(handleChange).toHaveBeenCalledWith(['tag-0']);
  });

  test('検索アイコンとテキスト（プレースホルダ）が被らないよう、適切な左パディング（!pl-10）が入力欄に設定されていること', () => {
    (useSortedTags as any).mockReturnValue([]);
    const handleChange = vi.fn();
    render(<TagInput tags={[]} onChange={handleChange} />);

    const input = screen.getByTestId('tag-combobox-input');
    expect(input.className).toContain('!pl-10');
  });
});
