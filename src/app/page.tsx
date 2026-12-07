import InfoTip from '@/components/scorecard/info-tip'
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
      <AppHeader align="mx-auto max-w-7xl px-4 sm:px-6" titleHref={null} showLogout />

      <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        <h1 className="flex items-center text-2xl font-semibold">
          Humor flavors
          <InfoTip align="left" text="A flavor is a recipe of prompts that writes captions. Pick one, then open a tool for it. To see how voters rated each flavor, open Flavor Scorecard in the top menu." />
        </h1>
        <div className="mt-6">
          <FlavorWorkbench flavors={flavorsWithFavorites} />
        </div>
      </div>
    </main>
  )
}
