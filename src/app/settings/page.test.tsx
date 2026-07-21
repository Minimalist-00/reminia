import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { SettingsClient } from '@/components/SettingsClient';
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
      getUser: vi.fn(() => ({ data: { user: { id: 'test-user-id', email: 'test@example.com' } } })),
      signOut: vi.fn(),
      resetPasswordForEmail: vi.fn(),
    },
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: { birth_date: '2000-01-01', theme: 'light', language: 'ja' }, error: null }),
      update: vi.fn().mockReturnThis(),
    })),
    rpc: vi.fn(),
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
    
    render(<SettingsClient />);
    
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
    
    render(<SettingsClient />);
    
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
    
    render(<SettingsClient />);
    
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
    
    render(<SettingsClient />);
    
    await waitFor(() => {
      expect(screen.queryByText('読み込み中...')).not.toBeInTheDocument();
    });
    
    fireEvent.click(screen.getByRole('button', { name: 'パスワードを変更する' }));
    
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('エラー', expect.objectContaining({ description: 'Reset failed' }));
    });
  });

  it('navigates through 3-step delete account flow and calls delete_current_user rpc', async () => {
    const rpcMock = vi.fn().mockResolvedValue({ error: null });
    supabase.rpc = rpcMock;
    
    render(<SettingsClient />);
    
    // Wait for loading to finish
    await waitFor(() => {
      expect(screen.queryByText('読み込み中...')).not.toBeInTheDocument();
    });
    
    // Click "退会する" button at the bottom of settings page
    fireEvent.click(screen.getByRole('button', { name: '退会する' }));
    
    // Step 1: "本当にアカウントを削除しますか？" should be visible
    expect(screen.getByText('本当にアカウントを削除しますか？')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '削除する' }));
    
    // Step 2: "いいんですね？思い出はすべて消去され、復旧できません。" should be visible
    expect(screen.getByText('いいんですね？思い出はすべて消去され、復旧できません。')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'はい、次へ進みます' }));
    
    // Step 3: "後悔しませんね？最終確認として「退会します」と入力してください。" should be visible
    expect(screen.getByText('後悔しませんね？最終確認として「退会します」と入力してください。')).toBeInTheDocument();
    
    // Confirm delete button is disabled initially
    const finalDeleteButton = screen.getByRole('button', { name: '本当に削除する' });
    expect(finalDeleteButton).toBeDisabled();
    
    // Input confirmation text
    const inputField = screen.getByPlaceholderText('退会します');
    fireEvent.change(inputField, { target: { value: '退会します' } });
    
    // Now it should be enabled
    expect(finalDeleteButton).not.toBeDisabled();
    
    // Click final delete button
    fireEvent.click(finalDeleteButton);
    
    await waitFor(() => {
      expect(rpcMock).toHaveBeenCalledWith('delete_current_user');
      expect(toast.success).toHaveBeenCalledWith('成功', expect.objectContaining({ description: '退会手続きを完了しました' }));
      expect(supabase.auth.signOut).toHaveBeenCalled();
    });
  });

  it('skips data fetching when initial props are provided', async () => {
    const getUserSpy = vi.spyOn(supabase.auth, 'getUser');
    const selectSpy = vi.fn().mockReturnThis();
    (supabase.from as any).mockImplementation(() => ({
      select: selectSpy,
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
      update: vi.fn(),
    }));

    const initialUser = { id: 'test-user-id', email: 'test@example.com' } as any;
    const initialProfile = { id: 'test-user-id', name: 'Initial Name', theme: 'dark', language: 'en' } as any;

    render(<SettingsClient initialUser={initialUser} initialProfile={initialProfile} initialPeople={[]} initialMemories={[]} />);
    
    // It should immediately render without calling getUser or fetching profiles
    expect(screen.queryByText('読み込み中...')).not.toBeInTheDocument();
    
    // Verify that the initial data is used
    expect(screen.getByDisplayValue('Initial Name')).toBeInTheDocument();
    
    // Verify that data fetching was skipped
    expect(getUserSpy).not.toHaveBeenCalled();
    // In our component, we fetch profiles if !data && user.id, so it shouldn't fetch
    expect(selectSpy).not.toHaveBeenCalled();
  });
});

