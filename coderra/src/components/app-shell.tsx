import Link from 'next/link'
import { DisplayModeMenu } from '@/components/a11y/display-mode'
import { signOut } from '@/app/login/actions'
import type { Role } from '@/lib/data/types'

/**
 * The signed-in chrome. Intentionally quieter than the marketing header: a student
 * on this screen is here to do one lesson, and every extra link is one more thing to
 * decide about.
 */
export function AppShell({
  role,
  name,
  areaLabel,
  links,
  children,
}: {
  role: Role
  name: string
  areaLabel: string
  links: readonly { href: string; label: string }[]
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen flex-col bg-surface-subtle">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-4 gap-y-3 px-5 py-3 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5 font-bold text-ink">
            <span
              aria-hidden="true"
              className="grid h-9 w-9 place-items-center rounded-lg bg-brand font-mono text-base font-bold text-white"
            >
              &gt;_
            </span>
            <span className="leading-tight">
              <span className="block text-sm">Coderra</span>
              <span className="block text-xs font-semibold text-ink-muted">
                {areaLabel}
              </span>
            </span>
          </Link>

          {links.length > 0 ? (
            <nav aria-label={areaLabel} className="order-3 w-full sm:order-none sm:w-auto">
              <ul className="flex flex-wrap gap-1">
                {links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="inline-flex min-h-11 items-center rounded-lg px-3 py-2 text-[15px] font-semibold text-ink-soft hover:bg-surface-subtle hover:text-ink"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}

          <div className="ml-auto flex items-center gap-2">
            <DisplayModeMenu />
            <span className="hidden text-sm text-ink-muted sm:inline">
              {name}
              <span className="sr-only"> — signed in as {role.toLowerCase()}</span>
            </span>
            <form action={signOut}>
              <button
                type="submit"
                className="inline-flex min-h-11 items-center rounded-xl border-2 border-line px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-subtle"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>

      <main id="main" className="flex-1">
        {children}
      </main>
    </div>
  )
}
