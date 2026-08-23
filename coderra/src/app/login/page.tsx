import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Callout, Card } from '@/components/ui'
import { SiteFooter } from '@/components/marketing/site-footer'
import { getSession, homeForRole } from '@/lib/auth/guards'
import { DEMO_ACCOUNTS } from '@/lib/data/seed'
import { signIn } from './actions'
import { LoginForm } from './login-form'

export const metadata: Metadata = { title: 'Sign in' }

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>
}) {
  // Already signed in? Go where you belong rather than looking at a login form.
  const session = await getSession()
  if (session) redirect(homeForRole(session.role))

  const { denied } = await searchParams

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-line">
        <div className="mx-auto w-full max-w-6xl px-5 py-4 sm:px-8">
          <Link href="/" className="inline-flex items-center gap-2.5 font-bold text-ink">
            <span
              aria-hidden="true"
              className="grid h-10 w-10 place-items-center rounded-xl bg-brand font-mono text-lg font-bold text-white"
            >
              &gt;_
            </span>
            Coderra
          </Link>
        </div>
      </header>

      <main id="main" className="flex-1 bg-surface-subtle">
        <div className="mx-auto grid w-full max-w-5xl gap-8 px-5 py-14 sm:px-8 lg:grid-cols-[1fr_1fr] lg:items-start">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-ink">Sign in</h1>
            <p className="mt-3 text-lg text-ink-soft prose-measure">
              Students, parents and tutors each see a different area. Signing in takes you
              straight to yours.
            </p>

            {denied ? (
              <p
                role="alert"
                className="mt-5 rounded-xl border-2 border-[#8f2a12] bg-[#fdeee9] p-4 font-semibold text-[#8f2a12]"
              >
                You do not have access to that page with this account.
              </p>
            ) : null}

            <Card className="mt-6">
              <LoginForm action={signIn} />
            </Card>

            <p className="mt-5 text-ink-soft">
              No account yet?{' '}
              <Link href="/book" className="font-semibold text-brand-strong underline">
                Book an introductory session
              </Link>{' '}
              — we set accounts up afterwards, and student accounts are always created by
              us and linked to a parent.
            </p>
          </div>

          <div className="grid gap-5">
            <Callout title="Demo accounts" tone="accent">
              <p>
                This is a prototype running on demo data that resets when the server
                restarts. Use any of these to look around:
              </p>
              <table className="mt-3 w-full text-left text-sm">
                <caption className="sr-only">Demo sign-in details</caption>
                <thead>
                  <tr>
                    <th scope="col" className="pb-2 font-bold text-ink">Role</th>
                    <th scope="col" className="pb-2 font-bold text-ink">Email</th>
                    <th scope="col" className="pb-2 font-bold text-ink">Password</th>
                  </tr>
                </thead>
                <tbody className="font-mono">
                  {DEMO_ACCOUNTS.map((account) => (
                    <tr key={account.email} className="border-t border-line/60">
                      <td className="py-1.5 pr-3 font-sans">{account.role}</td>
                      <td className="py-1.5 pr-3">{account.email}</td>
                      <td className="py-1.5">{account.password}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Callout>

            <Callout title="How accounts work here" tone="neutral">
              <ul className="space-y-2">
                <li>A student record cannot exist without a linked parent or guardian.</li>
                <li>Student accounts are created by us, never self-service.</li>
                <li>A parent sees only their own child, never anybody else’s.</li>
                <li>There is no private messaging in this platform at all.</li>
              </ul>
            </Callout>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
