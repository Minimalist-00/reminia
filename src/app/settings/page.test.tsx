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
      getSession: vi.fn(() => ({ data: { session: { user: { id: 'test-user-id' } } } })),
      signOut: vi.fn(),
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

  it('calls toast.success on successful save', async () => {
    // Setup update to succeed
    const updateMock = vi.fn().mockReturnThis();
    const eqMock = vi.fn().mockResolvedValue({ error: null });
    (supabase.from as any).mockImplementation(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: { birth_date: '2000-01-01', theme: 'light', language: 'ja' }, error: null }),
      update: updateMock.mockImplementation(() => ({ eq: eqMock })),
    }));
    
    render(<SettingsPage />);
    
    // Wait for loading to finish
    await waitFor(() => {
      expect(screen.queryByText('読み込み中...')).not.toBeInTheDocument();
    });
    
    // Click save
    fireEvent.click(screen.getByRole('button', { name: '設定を保存' }));
    
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('保存しました', expect.objectContaining({ description: '設定を更新しました' }));
    });
  });

  it('calls toast.error on save failure', async () => {
    // Setup update to fail
    const updateMock = vi.fn().mockReturnThis();
    const eqMock = vi.fn().mockResolvedValue({ error: { message: 'Save failed' } });
    (supabase.from as any).mockImplementation(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: { birth_date: '2000-01-01', theme: 'light', language: 'ja' }, error: null }),
      update: updateMock.mockImplementation(() => ({ eq: eqMock })),
    }));
    
    render(<SettingsPage />);
    
    // Wait for loading to finish
    await waitFor(() => {
      expect(screen.queryByText('読み込み中...')).not.toBeInTheDocument();
    });
    
    // Click save
    fireEvent.click(screen.getByRole('button', { name: '設定を保存' }));
    
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('エラー', expect.objectContaining({ description: 'Save failed' }));
    });
  });
});
