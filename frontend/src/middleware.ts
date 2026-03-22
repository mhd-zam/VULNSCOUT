import { createMiddlewareClient } from '@supabase/auth-helpers-nextjs'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export async function middleware(req: NextRequest) {
  const res = NextResponse.next()

  // Create supabase middleware client
  try {
    const supabase = createMiddlewareClient({ req, res })
    const { data: { session } } = await supabase.auth.getSession()

    const { pathname } = req.nextUrl

    // Protected routes
    const protectedPaths = ['/dashboard', '/scans', '/history', '/profile']
    const isProtectedPath = protectedPaths.some(path => pathname.startsWith(path))

    // Auth routes (redirect to dashboard if already logged in)
    const authPaths = ['/login', '/signup']
    const isAuthPath = authPaths.some(path => pathname.startsWith(path))

    if (isProtectedPath && !session) {
      const redirectUrl = new URL('/login', req.url)
      redirectUrl.searchParams.set('redirect', pathname)
      return NextResponse.redirect(redirectUrl)
    }

    if (isAuthPath && session) {
      return NextResponse.redirect(new URL('/dashboard', req.url))
    }
  } catch (error) {
    // If Supabase is not configured, allow access (dev mode)
    console.warn('Supabase middleware error:', error)
  }

  return res
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|robots.txt).*)',
  ],
}
