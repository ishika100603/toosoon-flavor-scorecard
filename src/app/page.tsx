import Link from 'next/link'
import { redirect } from 'next/navigation'

import FlavorWorkbench from '@/components/flavor-workbench'
import AppHeader from '@/components/app-header'
import { createClient } from '@/utils/supabase/server'

export default async function HomePage() {
  const supabase = await createClient({ readOnly: true })
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // The flavor tooling is login-only; Find Meme lives on its own public page
  // at /find-meme, linked from the side menu.
  const { data: humorFlavors } = user
    ? await supabase
        .from('humor_flavors')
        .select(
          'id, slug, description, created_datetime_utc, modified_datetime_utc, is_pinned'
        )
        .order('created_datetime_utc', { ascending: false })
    : { data: null }

  // The user's hearts (RLS already scopes rows to the signed-in user).
  const { data: favoriteRows } = user
    ? await supabase
        .from('humor_flavor_favorites')
        .select('flavor_id')
        .eq('is_favorite', true)
    : { data: null }
  const favoriteIds = new Set((favoriteRows ?? []).map((r) => r.flavor_id))

  // Direction per flavor: reverse (text-first) flavors are the ones with an
  // R1 chain step — there is no schema flag. One query covers all flavors.
  const { data: reverseStepRows } = user
    ? await supabase
        .from('humor_flavor_steps')
        .select('humor_flavor_id')
        .like('description', 'R1%')
    : { data: null }
  const textFirstIds = new Set(
    (reverseStepRows ?? []).map((r) => r.humor_flavor_id)
  )

  const flavorsWithFavorites = (humorFlavors ?? []).map((f) => ({
    ...f,
    is_favorite: favoriteIds.has(f.id),
    direction: textFirstIds.has(f.id)
      ? ('text-first' as const)
      : ('image-first' as const),
  }))

  // Signed-out visitors go to sign-in; the page has nothing for them otherwise
  if (!user) redirect('/login')

  return (
    <main className="relative flex min-h-screen flex-col">
      <AppHeader titleHref={null} showLogout />

      <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold">Humor flavors</h1>
            <p className="mt-1 text-sm text-[rgb(var(--muted))]">
              A flavor is a recipe of prompts that writes captions. Pick one, then open a tool for it.
            </p>
          </div>
          <Link
            href="/flavor-scorecard"
            className="group flex items-center gap-3 rounded-xl border border-[rgb(var(--primary)/0.5)] bg-[rgb(var(--primary)/0.12)] px-4 py-2.5 transition hover:border-[rgb(var(--primary))]"
          >
            <span className="text-xl" aria-hidden>👍</span>
            <span className="flex flex-col">
              <span className="text-sm font-semibold text-[rgb(var(--accent-strong))]">Flavor Scorecard →</span>
              <span className="text-xs text-[rgb(var(--muted))]">Which flavors real voters liked most</span>
            </span>
          </Link>
        </div>
        <div className="mt-6">
          <FlavorWorkbench flavors={flavorsWithFavorites} />
        </div>
      </div>
    </main>
  )
}
