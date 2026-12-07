// A small "i" that explains a term on hover, keyboard focus or tap.
// Pure CSS, so it works in server components.
// align: where the box opens. 'right' keeps it on screen for columns near the right edge.
// before: the i sits in front of its text (spacing on its right) instead of after it
export default function InfoTip({ text, label = 'What this means', align = 'center', before = false }: { text: string; label?: string; align?: 'center' | 'right' | 'left'; before?: boolean }) {
  const place = align === 'right' ? 'right-0' : align === 'left' ? 'left-0' : 'left-1/2 -translate-x-1/2'
  return (
    <span className={`group relative inline-flex shrink-0 align-middle ${before ? 'mr-2' : 'ml-1'}`}>
      <button
        type="button"
        aria-label={`${label}: ${text}`}
        className="flex h-4 w-4 items-center justify-center rounded-full border border-[rgb(var(--muted)/0.6)] font-serif text-[10px] italic leading-none text-[rgb(var(--muted))] hover:border-[rgb(var(--ink))] hover:text-[rgb(var(--ink))]"
      >
        i
      </button>
      <span
        role="tooltip"
        className={`pointer-events-none absolute ${place} top-full z-40 mt-1.5 hidden w-64 whitespace-normal rounded-md border border-[rgb(var(--gloss)/0.6)] bg-[rgb(var(--canvas))] px-3 py-2 text-left text-xs font-normal normal-case leading-snug tracking-normal text-[rgb(var(--ink))] shadow-lg group-hover:block group-focus-within:block`}
      >
        {text}
      </span>
    </span>
  )
}
