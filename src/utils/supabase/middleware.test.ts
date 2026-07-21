import { describe, it, expect, vi, beforeEach } from 'vitest';
import { updateSession } from './middleware';
import { NextRequest, NextResponse } from 'next/server';

vi.mock('@supabase/ssr', () => ({
  createServerClient: vi.fn(),
}));

import { createServerClient } from '@supabase/ssr';

describe('updateSession middleware', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('redirects unauthenticated user from protected routes to /login', async () => {
    (createServerClient as any).mockReturnValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: null } }),
      },
    });

    const req = new NextRequest('http://localhost:3000/app');
    // Add auth cookie token to force auth check
    req.cookies.set('sb-access-token', 'dummy');

    const res = await updateSession(req);
    expect(res.status).toBe(307); // Next.js redirect status
    expect(res.headers.get('location')).toBe('http://localhost:3000/login');
  });

  it('allows unauthenticated user to access landing page at /', async () => {
    (createServerClient as any).mockReturnValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: null } }),
      },
    });

    const req = new NextRequest('http://localhost:3000/');
    const res = await updateSession(req);
    expect(res.status).toBe(200);
  });

  it('redirects authenticated user from / or /login to /app', async () => {
    (createServerClient as any).mockReturnValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'user-123' } } }),
      },
    });

    const req = new NextRequest('http://localhost:3000/login');
    req.cookies.set('sb-access-token', 'dummy');

    const res = await updateSession(req);
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe('http://localhost:3000/app');
  });
});
