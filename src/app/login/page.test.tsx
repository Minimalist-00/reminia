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
});
