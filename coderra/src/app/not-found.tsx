import Link from 'next/link'

/**
 * A 404 that offers a way forward rather than a joke. Someone reaching this may be a
 * child who mistyped a lesson address, so the links are the four places worth going.
 */
export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface-subtle px-5 py-16">
      <main id="main" className="w-full max-w-xl text-center">
        <p className="font-mono text-sm font-bold uppercase tracking-widest text-brand-strong">
          Page not found
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          That page is not here
        </h1>
        <p className="mt-4 text-lg text-ink-soft">
          Nothing has gone wrong — the address just does not match anything. Here is where
          most people are heading.
        </p>
        <ul className="mt-8 grid gap-3 text-left">
          {[
            { href: '/', label: 'Home' },
            { href: '/programmes', label: 'Programmes' },
            { href: '/book', label: 'Book a session' },
            { href: '/login', label: 'Sign in' },
          ].map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="block rounded-card border-2 border-line bg-surface px-5 py-4 font-semibold text-ink hover:border-brand hover:bg-brand-soft"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </div>
  )
}
