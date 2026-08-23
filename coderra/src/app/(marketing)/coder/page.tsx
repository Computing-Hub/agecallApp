import type { Metadata } from 'next'
import { ProgrammePage } from '@/components/marketing/programme-page'
import { Callout, Section } from '@/components/ui'

export const metadata: Metadata = {
  title: 'Coder — real programming for ages 12–16',
  description:
    'Python, algorithms, functions and project work for learners aged around 12–16. From copying an example to designing your own solution.',
}

export default function CoderPage() {
  return (
    <ProgrammePage
      slug="coder"
      sample={{
        label: 'weather_adviser.py',
        code: `def advise(temperature, raining):
    if raining:
        return "Take a coat and an umbrella."
    if temperature > 25:
        return "T-shirt weather."
    elif temperature > 12:
        return "A jumper should do it."
    else:
        return "Wrap up warm."


print(advise(28, False))
print(advise(6, True))`,
        caption:
          'Midway through Coder. The same weather program from the first lesson, now with a function, several conditions and a value returned rather than printed.',
      }}
      extra={
        <Section
          title="Projects, not exercises"
          lead="Skills are introduced because a project needs them, which is a very different experience from working through a worksheet."
        >
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4 text-lg text-ink-soft prose-measure">
              <p>
                A student picks something they actually want to build — a quiz, a dice game,
                a text adventure, a tool that does one small useful thing. We then work
                backwards: this needs a loop, so let us learn loops properly, and here is
                where it goes in your project.
              </p>
              <p>
                Web development is introduced towards the end of the programme, mostly
                because seeing your own code in a browser window is a good reason to keep
                going.
              </p>
            </div>
            <Callout title="Debugging is timetabled">
              <p>
                Every Coder lesson includes a deliberate bug. Students are told this in
                advance, so hunting for it is a puzzle rather than a nasty surprise, and the
                habit of reading the error message before touching anything becomes automatic.
              </p>
            </Callout>
          </div>
        </Section>
      }
    />
  )
}
