import { NextResponse } from 'next/server'

import { stampLogin } from '@/utils/login-stamp'
import { createClient } from '@/utils/supabase/server'

// Email + password sign-in for a personal Supabase copy of the course data, where
// Google OAuth isn't set up. On by default on localhost; a deployment opts in with
// NEXT_PUBLIC_ENABLE_EMAIL_LOGIN=true. Same admin check as /auth/callback.
const isLocal = (url: URL) => ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
const emailLoginOn = (url: URL) => isLocal(url) || process.env.NEXT_PUBLIC_ENABLE_EMAIL_LOGIN === 'true'

export async function POST(request: Request) {
  const url = new URL(request.url)
  const back = (message: string) =>
    NextResponse.redirect(`${url.origin}/login?message=${encodeURIComponent(message)}`, 303)

  if (!emailLoginOn(url)) return back('Email sign-in is turned off for this site.')

  const form = await request.formData()
  const email = String(form.get('email') ?? '').trim()
  const password = String(form.get('password') ?? '')
  if (!email || !password) return back('Enter your email and password.')

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error || !data.user) {
    // Say what went wrong in plain words; a sleeping database looks like a network error
    const msg = error?.message ?? ''
    if (/invalid login credentials/i.test(msg)) return back("That email and password don't match. Check for typos and try again.")
    if (/email not confirmed/i.test(msg)) return back('This account has not been confirmed yet. Ask the project owner to confirm it.')
    if (!msg || /fetch|network|timeout|503|502|ECONN/i.test(msg))
      return back('The database is waking up or unreachable. Wait a minute and try again.')
    return back(msg)
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('is_superadmin,is_matrix_admin')
    .eq('id', data.user.id)
    .single<{ is_superadmin: boolean | null; is_matrix_admin: boolean | null }>()

  if (profile?.is_superadmin !== true && profile?.is_matrix_admin !== true) {
    await supabase.auth.signOut({ scope: 'local' })
    return back("Signed in, but this account doesn't have access to the Flavor Scorecard yet. Ask the project owner to add you.")
  }

  return stampLogin(NextResponse.redirect(new URL('/', url.origin), 303), url.protocol === 'https:')
}
