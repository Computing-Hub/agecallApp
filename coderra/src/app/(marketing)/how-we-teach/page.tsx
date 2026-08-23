import type { Metadata } from 'next'
import { Badge, ButtonLink, Callout, Card, PageHeader, Section } from '@/components/ui'
import { CodeSample, CtaBand, TeachingCycle } from '@/components/marketing/pieces'
import {
  SESSION_ADJUSTMENTS,
  TEACHING_CYCLE,
  TEACHING_PRINCIPLES,
} from '@/lib/content/teaching'

export const metadata: Metadata = {
  title: 'How we teach',
  description:
    'See it, try it, change it, debug it, create it. The five-step lesson structure behind every Coderra Neurodiverse Computing session, with a worked Python example.',
}

const CHALLENGES = [
  {
    n: 1,
    title: 'Change the temperature',
    body: 'Set it to 8 and predict the output before you run it. Were you right?',
    tone: 'brand' as const,
  },
  {
    n: 2,
    title: 'Add another condition',
    body: 'Add an elif so that between 15 and 25 it says "That is quite pleasant."',
    tone: 'brand' as const,
  },
  {
    n: 3,
    title: 'Create your own weather adviser',
    body: 'Make it tell someone what to wear. Optional extension: add rain.',
    tone: 'accent' as const,
  },
]

export default function HowWeTeachPage() {
  return (
    <>
      <PageHeader
        eyebrow="Our approach"
        title="How we teach"
        lead="Every lesson runs in the same five steps. The structure never changes, so the only new thing in any session is the idea being taught — never the format, never the expectations."
      />

      <Section title="The five steps">
        <TeachingCycle detailed />
      </Section>

      <Section
        tone="subtle"
        title="The same five steps, on one program"
        lead="Here is what that actually looks like in a real lesson. This is a genuine early Python activity, not a simplified illustration."
      >
        <div className="grid gap-8 lg:grid-cols-[1fr_1fr] lg:items-start">
          <div>
            <CodeSample
              label="weather.py"
              code={`temperature = 28

if temperature > 25:
    print("It's warm today!")
else:
    print("It's quite cool.")`}
              caption="Six lines. One idea: a program can make a decision."
            />
            <Callout title="Why this program?" tone="neutral">
              <p>
                It is short enough to hold in your head all at once, it does something
                visible, and every single line can be explained in one sentence. A student
                who understands these six lines has understood selection — which is a
                significant chunk of GCSE Computer Science.
              </p>
            </Callout>
          </div>

          <ol className="space-y-4">
            {TEACHING_CYCLE.map((stage) => (
              <li key={stage.key}>
                <Card>
                  <div className="flex items-center gap-3">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand font-bold text-white">
                      {stage.step}
                    </span>
                    <h3 className="text-lg font-bold text-ink">{stage.title}</h3>
                  </div>
                  <p className="mt-2.5 text-ink-soft">
                    {stage.key === 'see'
                      ? 'I run the program with you watching, and change the 28 to a 12 so you see the other branch happen. You are not asked to do anything yet.'
                      : stage.key === 'try'
                        ? 'You run exactly the same program yourself and see the same output. That is the whole step, and it is a real step.'
                        : stage.key === 'change'
                          ? 'You change 28 to a number of your choice, say out loud what you think will print, then run it.'
                          : stage.key === 'debug'
                            ? 'I remove the colon from line 3. You read the error message and fix it. Now you know what a SyntaxError looks like.'
                            : 'You write a version that gives advice about what to wear. There is an optional harder version if you want it.'}
                  </p>
                </Card>
              </li>
            ))}
          </ol>
        </div>
      </Section>

      <Section
        title="The challenges that follow"
        lead="Each one is small, each one has a visible finish line, and the third is genuinely optional."
      >
        <ul className="grid gap-5 md:grid-cols-3">
          {CHALLENGES.map((challenge) => (
            <Card as="li" key={challenge.n}>
              <Badge tone={challenge.tone}>
                {challenge.tone === 'accent'
                  ? `Challenge ${challenge.n} · optional`
                  : `Challenge ${challenge.n}`}
              </Badge>
              <h3 className="mt-3 text-lg font-bold text-ink">{challenge.title}</h3>
              <p className="mt-2 text-ink-soft">{challenge.body}</p>
            </Card>
          ))}
        </ul>
        <Callout title="Nobody has to do challenge 3" tone="accent">
          <p>
            Optional means optional. A student who stops after challenge 2 has still had a
            successful lesson, and is told so. Extension work exists for learners who want to
            keep going, not as a hidden test of effort.
          </p>
        </Callout>
      </Section>

      <Section
        tone="subtle"
        title="The principles underneath it"
        lead="Why the lesson is shaped this way, in plain terms."
      >
        <ul className="grid gap-5 sm:grid-cols-2">
          {TEACHING_PRINCIPLES.map((principle) => (
            <Card as="li" key={principle.title}>
              <h3 className="text-lg font-bold text-ink">{principle.title}</h3>
              <p className="mt-2 text-ink-soft">{principle.body}</p>
            </Card>
          ))}
        </ul>
      </Section>

      <Section
        title="What a student can ask for"
        lead="These are not concessions to be negotiated. They are how sessions work, and a student never has to explain why they want one."
      >
        <ul className="grid gap-3 sm:grid-cols-2">
          {SESSION_ADJUSTMENTS.map((item) => (
            <li
              key={item}
              className="flex gap-3 rounded-xl border border-line bg-surface-subtle px-4 py-3 text-ink-soft"
            >
              <span aria-hidden="true" className="text-brand-strong">
                ✓
              </span>
              {item}
            </li>
          ))}
        </ul>
        <p className="mt-8 text-lg text-ink-soft prose-measure">
          Teaching is personalised. We do not assume that every neurodivergent learner needs
          the same things — two students with the same diagnosis frequently need opposite
          adjustments. That is why the onboarding questionnaire asks what helps rather than
          what label applies.
        </p>
        <ButtonLink href="/parents" tone="secondary" className="mt-6">
          What we ask before the first session
        </ButtonLink>
      </Section>

      <CtaBand
        title="See a lesson for yourself"
        body="The introductory session runs exactly like this, just shorter. Free, thirty minutes, no commitment."
      />
    </>
  )
}
