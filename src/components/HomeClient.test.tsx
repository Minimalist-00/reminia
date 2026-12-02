import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { HomeClient } from './HomeClient';

// Mock SWR to return initialPeople as data
vi.mock('swr', () => ({
  default: vi.fn((key, fetcher, config) => ({
    data: config?.fallbackData || [],
    error: null,
    isLoading: false,
    mutate: vi.fn(),
  })),
  mutate: vi.fn(),
}));

// Mock hooks and contexts
vi.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key })
}));
vi.mock('@/hooks/useProfile', () => ({
  useProfile: () => ({ profile: { id: 'prof1', name: 'Test User' }, isLoading: false })
}));
vi.mock('@/hooks/useDisplaySettings', () => ({
  useDisplaySettings: () => ({ hideIntimacy: false, setHideIntimacy: vi.fn() })
}));
const mockUseAutoModal = vi.fn((_key: string) => ({
  isOpen: false,
  isCompleted: true,
  handleClose: vi.fn(),
  setDoNotShowAgain: vi.fn(),
  doNotShowAgain: false,
}));
vi.mock('@/hooks/useAutoModal', () => ({
  useAutoModal: (key: string) => mockUseAutoModal(key)
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() })
}));
vi.mock('@/utils/supabase/client', () => ({
  supabase: { from: vi.fn() }
}));

describe('HomeClient', () => {
  const mockPeople = [
    {
      id: '1',
      name: 'Alice',
      avatar_url: 'https://example.com/alice.jpg',
      created_at: '2023-01-01T00:00:00Z',
    },
    {
      id: '2',
      name: 'Bob',
      avatar_url: 'https://example.com/bob.jpg',
      created_at: '2023-01-02T00:00:00Z',
    }
  ] as any;

  it('renders correctly with initialPeople', () => {
    render(<HomeClient initialPeople={mockPeople} />);
    
    // Check if names are rendered
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('Bob')).toBeInTheDocument();
  });

  it('adds loading="lazy" to images for performance optimization', () => {
    render(<HomeClient initialPeople={mockPeople} />);
    
    const images = screen.getAllByRole('img');
    const avatarImages = images.filter(img => 
      img.getAttribute('src') === 'https://example.com/alice.jpg' || 
      img.getAttribute('src') === 'https://example.com/bob.jpg'
    );
    
    expect(avatarImages.length).toBeGreaterThan(0);
    avatarImages.forEach(img => {
      expect(img).toHaveAttribute('loading', 'lazy');
      expect(img).toHaveAttribute('decoding', 'async');
    });
  });

  it('temporarily hides BetaWelcomeModal and TutorialModal even when auto-open is triggered', () => {
    mockUseAutoModal.mockReturnValue({
      isOpen: true,
      isCompleted: true,
      handleClose: vi.fn(),
      setDoNotShowAgain: vi.fn(),
      doNotShowAgain: false,
    });

    render(<HomeClient initialPeople={mockPeople} />);

    expect(screen.queryByText('このアプリはベータ版です')).not.toBeInTheDocument();
    expect(screen.queryByText('ヘルプ')).not.toBeInTheDocument();
  });
});
