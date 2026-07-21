import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoriesClient } from './MemoriesClient';

vi.mock('swr', () => ({
  default: vi.fn((key, fetcher, config) => ({
    data: config?.fallbackData || [],
    error: null,
    isLoading: false,
    mutate: vi.fn(),
  })),
  mutate: vi.fn(),
}));

vi.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key })
}));
vi.mock('@/hooks/useProfile', () => ({
  useProfile: () => ({ profile: { id: 'prof1', name: 'Test User' }, isLoading: false })
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), pathname: '/memories' }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/utils/supabase/client', () => ({
  supabase: { from: vi.fn() }
}));

describe('MemoriesClient', () => {
  const mockMemories = [
    {
      id: '1',
      title: 'Summer Trip',
      thumbnail_url: 'https://example.com/summer.jpg',
      created_at: '2023-08-01T00:00:00Z',
    },
    {
      id: '2',
      title: 'Winter Skiing',
      image_urls: ['https://example.com/winter.jpg'],
      created_at: '2023-12-01T00:00:00Z',
    }
  ] as any;

  it('renders correctly with initialMemories', () => {
    render(<MemoriesClient initialMemories={mockMemories} />);
    
    expect(screen.getByText('Summer Trip')).toBeInTheDocument();
    expect(screen.getByText('Winter Skiing')).toBeInTheDocument();
  });

  it('adds loading="lazy" to memory images for performance optimization', () => {
    render(<MemoriesClient initialMemories={mockMemories} />);
    
    const images = screen.getAllByRole('img');
    const memoryImages = images.filter(img => 
      img.getAttribute('src') === 'https://example.com/summer.jpg' || 
      img.getAttribute('src') === 'https://example.com/winter.jpg'
    );
    
    expect(memoryImages.length).toBeGreaterThan(0);
    memoryImages.forEach(img => {
      expect(img).toHaveAttribute('loading', 'lazy');
      expect(img).toHaveAttribute('decoding', 'async');
    });
  });
});
