import type { NextResponse } from 'next/server'

// Set only when someone signs in with their password (see src/proxy.ts).
export const LOGIN_STAMP = 'sc_login'
const HOURS = 8

export function stampLogin(response: NextResponse, secure: boolean) {
  response.cookies.set(LOGIN_STAMP, '1', {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: HOURS * 60 * 60,
  })
  return response
}

export function clearLoginStamp(response: NextResponse) {
  response.cookies.delete(LOGIN_STAMP)
  return response
}
