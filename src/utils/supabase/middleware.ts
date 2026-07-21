import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const pathname = request.nextUrl.pathname
  const isLandingPage = pathname === '/'
  const isAuthRoute = pathname.startsWith('/login') || pathname.startsWith('/signup') || pathname.startsWith('/update-password')
  const isPublicRoute = isLandingPage || isAuthRoute

  // CookieにSupabaseの認証トークンが存在しない、かつパブリックルートの場合はネットワークリクエスト(getUser)をスキップ
  const hasAuthCookie = request.cookies.getAll().some(c => c.name.includes('auth-token') || c.name.startsWith('sb-'));
  if (!hasAuthCookie && isPublicRoute) {
    return supabaseResponse
  }

  const { data: { user } } = await supabase.auth.getUser()

  // 未ログインでパブリック以外の保護されたルートにアクセスした場合 -> /login へリダイレクト
  if (!user && !isPublicRoute) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  // ログイン済みで / や /login /signup にアクセスした場合 -> /app へリダイレクト
  if (user && isPublicRoute) {
    const url = request.nextUrl.clone()
    url.pathname = '/app'
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}
