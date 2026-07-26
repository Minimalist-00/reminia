import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { expect, test, vi, describe, beforeEach } from 'vitest';
import { MultiPersonSelectModal } from './MultiPersonSelectModal';
import { Database } from '@/types/database.types';

vi.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}));

type Person = Database['public']['Tables']['people']['Row'];

const mockPeople: Person[] = [
  {
    id: '1',
    user_id: 'user1',
    name: 'Alice',
    birthday: null,
    avatar_url: null,
    created_at: '',
    updated_at: '',
    notes: null,
    country_code: null,
    age_group: null,
  } as any,
  {
    id: '2',
    user_id: 'user1',
    name: 'Bob',
    birthday: null,
    avatar_url: null,
    created_at: '',
    updated_at: '',
    notes: null,
    country_code: null,
    age_group: null,
  } as any,
];

describe('MultiPersonSelectModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('モーダルが上側を固定位置にするレイアウト (items-start で sm:items-center なし) でレンダリングされること', () => {
    const handleClose = vi.fn();
    const handleComplete = vi.fn();

    const { container } = render(
      <MultiPersonSelectModal
        isOpen={true}
        onClose={handleClose}
        people={mockPeople}
        selectedPersonIds={[]}
        onSelectComplete={handleComplete}
      />
    );

    expect(screen.getByText('誰との思い出ですか？')).toBeDefined();
    expect(screen.getByText('Alice')).toBeDefined();
    expect(screen.getByText('Bob')).toBeDefined();

    const backdrop = container.querySelector('.fixed.inset-0');
    expect(backdrop?.className).toContain('items-start');
    expect(backdrop?.className).not.toContain('sm:items-center');
  });

  test('検索バーへの入力によって人が絞り込まれること', () => {
    const handleClose = vi.fn();
    const handleComplete = vi.fn();

    render(
      <MultiPersonSelectModal
        isOpen={true}
        onClose={handleClose}
        people={mockPeople}
        selectedPersonIds={[]}
        onSelectComplete={handleComplete}
      />
    );

    const input = screen.getByPlaceholderText('名前で検索...');
    fireEvent.change(input, { target: { value: 'Alice' } });

    expect(screen.getByText('Alice')).toBeDefined();
    expect(screen.queryByText('Bob')).toBeNull();
  });

  test('人を選択して決定ボタンを押すと onSelectComplete が呼ばれること', () => {
    const handleClose = vi.fn();
    const handleComplete = vi.fn();

    render(
      <MultiPersonSelectModal
        isOpen={true}
        onClose={handleClose}
        people={mockPeople}
        selectedPersonIds={[]}
        onSelectComplete={handleComplete}
      />
    );

    const aliceItem = screen.getByText('Alice');
    fireEvent.click(aliceItem);

    const submitButton = screen.getByText('1人を選択して決定');
    fireEvent.click(submitButton);

    expect(handleComplete).toHaveBeenCalledWith(['1']);
    expect(handleClose).toHaveBeenCalled();
  });
});
