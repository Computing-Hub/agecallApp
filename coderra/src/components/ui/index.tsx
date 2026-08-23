import Link from 'next/link'
import type { ComponentProps, ReactNode } from 'react'

/**
 * Shared UI primitives. These are presentational only — nothing here reads data,
 * checks a role, or knows a business rule.
 *
 * Sizing note: interactive elements are built to comfortably exceed the 24x24 CSS
 * pixel minimum of WCAG 2.2 "Target Size (Minimum)", and in practice sit at 44px+.
 */

type ButtonTone = 'primary' | 'secondary' | 'quiet' | 'danger'
type ButtonSize = 'md' | 'lg'

const toneClasses: Record<ButtonTone, string> = {
  primary:
    'bg-brand text-white hover:bg-brand-strong border-transparent',
  secondary:
    'bg-surface text-brand-strong border-brand hover:bg-brand-soft',
  quiet:
    'bg-surface-subtle text-ink border-line hover:bg-surface-sunken',
  danger: 'bg-white text-[#8f2a12] border-[#8f2a12] hover:bg-[#fdeee9]',
}

const sizeClasses: Record<ButtonSize, string> = {
  md: 'min-h-11 px-5 py-2.5 text-base',
  lg: 'min-h-14 px-7 py-3.5 text-lg',
}

function buttonClass(tone: ButtonTone, size: ButtonSize, extra?: string) {
  return [
    'inline-flex items-center justify-center gap-2 rounded-xl border-2 font-semibold',
    'transition-colors duration-150 disabled:opacity-55 disabled:cursor-not-allowed',
    toneClasses[tone],
    sizeClasses[size],
    extra ?? '',
  ].join(' ')
}

export function Button({
  tone = 'primary',
  size = 'md',
  className,
  ...props
}: ComponentProps<'button'> & { tone?: ButtonTone; size?: ButtonSize }) {
  return <button className={buttonClass(tone, size, className)} {...props} />
}

export function ButtonLink({
  tone = 'primary',
  size = 'md',
  className,
  ...props
}: ComponentProps<typeof Link> & { tone?: ButtonTone; size?: ButtonSize }) {
  return <Link className={buttonClass(tone, size, className)} {...props} />
}

export function Card({
  as: Tag = 'div',
  className = '',
  children,
}: {
  as?: 'div' | 'li' | 'article' | 'section'
  className?: string
  children: ReactNode
}) {
  return (
    <Tag
      className={`rounded-card border border-line bg-surface p-6 ${className}`}
    >
      {children}
    </Tag>
  )
}

export function Badge({
  children,
  tone = 'brand',
}: {
  children: ReactNode
  tone?: 'brand' | 'accent' | 'neutral'
}) {
  const tones = {
    brand: 'bg-brand-soft text-brand-strong border-brand/30',
    accent: 'bg-accent-soft text-accent border-accent/30',
    neutral: 'bg-surface-sunken text-ink-soft border-line',
  } as const
  return (
    <span
      className={`inline-block rounded-full border px-3 py-1 text-sm font-semibold ${tones[tone]}`}
    >
      {children}
    </span>
  )
}

/** A short aside. `title` is rendered as text, never as markup. */
export function Callout({
  title,
  children,
  tone = 'brand',
}: {
  title: string
  children: ReactNode
  tone?: 'brand' | 'accent' | 'neutral'
}) {
  const tones = {
    brand: 'border-brand/40 bg-brand-soft',
    accent: 'border-accent/40 bg-accent-soft',
    neutral: 'border-line bg-surface-subtle',
  } as const
  return (
    <div className={`rounded-card border-l-4 p-5 ${tones[tone]}`}>
      <p className="font-bold text-ink">{title}</p>
      <div className="mt-2 text-ink-soft prose-measure">{children}</div>
    </div>
  )
}

export function Section({
  id,
  title,
  lead,
  children,
  tone = 'plain',
  headingLevel = 2,
}: {
  id?: string
  title?: string
  lead?: string
  children: ReactNode
  tone?: 'plain' | 'subtle'
  headingLevel?: 2 | 3
}) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3'
  return (
    <section
      id={id}
      className={tone === 'subtle' ? 'bg-surface-subtle' : 'bg-surface'}
    >
      <div className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
        {title ? (
          <div className="max-w-3xl">
            <Heading className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {title}
            </Heading>
            {lead ? (
              <p className="mt-3 text-lg text-ink-soft prose-measure">{lead}</p>
            ) : null}
          </div>
        ) : null}
        <div className={title ? 'mt-10' : ''}>{children}</div>
      </div>
    </section>
  )
}

export function PageHeader({
  eyebrow,
  title,
  lead,
  children,
}: {
  eyebrow?: string
  title: string
  lead?: string
  children?: ReactNode
}) {
  return (
    <header className="border-b border-line bg-surface-subtle">
      <div className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
        {eyebrow ? (
          <p className="text-sm font-bold uppercase tracking-widest text-brand-strong">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          {title}
        </h1>
        {lead ? (
          <p className="mt-4 max-w-3xl text-lg text-ink-soft prose-measure">{lead}</p>
        ) : null}
        {children ? <div className="mt-7">{children}</div> : null}
      </div>
    </header>
  )
}

/** Plain-language error text for a form field, wired up by `id` to its input. */
export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} className="mt-1.5 text-sm font-semibold text-[#8f2a12]">
      {message}
    </p>
  )
}
