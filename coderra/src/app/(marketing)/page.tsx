import { Badge, ButtonLink, Callout, Card, Section } from '@/components/ui'
import {
  CodeSample,
  CtaBand,
  FaqList,
  ProgrammeCard,
  TeachingCycle,
} from '@/components/marketing/pieces'
import { PROGRAMMES } from '@/lib/content/programmes'
import { SESSION_ADJUSTMENTS, TEACHING_PRINCIPLES } from '@/lib/content/teaching'
import { FAQS } from '@/lib/content/faqs'
import { PRICES, formatPrice } from '@/lib/content/pricing'
import { TESTIMONIALS, TUTOR } from '@/lib/content/tutor'

const WHO_WE_HELP = [
  'Autistic learners',
  'Learners with ADHD',
  'Dyslexic learners',
  'Learners with processing differences',
  'Learners who find planning and starting hard',
  'Learners with school anxiety',
  'Anyone who simply learns better somewhere quieter',
] as const

const WHY_CS_WORKS = [
  {
    title: 'The computer answers immediately',
    body: 'Run the code and you know at once whether it worked. No waiting a week for a mark, and no guessing what the teacher wanted.',
  },
  {
    title: 'The rules do not change',
    body: 'Python behaves the same way every time. For a learner who finds unwritten social rules exhausting, that consistency is a relief.',
  },
  {
    title: 'Being wrong is just information',
    body: 'An error message is the program telling you where to look. It is not a judgement, and treating it that way changes how a student feels about mistakes.',
  },
  {
    title: 'Deep interest is an advantage here',
    body: 'A learner who wants to know exactly how something works is doing computer science correctly. That focus is rewarded rather than managed.',
  },
] as const

export default function HomePage() {
  const intro = PRICES.find((p) => p.id === 'intro')

  return (
    <>
      {/* 1. Hero */}
      <section className="border-b border-line bg-surface-subtle">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1.15fr_1fr] lg:items-center">
          <div>
            <Badge>Online · Small groups and one-to-one</Badge>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-ink sm:text-5xl">
              Learn computing differently.
            </h1>
            <p className="mt-5 max-w-2xl text-xl text-ink-soft prose-measure">
              Specialist online Computer Science tuition designed around the learner — with
              clear explanations, practical coding and a calmer way to learn.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/programmes" size="lg">
                Find the right programme
              </ButtonLink>
              <ButtonLink href="/book" size="lg" tone="secondary">
                Book an introductory session
              </ButtonLink>
            </div>
            <p className="mt-5 text-ink-muted">
              The introductory session is {intro ? formatPrice(intro.amountMinor) : 'free'},
              lasts {intro?.durationMinutes ?? 30} minutes, and commits you to nothing.
            </p>
          </div>

          <div className="decorative">
            <CodeSample
              label="first_lesson.py"
              code={`temperature = 28

if temperature > 25:
    print("It's warm today!")
else:
    print("It's quite cool.")`}
              caption="A real first lesson. Five lines, one idea, and it does something you can see."
            />
          </div>
        </div>
      </section>

      {/* 2. Who we help */}
      <Section
        id="who-we-help"
        title="Who we help"
        lead="Different learners need different ways to learn. That is the whole idea — not a special allowance, just accurate teaching."
      >
        <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <ul className="flex flex-wrap gap-2.5">
              {WHO_WE_HELP.map((item) => (
                <li
                  key={item}
                  className="rounded-full border border-line bg-surface-subtle px-4 py-2 font-medium text-ink-soft"
                >
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-6 text-lg text-ink-soft prose-measure">
              No diagnosis is needed, and none is asked for. If a conventional classroom is
              making Computer Science harder than it needs to be for your child, this is
              built for them.
            </p>
            <p className="mt-4 text-lg text-ink-soft prose-measure">
              We also do not assume that every neurodivergent learner learns the same way.
              Two autistic students can need opposite things from a lesson. Teaching is
              adjusted to the person in front of us, which is why we ask what helps before
              the first session rather than after the third.
            </p>
          </div>
          <Callout title="What this service is not">
            <p>
              Coderra Neurodiverse Computing is an education service. We do not diagnose,
              assess, or provide therapy, and we make no clinical claims. What we do is
              teach Computer Science in a way that more learners can access.
            </p>
          </Callout>
        </div>
      </Section>

      {/* 3. How learning works */}
      <Section
        id="how-learning-works"
        tone="subtle"
        title="How learning works"
        lead="Every lesson runs in the same five steps. Knowing what comes next removes a layer of worry before any code is written."
      >
        <TeachingCycle />
        <div className="mt-10">
          <ButtonLink href="/how-we-teach" tone="secondary">
            See a full lesson, step by step
          </ButtonLink>
        </div>
      </Section>

      {/* 4. Programmes */}
      <Section
        id="programmes"
        title="Programmes"
        lead="Three pathways. Age is a starting point for choosing between them, not a rule."
      >
        <ul className="grid gap-6 lg:grid-cols-3">
          {PROGRAMMES.map((programme) => (
            <ProgrammeCard key={programme.slug} programme={programme} />
          ))}
        </ul>
      </Section>

      {/* 5. Why Computer Science works well */}
      <Section
        id="why-computer-science"
        tone="subtle"
        title="Why Computer Science works well for practical learners"
        lead="This subject has some genuine structural advantages for students who find other subjects frustrating."
      >
        <ul className="grid gap-5 sm:grid-cols-2">
          {WHY_CS_WORKS.map((reason) => (
            <Card as="li" key={reason.title}>
              <h3 className="text-lg font-bold text-ink">{reason.title}</h3>
              <p className="mt-2 text-ink-soft">{reason.body}</p>
            </Card>
          ))}
        </ul>
      </Section>

      {/* 6 & 7. Small group and one-to-one */}
      <Section
        id="formats"
        title="Two ways to learn with us"
        lead="Both formats use the same teaching approach. The difference is how much of the session is shaped around one student."
      >
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="flex flex-col">
            <Badge tone="neutral">3–6 students · 45 minutes</Badge>
            <h3 className="mt-4 text-2xl font-bold text-ink">Small group coding</h3>
            <p className="mt-3 text-ink-soft">
              Small enough that everyone is known by name and nobody can disappear at the
              back. Students are grouped primarily by ability and by what they need from a
              lesson — not simply by age.
            </p>
            <ul className="mt-5 space-y-2.5 text-ink-soft">
              <li>Working alongside others who learn in similar ways</li>
              <li>The same day and time each week</li>
              <li>No cold-calling, ever</li>
              <li>Answer out loud, in the chat, or by running your code</li>
            </ul>
            <p className="mt-6 text-lg font-bold text-ink">
              {formatPrice(2200)}{' '}
              <span className="font-normal text-ink-muted">per session</span>
            </p>
          </Card>

          <Card className="flex flex-col">
            <Badge tone="neutral">1 student · 45 minutes</Badge>
            <h3 className="mt-4 text-2xl font-bold text-ink">One-to-one tuition</h3>
            <p className="mt-3 text-ink-soft">
              For a student who needs more individual support, is working towards something
              specific, or finds any group setting difficult at the moment. Pace and content
              adjust every single session.
            </p>
            <ul className="mt-5 space-y-2.5 text-ink-soft">
              <li>Entirely led by your child’s needs that week</li>
              <li>A good route back in after a difficult period at school</li>
              <li>Written feedback after each session</li>
              <li>Flexible scheduling, including a pause when life needs one</li>
            </ul>
            <p className="mt-6 text-lg font-bold text-ink">
              {formatPrice(4000)}{' '}
              <span className="font-normal text-ink-muted">per session</span>
            </p>
          </Card>
        </div>

        <Callout title="Adjustments you can just ask for" tone="neutral">
          <ul className="mt-1 grid gap-1.5 sm:grid-cols-2">
            {SESSION_ADJUSTMENTS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Callout>
      </Section>

      {/* 8. Tutor introduction */}
      <Section id="tutor" tone="subtle">
        <div className="grid gap-8 lg:grid-cols-[auto_1fr] lg:items-start">
          <div
            aria-hidden="true"
            className="decorative grid h-32 w-32 place-items-center rounded-card border-2 border-line bg-surface font-mono text-3xl text-ink-muted"
          >
            &gt;_
          </div>
          <div>
            <h2 className="text-2xl font-bold text-ink sm:text-3xl">Who teaches</h2>
            <p className="mt-2 font-semibold text-brand-strong">{TUTOR.headline}</p>
            <p className="mt-4 max-w-3xl text-lg text-ink-soft prose-measure">
              {TUTOR.intro}
            </p>
            <ul className="mt-5 flex flex-wrap gap-2">
              {TUTOR.programming.map((skill) => (
                <li
                  key={skill}
                  className="rounded-lg bg-surface px-3 py-1.5 text-sm font-medium text-ink-soft"
                >
                  {skill}
                </li>
              ))}
            </ul>
            <ButtonLink href="/about" tone="secondary" className="mt-6">
              Qualifications, training and safeguarding
            </ButtonLink>
          </div>
        </div>
      </Section>

      {/* 9. Testimonials */}
      <Section
        id="testimonials"
        title="What parents say"
        lead="Placeholder quotes. Real testimonials will be added here once families have given written permission."
      >
        <ul className="grid gap-5 lg:grid-cols-3">
          {TESTIMONIALS.map((testimonial) => (
            <Card as="li" key={testimonial.attribution} className="flex flex-col">
              <blockquote className="flex-1 text-ink-soft">
                <p>“{testimonial.quote}”</p>
              </blockquote>
              <p className="mt-4 text-sm font-semibold text-ink-muted">
                {testimonial.attribution}
              </p>
            </Card>
          ))}
        </ul>
      </Section>

      {/* 10. FAQs */}
      <Section
        id="faqs"
        tone="subtle"
        title="Frequently asked questions"
        lead="The questions parents ask first. If yours is not here, ask it — we would rather answer it before you book."
      >
        <FaqList faqs={FAQS.slice(0, 6)} />
        <div className="mt-8">
          <ButtonLink href="/parents" tone="secondary">
            More answers for parents
          </ButtonLink>
        </div>
      </Section>

      <CtaBand
        title="Start with a free half hour"
        body="Meet the tutor, try a small piece of code, and get an honest recommendation about which programme fits — including if the answer is that we are not the right service."
      />
    </>
  )
}
