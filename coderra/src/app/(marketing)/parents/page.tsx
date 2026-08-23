import type { Metadata } from 'next'
import { ButtonLink, Callout, Card, PageHeader, Section } from '@/components/ui'
import { CtaBand, FaqList, LinkList } from '@/components/marketing/pieces'
import { FAQS } from '@/lib/content/faqs'

export const metadata: Metadata = {
  title: 'For parents',
  description:
    'How lessons work, what we ask before the first session, safeguarding, and what your child will actually do. Written for the person making the decision.',
}

const JOURNEY = [
  {
    step: 'Before',
    title: 'A free half hour',
    body: 'One-to-one with the tutor. We look at something your child already enjoys, try a small piece of code, and end with an honest recommendation — including if that is a different service.',
  },
  {
    step: 'Then',
    title: 'A short questionnaire',
    body: 'Educational questions only: what helps them concentrate, whether they prefer being shown or told, what adjustments would help. Every question is optional and we ask for no medical information at all.',
  },
  {
    step: 'Weekly',
    title: 'The sessions themselves',
    body: '45 minutes, the same shape every time: watch, try, change, debug, create. Camera optional, chat is a valid way to answer, and nobody is cold-called.',
  },
  {
    step: 'After',
    title: 'You hear how it went',
    body: 'One-to-one students get written feedback after each session: what went well, and one thing to practise. Short on purpose — a report nobody reads helps nobody.',
  },
] as const

export default function ParentsPage() {
  return (
    <>
      <PageHeader
        eyebrow="For parents"
        title="What this actually involves"
        lead="You are the one deciding, paying and — often — persuading a reluctant child that this will be different. This page is written for you."
      >
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/book" size="lg">
            Book the free session
          </ButtonLink>
          <ButtonLink href="/parents/onboarding" size="lg" tone="secondary">
            See the questionnaire first
          </ButtonLink>
        </div>
      </PageHeader>

      <Section title="How it goes, start to finish">
        <ol className="grid gap-5 sm:grid-cols-2">
          {JOURNEY.map((stage) => (
            <Card as="li" key={stage.title}>
              <p className="text-sm font-bold uppercase tracking-wide text-brand-strong">
                {stage.step}
              </p>
              <h3 className="mt-2 text-lg font-bold text-ink">{stage.title}</h3>
              <p className="mt-2 text-ink-soft">{stage.body}</p>
            </Card>
          ))}
        </ol>
      </Section>

      <Section
        tone="subtle"
        title="What we ask, and what we never ask"
        lead="A children’s education service should be specific about this rather than pointing at a privacy policy."
      >
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <h3 className="text-lg font-bold text-ink">What we ask</h3>
            <ul className="mt-3 space-y-2 text-ink-soft">
              <li>Your name, email, and a phone number if you want to give one</li>
              <li>Your child’s first name and school year</li>
              <li>What they have already tried, and what they enjoy</li>
              <li>What helps them concentrate, and what makes learning harder</li>
              <li>Whether they prefer spoken, written or demonstrated instructions</li>
              <li>Any adjustments that would help during an online session</li>
            </ul>
          </Card>
          <Card className="border-2 border-brand">
            <h3 className="text-lg font-bold text-ink">What we never ask</h3>
            <ul className="mt-3 space-y-2 text-ink-soft">
              <li>Whether your child has a diagnosis, or what it is</li>
              <li>Medical records, medication or clinical notes</li>
              <li>EHCPs or educational psychology reports</li>
              <li>School SEND paperwork</li>
              <li>A surname, a date of birth or a home address</li>
            </ul>
            <p className="mt-4 border-t border-line pt-4 text-ink-soft">
              There is no field in our system for any of it. The safest information is the
              information nobody collected.
            </p>
          </Card>
        </div>
      </Section>

      <Section title="Safeguarding, in short">
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <div className="space-y-4 text-lg text-ink-soft prose-measure">
            <p>
              There is no private messaging between tutor and student anywhere in this
              service. Not restricted, not monitored — it does not exist as a feature, which
              is the strongest control available.
            </p>
            <p>
              All written communication goes to you. Lessons are not recorded by default. A
              student record cannot exist in our system without a linked parent or guardian,
              and your consent is stored with the date you gave it rather than as a tick that
              disappears.
            </p>
          </div>
          <Callout title="Ask to see the paperwork">
            <p>
              You are welcome to ask for current background-check and safeguarding training
              certification before you book. We would rather you asked than assumed.
            </p>
            <p className="mt-3">
              <ButtonLink href="/safeguarding" tone="secondary">
                Read the full policy
              </ButtonLink>
            </p>
          </Callout>
        </div>
      </Section>

      <Section tone="subtle" title="Questions parents ask">
        <FaqList faqs={FAQS} />
      </Section>

      <Section title="Where to go next">
        <LinkList
          links={[
            {
              href: '/how-we-teach',
              label: 'How we teach',
              description: 'The five-step lesson structure, with a real worked example.',
            },
            {
              href: '/programmes',
              label: 'Programmes',
              description: 'Explorer, Coder and GCSE support compared side by side.',
            },
            {
              href: '/pricing',
              label: 'Pricing',
              description: 'What everything costs, with no registration or materials fees.',
            },
            {
              href: '/about',
              label: 'Your tutor',
              description: 'Experience, qualifications, training and background checks.',
            },
          ]}
        />
      </Section>

      <CtaBand
        title="Start with the free half hour"
        body="No commitment, no card details, and an honest answer at the end of it."
      />
    </>
  )
}
