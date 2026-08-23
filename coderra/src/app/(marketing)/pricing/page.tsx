import type { Metadata } from 'next'
import { Badge, ButtonLink, Callout, Card, PageHeader, Section } from '@/components/ui'
import { CtaBand, FaqList } from '@/components/marketing/pieces'
import { PRICES, formatPrice } from '@/lib/content/pricing'

export const metadata: Metadata = {
  title: 'Pricing',
  description:
    'Clear pricing for small-group and one-to-one online Computer Science tuition. The introductory session is free.',
}

const PRICING_FAQS = [
  {
    question: 'When do we pay?',
    answer:
      'After the introductory session, and never before it. Sessions are invoiced ahead of the block or the month, and you will always know the total before you agree to it.',
  },
  {
    question: 'Are there any other costs?',
    answer:
      'No. Lesson materials are included and everything we use is free software. If a student wants a micro:bit for physical computing that is around £15 from a shop, and it is entirely optional.',
  },
  {
    question: 'What if we miss a session?',
    answer:
      'Tell us before it starts and a one-to-one session is rescheduled at no cost. Small-group sessions cannot be moved for one student, but you will get the materials and a short catch-up at the start of the next one.',
  },
  {
    question: 'Can we stop?',
    answer:
      'Yes. There is no minimum term and no notice period beyond the sessions already booked. If it is not working, we would rather you told us than kept paying.',
  },
  {
    question: 'Do you offer any concessions?',
    answer:
      'A limited number of reduced-rate places are available each term. Ask on the contact form — the conversation is confidential and it does not affect how your child is taught.',
  },
] as const

export default function PricingPage() {
  return (
    <>
      <PageHeader
        eyebrow="No surprises"
        title="Pricing"
        lead="Every price on this page is what you pay. There is no registration fee, no materials charge and no minimum term."
      />

      <Section>
        <ul className="grid gap-6 lg:grid-cols-2">
          {PRICES.map((price) => (
            <Card
              as="li"
              key={price.id}
              className={`flex flex-col ${price.highlight ? 'border-2 border-brand' : ''}`}
            >
              {price.highlight ? <Badge>Start here</Badge> : null}
              <h2 className="mt-3 text-xl font-bold text-ink">{price.name}</h2>
              <p className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-ink">
                  {formatPrice(price.amountMinor, price.currency)}
                </span>
                <span className="text-ink-muted">{price.unit}</span>
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                {price.durationMinutes} minutes
              </p>
              <p className="mt-4 text-ink-soft">{price.description}</p>
              <ul className="mt-4 flex-1 space-y-2 text-ink-soft">
                {price.includes.map((item) => (
                  <li key={item} className="flex gap-2.5">
                    <span aria-hidden="true" className="text-brand-strong">
                      ✓
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
              <ButtonLink
                href="/book"
                tone={price.highlight ? 'primary' : 'secondary'}
                className="mt-6 w-full"
              >
                {price.highlight ? 'Book the free session' : `Book ${price.name.toLowerCase()}`}
              </ButtonLink>
            </Card>
          ))}
        </ul>
      </Section>

      <Section tone="subtle">
        <div className="grid gap-6 lg:grid-cols-2">
          <Callout title="Paying from Jersey, the UK or elsewhere">
            <p>
              Coderra operates from Jersey, Channel Islands. Prices are in pounds sterling.
              We support bank transfer and card payment, and which card providers are
              available depends on where you are — you will see the options that actually
              work for you at checkout rather than a provider that rejects your card at the
              last step.
            </p>
          </Callout>
          <Callout title="What you are actually paying for" tone="neutral">
            <p>
              A 45-minute session, the planning behind it, the materials your child keeps,
              and a written note afterwards for one-to-one students. Lesson planning for a
              neurodivergent learner takes longer than a generic lesson, and the price
              reflects that rather than hiding it in a bigger group.
            </p>
          </Callout>
        </div>
      </Section>

      <Section title="Questions about money">
        <FaqList faqs={PRICING_FAQS} />
      </Section>

      <CtaBand
        title="The first half hour costs nothing"
        body="Meet the tutor, see how a lesson runs, and decide afterwards."
      />
    </>
  )
}
