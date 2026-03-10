import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Better Auth uses 'better-auth.session_token' as the default cookie name
const SESSION_COOKIE = 'better-auth.session_token'

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const sessionToken = request.cookies.get(SESSION_COOKIE)?.value
  const isAuthenticated = Boolean(sessionToken)

  const isProtectedRoute =
    pathname.startsWith('/dashboard') || pathname.startsWith('/tasks')
  const isAuthRoute = pathname === '/login' || pathname === '/signup'

  if (isProtectedRoute && !isAuthenticated) {
    const url = new URL('/login', request.url)
    url.searchParams.set('from', pathname)
    return NextResponse.redirect(url)
  }

  if (isAuthRoute && isAuthenticated) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/dashboard/:path*', '/tasks/:path*', '/login', '/signup'],
}
