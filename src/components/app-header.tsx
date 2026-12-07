'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Bell, Search, Settings } from 'lucide-react'

import AppSwitcher from '@/components/app-switcher'

import ThemeToggle from '@/components/theme-toggle'
import TimezoneSelect from '@/components/timezone-select'
import { matchesSearch } from '@/utils/flavor-search'

type AppHeaderProps = {
  showLogout?: boolean
  titleHref?: string | null
  // The page body's width and side padding, so the header's text lines up with the page's
  align?: string
}

const siteTitle = process.env.NEXT_PUBLIC_SITE_TITLE ?? 'The Matrix'

// The two places a reviewer needs; every other tool is one click from Flavors.
const NAV = [
  { label: 'Flavors', href: '/' },
  { label: 'Flavor Scorecard', href: '/flavor-scorecard' },
]

const PAGES = [
  { label: 'Flavor Scorecard', href: '/flavor-scorecard', hint: 'Which flavors voters like most' },
  { label: 'Flavors', href: '/', hint: 'Pick a flavor and a tool' },
  { label: 'Run archive', href: '/runs', hint: 'All runs, all flavors' },
  { label: 'Daily jokes', href: '/daily-jokes', hint: 'The daily joke feed' },
  { label: 'Sidechat event clusters', href: '/sidechat-events', hint: 'Recent posts grouped by event' },
  { label: 'Sidechat topics', href: '/sidechat-topics', hint: 'Posts vs. the Student Brain topics' },
  { label: 'Find Meme for Columbia Context', href: '/find-meme', hint: 'Best-fit meme templates for a moment' },
  { label: 'Caption Generator', href: '/caption', hint: 'Captions' },
  { label: 'Image Gallery', href: '/image', hint: 'Images' },
  { label: 'Humor Flavors List', href: '/humor-flavor', hint: 'Every flavor in a list' },
  { label: 'Humor Flavor Steps', href: '/humor-flavor-step', hint: 'Every flavor step' },
]

type FlavorHit = { id: number; slug: string; description: string | null }
type Result = { key: string; label: string; hint: string; href: string; group: string }

export default function AppHeader({ showLogout = true, titleHref, align = 'px-6' }: AppHeaderProps) {
  const router = useRouter()
  const pathname = usePathname()
  const resolvedTitleHref = titleHref === undefined ? '/' : titleHref

  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [flavors, setFlavors] = useState<FlavorHit[] | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const settingsRef = useRef<HTMLDivElement>(null)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const notificationsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen((open) => !open)
      }
    }
    const onDown = (e: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) setSettingsOpen(false)
      if (notificationsRef.current && !notificationsRef.current.contains(e.target as Node)) setNotificationsOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onDown)
    }
  }, [])

  // Flavor names load the first time search opens (signed-in users only)
  useEffect(() => {
    if (!searchOpen || flavors !== null || !showLogout) return
    fetch('/api/flavor-list')
      .then((r) => (r.ok ? r.json() : []))
      .then((rows: FlavorHit[]) => setFlavors(rows))
      .catch(() => setFlavors([]))
  }, [searchOpen, flavors, showLogout])

  const results = useMemo<Result[]>(() => {
    const q = query.trim()
    const flavorHits = q
      ? (flavors ?? [])
          .filter((f) => matchesSearch(q, f.slug, f.description))
          .slice(0, 8)
          .map((f) => ({ key: `f${f.id}`, label: f.slug, hint: f.description ?? '', href: `/humor-flavor/${f.id}`, group: 'Flavors' }))
      : []
    const pageHits = PAGES.filter((p) => !q || matchesSearch(q, p.label, p.hint)).map((p) => ({
      key: p.href,
      label: p.label,
      hint: p.hint,
      href: p.href,
      group: 'Pages',
    }))
    const scorecard = q && showLogout
      ? [{ key: 'sc', label: `“${q}” on the Flavor Scorecard`, hint: 'See how voters rated matching flavors', href: `/flavor-scorecard?q=${encodeURIComponent(q)}`, group: 'Scorecard' }]
      : []
    return [...flavorHits, ...scorecard, ...pageHits]
  }, [query, flavors, showLogout])

  const close = () => {
    setSearchOpen(false)
    setQuery('')
    setActive(0)
  }
  const go = (href: string) => {
    close()
    router.push(href)
  }

  const onSearchKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => (results.length ? (i + 1) % results.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => (results.length ? (i - 1 + results.length) % results.length : 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (results[active]) go(results[active].href)
    } else if (e.key === 'Escape') close()
  }

  const iconButton =
    'flex h-8 w-8 items-center justify-center rounded-lg border border-[rgb(var(--muted)/0.35)] text-[rgb(var(--muted))] transition hover:text-[rgb(var(--foreground))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--accent-strong))]'

  return (
    <div className="relative">
      <header className="sticky top-0 z-30 w-full border-b border-[rgb(var(--ink)/0.08)] bg-[rgb(var(--panel)/0.85)] backdrop-blur">
        <div className={`flex h-12 w-full items-center gap-6 ${align}`}>
          {resolvedTitleHref ? (
            <Link href={resolvedTitleHref} className="text-sm font-semibold text-[rgb(var(--on-panel))] hover:text-[rgb(var(--accent-strong))]">
              {siteTitle}
            </Link>
          ) : (
            <span className="text-sm font-semibold text-[rgb(var(--on-panel))]">{siteTitle}</span>
          )}

          {showLogout ? (
            <nav className="hidden items-center gap-1 sm:flex">
              {NAV.map((n) => {
                const on = n.href === '/' ? pathname === '/' : pathname?.startsWith(n.href)
                return (
                  <Link
                    key={n.href}
                    href={n.href}
                    className={`rounded-md px-2.5 py-1.5 text-sm transition ${
                      on ? 'bg-[rgb(var(--primary)/0.15)] font-medium text-[rgb(var(--accent-strong))]' : 'text-[rgb(var(--muted))] hover:text-[rgb(var(--ink))]'
                    }`}
                  >
                    {n.label}
                  </Link>
                )
              })}
            </nav>
          ) : null}

          {showLogout ? (
            <>
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="ml-auto hidden h-8 w-64 items-center gap-2 rounded-lg border border-[rgb(var(--muted)/0.35)] px-3 text-left text-xs text-[rgb(var(--muted))] transition hover:border-[rgb(var(--muted)/0.6)] md:flex"
          >
            <Search className="h-4 w-4" aria-hidden />
            <span className="flex-1">Search flavors and pages</span>
            <kbd className="text-[10px]">⌘K</kbd>
          </button>
          <button type="button" onClick={() => setSearchOpen(true)} aria-label="Search" className={`ml-auto md:hidden ${iconButton}`}>
            <Search className="h-4 w-4" />
          </button>

            </>
          ) : null}

          <div className={`flex items-center gap-2 ${showLogout ? '' : 'ml-auto'}`}>
            <div className="relative" ref={notificationsRef}>
              <button
                type="button"
                onClick={() => setNotificationsOpen((v) => !v)}
                aria-label="Notifications"
                className={`relative ${iconButton}`}
              >
                <Bell className="h-4 w-4" />
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-indigo-500 animate-pulse" />
              </button>
              {notificationsOpen ? (
                <div className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-xl border border-[rgb(var(--ink)/0.1)] bg-[rgb(var(--panel))] p-4 shadow-2xl">
                  <div className="mb-2 flex items-center justify-between border-b border-[rgb(var(--ink)/0.08)] pb-2">
                    <span className="text-xs font-semibold text-[rgb(var(--foreground))]">Notifications</span>
                    <span className="cursor-pointer text-[10px] font-medium text-indigo-500 hover:underline">Mark all read</span>
                  </div>
                  <div className="text-[11px] leading-tight text-[rgb(var(--muted))]">
                    <p className="font-semibold text-[rgb(var(--foreground))]">Meme scan complete</p>
                    <p className="mt-0.5">Found 8 matching captions for target query</p>
                    <span className="text-[9px] text-[rgb(var(--muted))]">5 mins ago</span>
                  </div>
                </div>
              ) : null}
            </div>
            <AppSwitcher />
            <div className="relative" ref={settingsRef}>
              <button
                type="button"
                onClick={() => setSettingsOpen((v) => !v)}
                aria-expanded={settingsOpen}
                aria-label="Display settings"
                title="Display settings"
                className={iconButton}
              >
                <Settings className="h-4 w-4" />
              </button>
              {settingsOpen ? (
                <div className="absolute right-0 top-full z-50 mt-2 w-72 space-y-4 rounded-xl border border-[rgb(var(--ink)/0.1)] bg-[rgb(var(--panel))] p-4 shadow-xl">
                  <div>
                    <p className="mb-1.5 text-xs font-medium text-[rgb(var(--muted))]">Time zone for dates</p>
                    <TimezoneSelect />
                  </div>
                  <div>
                    <p className="mb-1.5 text-xs font-medium text-[rgb(var(--muted))]">Theme</p>
                    <ThemeToggle variant="inline" />
                  </div>
                </div>
              ) : null}
            </div>
            {showLogout ? (
              <form action="/auth/logout" method="post">
                <button
                  type="submit"
                  className="inline-flex h-8 items-center rounded-lg border border-[rgb(var(--muted)/0.35)] px-3 text-xs font-medium text-[rgb(var(--muted))] transition hover:text-[rgb(var(--foreground))]"
                >
                  Log out
                </button>
              </form>
            ) : null}
          </div>
        </div>
      </header>

      {searchOpen ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={close} />
          <div className="relative z-50 flex max-h-[70vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-[rgb(var(--ink)/0.1)] bg-[rgb(var(--panel))] shadow-2xl">
            <div className="flex items-center gap-2 border-b border-[rgb(var(--ink)/0.08)] px-4">
              <Search className="h-4 w-4 text-[rgb(var(--muted))]" aria-hidden />
              <input
                autoFocus
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setActive(0)
                }}
                onKeyDown={onSearchKey}
                placeholder="Type a flavor or page, e.g. lifecycle test"
                aria-label="Search flavors and pages"
                className="h-12 w-full bg-transparent text-sm text-[rgb(var(--foreground))] focus:outline-none"
              />
              <button type="button" onClick={close} className="rounded px-1.5 py-0.5 text-[10px] text-[rgb(var(--muted))] hover:bg-[rgb(var(--ink)/0.06)]">
                Esc
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-2">
              {query.trim() && showLogout && flavors === null ? (
                <p className="px-3 py-2 text-xs text-[rgb(var(--muted))]">Loading flavors…</p>
              ) : null}
              {results.length === 0 ? (
                <p className="px-3 py-6 text-center text-sm text-[rgb(var(--muted))]">Nothing matches &ldquo;{query}&rdquo;.</p>
              ) : (
                results.map((r, i) => (
                  <div key={r.key}>
                    {i === 0 || results[i - 1].group !== r.group ? (
                      <p className="px-3 pb-1 pt-2 text-xs font-medium text-[rgb(var(--muted))]">{r.group}</p>
                    ) : null}
                    <button
                      type="button"
                      onMouseEnter={() => setActive(i)}
                      onClick={() => go(r.href)}
                      className={`flex w-full flex-col rounded-lg px-3 py-2 text-left ${
                        i === active ? 'bg-[rgb(var(--primary)/0.15)]' : 'hover:bg-[rgb(var(--ink)/0.04)]'
                      }`}
                    >
                      <span className="text-sm font-medium text-[rgb(var(--foreground))]">{r.label}</span>
                      {r.hint ? <span className="truncate text-xs text-[rgb(var(--muted))]">{r.hint}</span> : null}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
