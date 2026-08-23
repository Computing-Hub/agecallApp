import type { ReactNode } from 'react'

/**
 * Policy page furniture. Policies are published as readable web pages rather than
 * downloadable PDFs — a parent should be able to check the recording policy on a
 * phone in thirty seconds.
 */
export function PolicyBody({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-14 sm:px-8 sm:py-16">
      <div className="prose-measure space-y-8">{children}</div>
    </div>
  )
}

export function PolicySection({
  id,
  title,
  children,
}: {
  id: string
  title: string
  children: ReactNode
}) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className="text-xl font-bold text-ink sm:text-2xl">{title}</h2>
      <div className="mt-3 space-y-3 text-ink-soft [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-2">
        {children}
      </div>
    </section>
  )
}

export function PolicyContents({
  items,
}: {
  items: readonly { id: string; title: string }[]
}) {
  return (
    <nav aria-label="On this page" className="rounded-card border border-line bg-surface-subtle p-5">
      <h2 className="text-sm font-bold uppercase tracking-wide text-ink-muted">
        On this page
      </h2>
      <ol className="mt-3 space-y-1.5">
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              className="inline-flex min-h-9 items-center text-ink-soft underline underline-offset-4 hover:text-brand-strong"
            >
              {item.title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}

export function PolicyStatus({ note }: { note: string }) {
  return (
    <p className="rounded-card border-l-4 border-accent bg-accent-soft p-5 text-ink-soft">
      <strong className="font-bold text-ink">Draft policy. </strong>
      {note}
    </p>
  )
}
