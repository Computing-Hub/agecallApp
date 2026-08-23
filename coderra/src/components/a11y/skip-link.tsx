/**
 * The first thing in the tab order: a way past the navigation. Visually hidden
 * until focused, never removed from the accessibility tree.
 */
export function SkipLink() {
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:border-2 focus:border-brand focus:bg-surface focus:px-5 focus:py-3 focus:font-semibold focus:text-ink"
    >
      Skip to main content
    </a>
  )
}
