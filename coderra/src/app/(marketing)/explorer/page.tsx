import type { Metadata } from 'next'
import { ProgrammePage } from '@/components/marketing/programme-page'
import { Callout, Section } from '@/components/ui'

export const metadata: Metadata = {
  title: 'Explorer — computing for ages 9–12',
  description:
    'Scratch, micro:bit and a first taste of Python for learners aged around 9–12. Confidence, experimentation and enjoyment first.',
}

export default function ExplorerPage() {
  return (
    <ProgrammePage
      slug="explorer"
      sample={{
        label: 'first_python.py',
        code: `name = "Sam"
lucky = 7

print("Hello " + name)
print("Your lucky number doubled is", lucky * 2)`,
        caption:
          'A typical first Python program in Explorer. Two ideas — storing something, and printing it — and nothing else competing for attention.',
      }}
      extra={
        <Section
          title="Blocks first, then text"
          lead="Nobody is pushed from Scratch to Python before they are ready, and moving across is not a test."
        >
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4 text-lg text-ink-soft prose-measure">
              <p>
                Explorer usually starts in Scratch, where the shapes of the blocks stop a
                whole category of mistakes from being possible. Once a learner is confidently
                building loops and conditions in blocks, we put the same program side by side
                in Python and show that it is the same idea wearing different clothes.
              </p>
              <p>
                Physical computing runs alongside it. A micro:bit that lights up, reacts to
                being tilted or reads a temperature makes an abstract idea into something you
                can hold — which for a lot of practical learners is the moment it clicks.
              </p>
            </div>
            <Callout title="Do we need a micro:bit?" tone="neutral">
              <p>
                Not to start. We use a simulator for the first sessions so nothing has to be
                bought before you know your child enjoys it. If they take to it, a micro:bit
                costs around £15 and we will tell you exactly which one.
              </p>
            </Callout>
          </div>
        </Section>
      }
    />
  )
}
