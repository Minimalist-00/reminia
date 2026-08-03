import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { PasswordResetModal } from './PasswordResetModal';
import { toast } from 'sonner';
import { supabase } from '@/utils/supabase/client';

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  }
}));

vi.mock('@/utils/supabase/client', () => ({
  supabase: {
    auth: {
      resetPasswordForEmail: vi.fn(),
    }
  }
}));

vi.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
  })
}));

describe('PasswordResetModal', () => {
  const onCloseMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders nothing when isOpen is false', () => {
    const { container } = render(
      <PasswordResetModal isOpen={false} onClose={onCloseMock} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('renders modal content when isOpen is true and pre-fills email', () => {
    render(
      <PasswordResetModal isOpen={true} onClose={onCloseMock} initialEmail="prefill@example.com" />
    );
    expect(screen.getByText('パスワード再設定')).toBeInTheDocument();
    expect(screen.getByDisplayValue('prefill@example.com')).toBeInTheDocument();
  });

  it('calls toast.error when email is empty on submit', async () => {
    render(<PasswordResetModal isOpen={true} onClose={onCloseMock} initialEmail="" />);
    
    const submitBtn = screen.getByRole('button', { name: '送信する' });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('エラー', expect.objectContaining({ description: 'メールアドレスを入力してください' }));
    });
    expect(supabase.auth.resetPasswordForEmail).not.toHaveBeenCalled();
    expect(onCloseMock).not.toHaveBeenCalled();
  });

  it('calls resetPasswordForEmail and toast.success on successful reset', async () => {
    (supabase.auth.resetPasswordForEmail as any).mockResolvedValueOnce({ error: null });

    render(<PasswordResetModal isOpen={true} onClose={onCloseMock} initialEmail="user@example.com" />);

    const submitBtn = screen.getByRole('button', { name: '送信する' });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(supabase.auth.resetPasswordForEmail).toHaveBeenCalledWith('user@example.com', {
        redirectTo: `${window.location.origin}/update-password`,
      });
      expect(toast.success).toHaveBeenCalledWith('成功', expect.objectContaining({
        description: 'パスワード変更メールを送信しました。メールのリンクから新しいパスワードを設定してください。',
      }));
      expect(onCloseMock).toHaveBeenCalled();
    });
  });

  it('calls toast.error when resetPasswordForEmail returns an error', async () => {
    (supabase.auth.resetPasswordForEmail as any).mockResolvedValueOnce({
      error: { message: 'Reset failed' },
    });

    render(<PasswordResetModal isOpen={true} onClose={onCloseMock} initialEmail="user@example.com" />);

    const submitBtn = screen.getByRole('button', { name: '送信する' });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(supabase.auth.resetPasswordForEmail).toHaveBeenCalled();
      expect(toast.error).toHaveBeenCalledWith('エラー', expect.objectContaining({ description: 'Reset failed' }));
      expect(onCloseMock).not.toHaveBeenCalled();
    });
  });

  it('closes modal when cancel button is clicked', () => {
    render(<PasswordResetModal isOpen={true} onClose={onCloseMock} />);

    const cancelBtn = screen.getByRole('button', { name: 'キャンセル' });
    fireEvent.click(cancelBtn);

    expect(onCloseMock).toHaveBeenCalled();
  });
});
