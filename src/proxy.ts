import { NextResponse, type NextRequest } from 'next/server'

import { LOGIN_STAMP } from '@/utils/login-stamp'

// Supabase keeps a sign-in for months, so anyone who had signed in once on a
// browser walked straight in later without a password. The password form now
// also sets a short-lived stamp cookie; a Supabase session without that stamp
// is cleared and the visitor is sent to sign in again.
const isAuthCookie = (name: string) => name.startsWith('sb-') && name.includes('auth-token')

export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname
  if (path.startsWith('/auth/') || path.startsWith('/login')) return NextResponse.next()

  const authCookies = request.cookies.getAll().filter((c) => isAuthCookie(c.name))
  if (!authCookies.length || request.cookies.has(LOGIN_STAMP)) return NextResponse.next()

  const isPage = !path.startsWith('/api/')
  const response = isPage
    ? NextResponse.redirect(new URL(`/login?message=${encodeURIComponent('Please sign in with your email and password.')}`, request.url))
    : NextResponse.json({ error: 'Sign in again.' }, { status: 401 })
  authCookies.forEach((c) => response.cookies.delete(c.name))
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon|robots.txt).*)'],
}
