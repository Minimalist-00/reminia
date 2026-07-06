import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import UpdatePasswordPage from './page';
import { toast } from 'sonner';
import { supabase } from '@/utils/supabase/client';

// Mock dependencies
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  }
}));

vi.mock('@/utils/supabase/client', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(() => ({ data: { session: { user: { id: 'test-user-id' } } } })),
      updateUser: vi.fn(),
    },
  }
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  })
}));

vi.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({
    language: 'ja',
    setLanguage: vi.fn(),
    t: (key: string) => key,
  })
}));

describe('UpdatePasswordPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows error toast when password is less than 6 characters', async () => {
    render(<UpdatePasswordPage />);
    
    const input = screen.getByPlaceholderText('••••••••');
    fireEvent.change(input, { target: { value: '12345' } });
    
    fireEvent.click(screen.getByRole('button', { name: 'パスワードを更新する' }));
    
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('エラー', expect.objectContaining({ description: '※パスワードは6文字以上で入力してください' }));
    });
    expect(supabase.auth.updateUser).not.toHaveBeenCalled();
  });

  it('calls toast.success on successful update', async () => {
    (supabase.auth.updateUser as any).mockResolvedValue({ error: null });
    
    render(<UpdatePasswordPage />);
    
    const input = screen.getByPlaceholderText('••••••••');
    fireEvent.change(input, { target: { value: 'newpassword' } });
    
    fireEvent.click(screen.getByRole('button', { name: 'パスワードを更新する' }));
    
    await waitFor(() => {
      expect(supabase.auth.updateUser).toHaveBeenCalledWith({ password: 'newpassword' });
      expect(toast.success).toHaveBeenCalledWith('成功', expect.objectContaining({ description: 'パスワードを更新しました' }));
    });
  });

  it('calls toast.error on update failure', async () => {
    (supabase.auth.updateUser as any).mockResolvedValue({ error: { message: 'Update failed' } });
    
    render(<UpdatePasswordPage />);
    
    const input = screen.getByPlaceholderText('••••••••');
    fireEvent.change(input, { target: { value: 'newpassword' } });
    
    fireEvent.click(screen.getByRole('button', { name: 'パスワードを更新する' }));
    
    await waitFor(() => {
      expect(supabase.auth.updateUser).toHaveBeenCalledWith({ password: 'newpassword' });
      expect(toast.error).toHaveBeenCalledWith('エラー', expect.objectContaining({ description: 'パスワードの更新に失敗しました' }));
    });
  });
});
