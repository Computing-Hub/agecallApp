import { Badge, ButtonLink, Callout, Card, Section } from '@/components/ui'
import { CodeSample, CtaBand, TeachingCycle } from '@/components/marketing/pieces'
import { PageHeader } from '@/components/ui'
import { getProgramme, type ProgrammeSlug } from '@/lib/content/programmes'
import { formatPrice } from '@/lib/content/pricing'

/**
 * One layout, three routes. `/explorer`, `/coder` and `/gcse` are separate URLs
 * because that is what the brief and the sitemap need, but they share this
 * component so the pages cannot drift apart.
 */
export function ProgrammePage({
  slug,
  sample,
  extra,
}: {
  slug: ProgrammeSlug
  sample: { label: string; code: string; caption: string }
  extra?: React.ReactNode
}) {
  const programme = getProgramme(slug)

  return (
    <>
      <PageHeader eyebrow={programme.ages} title={programme.name} lead={programme.summary}>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/book" size="lg">
            Book an introductory session
          </ButtonLink>
          <ButtonLink href="/programmes" size="lg" tone="secondary">
            Compare all programmes
          </ButtonLink>
        </div>
      </PageHeader>

      <Section title="What we cover" lead={programme.strapline}>
        <div className="grid gap-8 lg:grid-cols-[1fr_1fr]">
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {programme.topics.map((topic) => (
              <li
                key={topic}
                className="rounded-xl border border-line bg-surface-subtle px-4 py-3 font-medium text-ink"
              >
                {topic}
              </li>
            ))}
          </ul>
          <CodeSample label={sample.label} code={sample.code} caption={sample.caption} />
        </div>
      </Section>

      <Section
        tone="subtle"
        title="What your child will be able to do"
        lead="Written as things a learner can actually demonstrate, rather than topics they have sat through."
      >
        <ul className="grid gap-4 sm:grid-cols-2">
          {programme.outcomes.map((outcome) => (
            <Card as="li" key={outcome} className="flex gap-3">
              <span aria-hidden="true" className="text-xl text-brand-strong">
                ✓
              </span>
              <span className="text-ink-soft">{outcome}</span>
            </Card>
          ))}
        </ul>
      </Section>

      <Section title="This is usually a good fit when…">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
          <ul className="space-y-3">
            {programme.goodFitWhen.map((item) => (
              <li
                key={item}
                className="border-l-4 border-brand bg-surface-subtle px-5 py-4 text-lg text-ink-soft"
              >
                {item}
              </li>
            ))}
          </ul>
          <Callout title="Not sure which one?">
            <p>
              Age is a starting point, not a rule. A twelve-year-old who has never written a
              line of code is often better off in Explorer, and a ten-year-old who has
              outgrown Scratch may belong in Coder. The introductory session exists to
              answer exactly this.
            </p>
            <p className="mt-3">
              <ButtonLink href="/book" tone="secondary">
                Book the free session
              </ButtonLink>
            </p>
          </Callout>
        </div>
      </Section>

      {extra}

      <Section tone="subtle" title="Every lesson runs the same way">
        <TeachingCycle />
        <p className="mt-8 text-lg text-ink-soft prose-measure">{programme.focus}</p>
      </Section>

      <Section title="Formats and cost">
        <div className="flex flex-wrap gap-4">
          <Card className="flex-1 basis-72">
            <Badge tone="neutral">3–6 students · 45 minutes</Badge>
            <h3 className="mt-3 text-xl font-bold text-ink">Small group</h3>
            <p className="mt-2 text-2xl font-bold text-ink">{formatPrice(2200)}</p>
            <p className="text-ink-muted">per session</p>
          </Card>
          <Card className="flex-1 basis-72">
            <Badge tone="neutral">1 student · 45 minutes</Badge>
            <h3 className="mt-3 text-xl font-bold text-ink">One-to-one</h3>
            <p className="mt-2 text-2xl font-bold text-ink">{formatPrice(4000)}</p>
            <p className="text-ink-muted">per session</p>
          </Card>
          <Card className="flex-1 basis-72">
            <Badge>Free · 30 minutes</Badge>
            <h3 className="mt-3 text-xl font-bold text-ink">Introductory session</h3>
            <p className="mt-2 text-2xl font-bold text-ink">{formatPrice(0)}</p>
            <p className="text-ink-muted">no commitment</p>
          </Card>
        </div>
        <ButtonLink href="/pricing" tone="quiet" className="mt-6">
          Full pricing
        </ButtonLink>
      </Section>

      <CtaBand
        title={`Try ${programme.name} for half an hour`}
        body="The introductory session is free, one-to-one, and ends with an honest recommendation — even if that recommendation is a different programme."
      />
    </>
  )
}
