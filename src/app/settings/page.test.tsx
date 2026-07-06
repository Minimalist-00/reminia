import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import SettingsPage from './page';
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
      getSession: vi.fn(() => ({ data: { session: { user: { id: 'test-user-id', email: 'test@example.com' } } } })),
      signOut: vi.fn(),
      resetPasswordForEmail: vi.fn(),
    },
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: { birth_date: '2000-01-01', theme: 'light', language: 'ja' }, error: null }),
      update: vi.fn().mockReturnThis(),
    })),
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

describe('SettingsPage Notifications', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls toast.success on successful auto-save', async () => {
    // Setup update to succeed
    const eqMock = vi.fn().mockResolvedValue({ error: null });
    (supabase.from as any).mockImplementation(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: { birth_date: '2000-01-01', theme: 'light', language: 'ja' }, error: null }),
      update: vi.fn().mockReturnValue({ eq: eqMock }),
    }));
    
    render(<SettingsPage />);
    
    // Wait for loading to finish
    await waitFor(() => {
      expect(screen.queryByText('読み込み中...')).not.toBeInTheDocument();
    });
    
    // Change name and blur to trigger auto-save
    const nameInput = screen.getByPlaceholderText('名前');
    fireEvent.change(nameInput, { target: { value: 'New Name' } });
    fireEvent.blur(nameInput);
    
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('保存しました', expect.objectContaining({ description: '設定を更新しました' }));
    });
  });

  it('calls toast.error on auto-save failure', async () => {
    // Setup update to fail
    const eqMock = vi.fn().mockResolvedValue({ error: { message: 'Save failed' } });
    (supabase.from as any).mockImplementation(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: { birth_date: '2000-01-01', theme: 'light', language: 'ja' }, error: null }),
      update: vi.fn().mockReturnValue({ eq: eqMock }),
    }));
    
    render(<SettingsPage />);
    
    // Wait for loading to finish
    await waitFor(() => {
      expect(screen.queryByText('読み込み中...')).not.toBeInTheDocument();
    });
    
    // Change name and blur to trigger auto-save
    const nameInput = screen.getByPlaceholderText('名前');
    fireEvent.change(nameInput, { target: { value: 'New Name' } });
    fireEvent.blur(nameInput);
    
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('エラー', expect.objectContaining({ description: 'Save failed' }));
    });
  });

  it('calls toast.success when password reset email is sent', async () => {
    (supabase.auth.resetPasswordForEmail as any) = vi.fn().mockResolvedValue({ error: null });
    
    render(<SettingsPage />);
    
    await waitFor(() => {
      expect(screen.queryByText('読み込み中...')).not.toBeInTheDocument();
    });
    
    fireEvent.click(screen.getByRole('button', { name: 'パスワードを変更する' }));
    
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('成功', expect.objectContaining({ description: 'パスワード変更メールを送信しました。メールのリンクから新しいパスワードを設定してください。' }));
    });
  });

  it('calls toast.error when password reset email fails', async () => {
    (supabase.auth.resetPasswordForEmail as any) = vi.fn().mockResolvedValue({ error: { message: 'Reset failed' } });
    
    render(<SettingsPage />);
    
    await waitFor(() => {
      expect(screen.queryByText('読み込み中...')).not.toBeInTheDocument();
    });
    
    fireEvent.click(screen.getByRole('button', { name: 'パスワードを変更する' }));
    
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('エラー', expect.objectContaining({ description: 'Reset failed' }));
    });
  });
});
