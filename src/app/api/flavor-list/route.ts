import { NextResponse } from 'next/server'

import { createClient } from '@/utils/supabase/server'

// Flavor names for the header search, so it finds flavors and not just pages.
export async function GET() {
  const supabase = await createClient({ readOnly: true })
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json([], { status: 401 })

  const { data } = await supabase
    .from('humor_flavors')
    .select('id, slug, description')
    .order('created_datetime_utc', { ascending: false })
  return NextResponse.json(data ?? [])
}
