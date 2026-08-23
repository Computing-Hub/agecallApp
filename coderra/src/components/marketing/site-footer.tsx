import Link from 'next/link'

const GROUPS = [
  {
    title: 'Learn',
    links: [
      { href: '/programmes', label: 'All programmes' },
      { href: '/explorer', label: 'Explorer (9–12)' },
      { href: '/coder', label: 'Coder (12–16)' },
      { href: '/gcse', label: 'GCSE Computer Science' },
      { href: '/how-we-teach', label: 'How we teach' },
    ],
  },
  {
    title: 'Practical',
    links: [
      { href: '/pricing', label: 'Pricing' },
      { href: '/book', label: 'Book a session' },
      { href: '/parents', label: 'For parents' },
      { href: '/about', label: 'Your tutor' },
      { href: '/contact', label: 'Contact' },
    ],
  },
  {
    title: 'Policies',
    links: [
      { href: '/safeguarding', label: 'Safeguarding' },
      { href: '/privacy', label: 'Privacy' },
      { href: '/terms', label: 'Terms and conditions' },
    ],
  },
] as const

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-surface-subtle">
      <div className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="font-bold text-ink">Coderra Neurodiverse Computing</p>
            <p className="mt-2 max-w-xs text-sm text-ink-soft">
              Specialist online Computer Science tuition, designed around the learner.
              Part of Coderra, Jersey, Channel Islands.
            </p>
          </div>
          {GROUPS.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h2 className="text-sm font-bold uppercase tracking-wide text-ink-muted">
                {group.title}
              </h2>
              <ul className="mt-3 space-y-1">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="inline-flex min-h-10 items-center text-[15px] text-ink-soft hover:text-brand-strong hover:underline"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <p className="mt-10 border-t border-line pt-6 text-sm text-ink-muted">
          Coderra Neurodiverse Computing is an education service. It does not provide
          medical, diagnostic or therapeutic services, and nothing on this site should be
          read as clinical advice.
        </p>
      </div>
    </footer>
  )
}
