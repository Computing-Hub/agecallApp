'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { DisplayModeMenu } from '@/components/a11y/display-mode'

/**
 * Plain-language navigation. Six items, no mega-menu, no hover-only dropdowns —
 * the whole point is that a visitor can see every route at a glance and reach it
 * with one tap or one Tab.
 */
const LINKS = [
  { href: '/programmes', label: 'Programmes' },
  { href: '/how-we-teach', label: 'How we teach' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/parents', label: 'For parents' },
  { href: '/about', label: 'Your tutor' },
  { href: '/contact', label: 'Contact' },
] as const

export function SiteNav() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  // Route change closes the mobile menu; leaving it open would strand focus.
  useEffect(() => {
    setOpen(false)
  }, [pathname])

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-4 px-5 py-3 sm:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 font-bold text-ink"
          aria-label="Coderra Neurodiverse Computing — home"
        >
          <span
            aria-hidden="true"
            className="grid h-10 w-10 place-items-center rounded-xl bg-brand font-mono text-lg font-bold text-white"
          >
            &gt;_
          </span>
          <span className="leading-tight">
            <span className="block text-base">Coderra</span>
            <span className="block text-xs font-semibold text-ink-muted">
              Neurodiverse Computing
            </span>
          </span>
        </Link>

        <nav aria-label="Main" className="ml-auto hidden wide:block">
          <ul className="flex items-center gap-1">
            {LINKS.map((link) => {
              const active = pathname.startsWith(link.href)
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? 'page' : undefined}
                    className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-lg px-2.5 py-2 text-[15px] font-semibold ${
                      active
                        ? 'bg-brand-soft text-brand-strong'
                        : 'text-ink-soft hover:bg-surface-subtle hover:text-ink'
                    }`}
                  >
                    {link.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-2 wide:ml-0">
          <div className="hidden md:block">
            <DisplayModeMenu />
          </div>
          <Link
            href="/login"
            className="hidden min-h-11 items-center whitespace-nowrap rounded-xl px-2.5 py-2 text-[15px] font-semibold text-ink-soft hover:bg-surface-subtle md:inline-flex"
          >
            Sign in
          </Link>
          <Link
            href="/book"
            className="inline-flex min-h-11 items-center whitespace-nowrap rounded-xl bg-brand px-4 py-2 text-[15px] font-semibold text-white hover:bg-brand-strong"
          >
            {/* The full label does not fit beside the logo and the menu button on a
                small phone, and a header that overflows sideways is worse than a
                shorter word. */}
            <span className="sm:hidden">Book</span>
            <span className="hidden sm:inline">Book a session</span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border-2 border-line wide:hidden"
          >
            <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
            <span aria-hidden="true" className="text-xl font-bold">
              {open ? '×' : '≡'}
            </span>
          </button>
        </div>
      </div>

      {open ? (
        <nav
          id="mobile-nav"
          aria-label="Main"
          className="border-t border-line bg-surface wide:hidden"
        >
          <ul className="mx-auto w-full max-w-6xl px-5 py-3 sm:px-8">
            {[...LINKS, { href: '/login', label: 'Sign in' }].map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="block min-h-12 border-b border-line py-3 text-lg font-semibold text-ink"
                >
                  {link.label}
                </Link>
              </li>
            ))}
            <li className="pt-4 md:hidden">
              <DisplayModeMenu />
            </li>
          </ul>
        </nav>
      ) : null}
    </header>
  )
}
