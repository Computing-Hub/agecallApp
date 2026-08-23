import Link from 'next/link'
import { Badge, ButtonLink, Card } from '@/components/ui'
import { TEACHING_CYCLE } from '@/lib/content/teaching'
import type { Programme } from '@/lib/content/programmes'
import type { Faq } from '@/lib/content/faqs'

/**
 * Marketing building blocks. Presentational; they receive content as props.
 */

export function ProgrammeCard({ programme }: { programme: Programme }) {
  return (
    <Card as="li" className="flex flex-col">
      <Badge tone="neutral">{programme.ages}</Badge>
      <h3 className="mt-4 text-xl font-bold text-ink">{programme.name}</h3>
      <p className="mt-1 font-semibold text-brand-strong">{programme.strapline}</p>
      <p className="mt-3 flex-1 text-ink-soft">{programme.summary}</p>
      <ul className="mt-4 flex flex-wrap gap-2">
        {programme.topics.slice(0, 5).map((topic) => (
          <li
            key={topic}
            className="rounded-lg bg-surface-subtle px-2.5 py-1 text-sm text-ink-soft"
          >
            {topic}
          </li>
        ))}
        {programme.topics.length > 5 ? (
          <li className="px-2.5 py-1 text-sm text-ink-muted">
            +{programme.topics.length - 5} more
          </li>
        ) : null}
      </ul>
      <ButtonLink
        href={`/${programme.slug}`}
        tone="secondary"
        className="mt-6 w-full"
      >
        About {programme.name}
      </ButtonLink>
    </Card>
  )
}

/**
 * The five-step cycle. Rendered as an ordered list so the sequence is conveyed
 * to a screen reader by structure; the arrows are decoration only.
 */
export function TeachingCycle({ detailed = false }: { detailed?: boolean }) {
  return (
    <ol className="grid gap-4 md:grid-cols-5">
      {TEACHING_CYCLE.map((stage, index) => (
        <li key={stage.key} className="relative">
          <div className="h-full rounded-card border-2 border-line bg-surface p-5">
            <span className="inline-grid h-9 w-9 place-items-center rounded-full bg-brand font-bold text-white">
              {stage.step}
            </span>
            <h3 className="mt-3 text-lg font-bold text-ink">{stage.title}</h3>
            <p className="mt-1.5 text-ink-soft">{stage.description}</p>
            {detailed ? (
              <p className="mt-3 border-t border-line pt-3 text-sm text-ink-soft">
                {stage.detail}
              </p>
            ) : null}
          </div>
          {index < TEACHING_CYCLE.length - 1 ? (
            <span
              aria-hidden="true"
              className="decorative absolute -bottom-3 left-1/2 -translate-x-1/2 text-2xl text-line-strong md:-right-3 md:bottom-auto md:left-auto md:top-1/2 md:-translate-y-1/2 md:translate-x-0"
            >
              <span className="md:hidden">↓</span>
              <span className="hidden md:inline">→</span>
            </span>
          ) : null}
        </li>
      ))}
    </ol>
  )
}

/**
 * FAQs as native <details>. No JavaScript, works before hydration, keyboard
 * operable for free, and the browser's own find-in-page can reach the content.
 */
export function FaqList({ faqs }: { faqs: readonly Faq[] }) {
  return (
    <div className="divide-y divide-line border-y border-line">
      {faqs.map((faq) => (
        <details key={faq.question} className="group py-2">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3 text-lg font-semibold text-ink marker:content-['']">
            {faq.question}
            <span
              aria-hidden="true"
              className="shrink-0 text-2xl text-brand-strong group-open:hidden"
            >
              +
            </span>
            <span
              aria-hidden="true"
              className="hidden shrink-0 text-2xl text-brand-strong group-open:inline"
            >
              −
            </span>
          </summary>
          <p className="pb-4 pr-8 text-ink-soft prose-measure">{faq.answer}</p>
        </details>
      ))}
    </div>
  )
}

/** A short, syntax-agnostic code sample. Rendered as text, never as markup. */
export function CodeSample({
  code,
  caption,
  label,
}: {
  code: string
  caption?: string
  label?: string
}) {
  return (
    <figure className="overflow-hidden rounded-card border-2 border-line">
      {label ? (
        <figcaption className="border-b border-line bg-surface-subtle px-4 py-2 font-mono text-sm font-semibold text-ink-soft">
          {label}
        </figcaption>
      ) : null}
      <pre className="overflow-x-auto bg-[#0f1b22] p-5 text-sm leading-relaxed text-[#e6f1f0]">
        <code>{code}</code>
      </pre>
      {caption ? (
        <figcaption className="border-t border-line bg-surface px-4 py-3 text-sm text-ink-soft">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  )
}

export function CtaBand({
  title,
  body,
  primaryHref = '/book',
  primaryLabel = 'Book an introductory session',
  secondaryHref = '/contact',
  secondaryLabel = 'Ask a question first',
}: {
  title: string
  body: string
  primaryHref?: string
  primaryLabel?: string
  secondaryHref?: string
  secondaryLabel?: string
}) {
  return (
    <section className="surface-brand bg-brand">
      <div className="mx-auto w-full max-w-4xl px-5 py-14 text-center sm:px-8 sm:py-20">
        <h2 className="text-2xl font-bold text-white sm:text-3xl">{title}</h2>
        <p className="mx-auto mt-3 max-w-2xl text-lg text-white/90">{body}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <ButtonLink
            href={primaryHref}
            size="lg"
            className="border-white bg-white text-brand-strong hover:bg-brand-soft"
          >
            {primaryLabel}
          </ButtonLink>
          <ButtonLink
            href={secondaryHref}
            size="lg"
            className="border-white bg-transparent text-white hover:bg-white/10"
          >
            {secondaryLabel}
          </ButtonLink>
        </div>
      </div>
    </section>
  )
}

export function LinkList({
  links,
}: {
  links: readonly { href: string; label: string; description: string }[]
}) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {links.map((link) => (
        <li key={link.href}>
          <Link
            href={link.href}
            className="block h-full rounded-card border-2 border-line bg-surface p-5 hover:border-brand hover:bg-brand-soft"
          >
            <span className="block font-bold text-ink">{link.label}</span>
            <span className="mt-1 block text-ink-soft">{link.description}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
