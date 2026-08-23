import type { Metadata } from 'next'
import { ButtonLink, Callout, Card, PageHeader, Section } from '@/components/ui'
import { CtaBand } from '@/components/marketing/pieces'
import { TUTOR } from '@/lib/content/tutor'

export const metadata: Metadata = {
  title: 'Your tutor',
  description:
    'Teaching experience, qualifications, programming background, neurodiversity training and safeguarding information for the tutor at Coderra Neurodiverse Computing.',
}

function ListCard({ title, items }: { title: string; items: readonly string[] }) {
  return (
    <Card as="li">
      <h3 className="text-lg font-bold text-ink">{title}</h3>
      <ul className="mt-3 space-y-2 text-ink-soft">
        {items.map((item) => (
          <li key={item} className="flex gap-2.5">
            <span aria-hidden="true" className="text-brand-strong">
              •
            </span>
            {item}
          </li>
        ))}
      </ul>
    </Card>
  )
}

export default function AboutPage() {
  return (
    <>
      <PageHeader eyebrow="About" title={TUTOR.name} lead={TUTOR.headline} />

      <Section>
        <div className="grid gap-10 lg:grid-cols-[auto_1fr] lg:items-start">
          <div
            className="decorative grid h-48 w-48 shrink-0 place-items-center rounded-card border-2 border-dashed border-line-strong bg-surface-subtle text-center text-sm text-ink-muted"
            role="img"
            aria-label={TUTOR.photoAlt}
          >
            Photograph
            <br />
            placeholder
          </div>
          <div className="max-w-3xl space-y-4 text-lg text-ink-soft prose-measure">
            <p>{TUTOR.intro}</p>
          </div>
        </div>
      </Section>

      <Section tone="subtle" title="Experience and training">
        <ul className="grid gap-5 md:grid-cols-2">
          <ListCard title="Computer Science teaching" items={TUTOR.experience} />
          <ListCard title="Qualifications" items={TUTOR.qualifications} />
          <ListCard title="Programming experience" items={TUTOR.programming} />
          <ListCard title="Neurodiversity and SEND training" items={TUTOR.sendTraining} />
        </ul>
      </Section>

      <Section title="Safeguarding and background checks">
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <Card>
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-sm font-bold uppercase tracking-wide text-ink-muted">
                  Enhanced background check
                </dt>
                <dd className="mt-1 text-ink">{TUTOR.safeguarding.dbsStatus}</dd>
              </div>
              <div>
                <dt className="text-sm font-bold uppercase tracking-wide text-ink-muted">
                  Last checked
                </dt>
                <dd className="mt-1 text-ink">{TUTOR.safeguarding.dbsCheckedAt}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-sm font-bold uppercase tracking-wide text-ink-muted">
                  Safeguarding training
                </dt>
                <dd className="mt-1 text-ink">{TUTOR.safeguarding.trainingStatus}</dd>
              </div>
            </dl>
            <p className="mt-5 border-t border-line pt-4 text-ink-soft">
              {TUTOR.safeguarding.note}
            </p>
          </Card>
          <Callout title="How we work with children">
            <p>
              There is no private messaging between tutor and student anywhere in this
              service — not restricted, simply absent. All written communication goes to the
              parent or guardian, and lessons follow the published online lesson expectations.
            </p>
            <p className="mt-3">
              <ButtonLink href="/safeguarding" tone="secondary">
                Read the safeguarding policy
              </ButtonLink>
            </p>
          </Callout>
        </div>
      </Section>

      <CtaBand
        title="Meet the tutor before you decide anything"
        body="Thirty minutes, free, and your child can keep their camera off throughout."
      />
    </>
  )
}
