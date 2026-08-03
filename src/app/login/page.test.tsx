import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import LoginPage from './page';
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
      onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
      signInWithPassword: vi.fn(),
      signUp: vi.fn(),
      resetPasswordForEmail: vi.fn(),
    }
  }
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  })
}));

vi.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
  })
}));

describe('LoginPage Notifications', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls toast.error on login failure', async () => {
    // Setup mock to return error
    (supabase.auth.signInWithPassword as any).mockResolvedValueOnce({ error: { message: 'Login failed' } });
    
    render(<LoginPage />);
    
    // Fill in form and submit
    fireEvent.change(screen.getByPlaceholderText('you@example.com'), { target: { value: 'test@example.com' } });
    fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: 'password123' } });
    fireEvent.click(screen.getByRole('button', { name: 'ログイン' }));
    
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('エラー', expect.objectContaining({ description: 'Login failed' }));
    });
  });

  it('calls toast.success on login success', async () => {
    // Setup mock to return success
    (supabase.auth.signInWithPassword as any).mockResolvedValueOnce({ data: {}, error: null });
    
    render(<LoginPage />);
    
    // Fill in form and submit
    fireEvent.change(screen.getByPlaceholderText('you@example.com'), { target: { value: 'test@example.com' } });
    fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: 'password123' } });
    fireEvent.click(screen.getByRole('button', { name: 'ログイン' }));
    
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('成功', expect.objectContaining({ description: 'ログインしました。' }));
    });
  });

  it('opens password reset modal on link click, validates empty email, and calls toast.error', async () => {
    render(<LoginPage />);
    
    // Click "パスワードを忘れた方はこちら"
    fireEvent.click(screen.getByRole('button', { name: 'パスワードを忘れた方はこちら' }));
    expect(screen.getByText('パスワード再設定')).toBeInTheDocument();
    
    // Submit without entering email
    fireEvent.click(screen.getByRole('button', { name: '送信する' }));
    
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('エラー', expect.objectContaining({ description: 'メールアドレスを入力してください' }));
    });
    expect(supabase.auth.resetPasswordForEmail).not.toHaveBeenCalled();
  });

  it('calls resetPasswordForEmail and toast.success when password reset is sent', async () => {
    (supabase.auth.resetPasswordForEmail as any).mockResolvedValueOnce({ error: null });
    
    render(<LoginPage />);
    
    // Enter email in login form first (pre-fill test)
    fireEvent.change(screen.getByPlaceholderText('you@example.com'), { target: { value: 'reset@example.com' } });
    
    // Click "パスワードを忘れた方はこちら"
    fireEvent.click(screen.getByRole('button', { name: 'パスワードを忘れた方はこちら' }));
    expect(screen.getAllByDisplayValue('reset@example.com')).toHaveLength(2);
    
    // Click Send
    fireEvent.click(screen.getByRole('button', { name: '送信する' }));
    
    await waitFor(() => {
      expect(supabase.auth.resetPasswordForEmail).toHaveBeenCalledWith('reset@example.com', {
        redirectTo: `${window.location.origin}/update-password`,
      });
      expect(toast.success).toHaveBeenCalledWith('成功', expect.objectContaining({
        description: 'パスワード変更メールを送信しました。メールのリンクから新しいパスワードを設定してください。',
      }));
    });
  });

  it('calls toast.error when resetPasswordForEmail fails in password reset modal', async () => {
    (supabase.auth.resetPasswordForEmail as any).mockResolvedValueOnce({ error: { message: 'Reset password error' } });
    
    render(<LoginPage />);
    
    fireEvent.click(screen.getByRole('button', { name: 'パスワードを忘れた方はこちら' }));
    
    const emailInputs = screen.getAllByPlaceholderText('you@example.com');
    // The second input is inside the modal
    fireEvent.change(emailInputs[emailInputs.length - 1], { target: { value: 'fail@example.com' } });
    
    fireEvent.click(screen.getByRole('button', { name: '送信する' }));
    
    await waitFor(() => {
      expect(supabase.auth.resetPasswordForEmail).toHaveBeenCalledWith('fail@example.com', {
        redirectTo: `${window.location.origin}/update-password`,
      });
      expect(toast.error).toHaveBeenCalledWith('エラー', expect.objectContaining({ description: 'Reset password error' }));
    });
  });
});
